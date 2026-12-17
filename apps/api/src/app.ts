import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { PrismaClient, Role, LeaseStatus, ApplicationStatus } from "@prisma/client";

export const prisma = new PrismaClient();
export const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.WEB_ORIGIN || "http://localhost:3000", credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));

type AuthRequest = Request & { user?: { id: string; role: Role } };
const secret = () => process.env.JWT_SECRET || "local-development-only-change-me";
const asyncRoute = (fn: (req: AuthRequest, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => Promise.resolve(fn(req as AuthRequest, res)).catch(next);

function auth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Authentication required" } });
  try {
    const payload = jwt.verify(header.slice(7), secret()) as { sub: string; role: Role };
    req.user = { id: payload.sub, role: payload.role }; next();
  } catch { return res.status(401).json({ error: { code: "INVALID_TOKEN", message: "Session is invalid or expired" } }); }
}
const allow = (...roles: Role[]) => (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: { code: "FORBIDDEN", message: "Insufficient permissions" } });
  next();
};

type GeocodeResult = {
  displayName: string;
  latitude: number;
  longitude: number;
  category?: string;
  type?: string;
};

const geocodeCache = new Map<string, { expiresAt: number; data: GeocodeResult[] }>();
let nominatimLastRequestAt = 0;
let nominatimQueue: Promise<void> = Promise.resolve();

async function requestNominatim(url: string): Promise<unknown> {
  const request = nominatimQueue.then(async () => {
    const wait = Math.max(0, 1100 - (Date.now() - nominatimLastRequestAt));
    if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));

    nominatimLastRequestAt = Date.now();

    const response = await fetch(url, {
      headers: {
        "User-Agent": "PropertySphere/1.0 (https://github.com/adarshtiwari21092003/PropertySphere)",
        "Accept-Language": "en"
      },
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) throw new Error("Geocoding provider unavailable");
    return response.json();
  });

  nominatimQueue = request.then(() => undefined, () => undefined);
  return request;
}

const geocodeRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false
});
app.get("/health", (_req, res) => res.json({ status: "ok", service: "propertysphere-api", timestamp: new Date().toISOString() }));
app.get("/api/v1/health/ready", asyncRoute(async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`; res.json({ status: "ready", database: "connected" });
}));

app.post("/api/v1/auth/register", asyncRoute(async (req, res) => {
  const schema = z.object({ name: z.string().min(2).max(80), email: z.string().email(), password: z.string().min(10).max(100) });
  const parsed = schema.safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  const exists = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (exists) return res.status(409).json({ error: { code: "EMAIL_EXISTS", message: "An account with this email already exists" } });
  const { password, ...userData } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      ...userData,
      email: userData.email.toLowerCase(),
      passwordHash,
      role: Role.PROSPECTIVE_TENANT
    }
  });
  res.status(201).json({ data: { id: user.id, name: user.name, email: user.email, role: user.role } });
}));
app.post("/api/v1/auth/login", asyncRoute(async (req, res) => {
  const parsed = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR" } });
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } });
  const token = jwt.sign({ role: user.role }, secret(), { subject: user.id, expiresIn: "30m" });
  res.json({ data: { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } } });
}));
app.get("/api/v1/auth/me", auth, asyncRoute(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { id: true, name: true, email: true, role: true } });
  if (!user) return res.status(404).json({ error: { code: "NOT_FOUND" } });
  res.json({ data: user });
}));

app.get("/api/v1/integrations/geocode", geocodeRateLimit, auth, allow(Role.ADMIN, Role.OWNER), asyncRoute(async (req, res) => {
  const parsed = z.object({
    q: z.string().trim().min(3).max(200)
  }).safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({ error: { code: "INVALID_QUERY" } });
  }

  const query = parsed.data.q;
  const cacheKey = query.toLowerCase();
  const cached = geocodeCache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now()) {
    return res.json({ data: cached.data, source: "OpenStreetMap Nominatim", cached: true });
  }

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  url.searchParams.set("q", query);

  try {
    const raw = await requestNominatim(url.toString());

    const schema = z.array(z.object({
      display_name: z.string(),
      lat: z.string(),
      lon: z.string(),
      category: z.string().optional(),
      type: z.string().optional()
    }));

    const upstream = schema.safeParse(raw);
    if (!upstream.success) {
      return res.status(502).json({ error: { code: "INVALID_PROVIDER_RESPONSE" } });
    }

    const data: GeocodeResult[] = upstream.data.map(item => ({
      displayName: item.display_name,
      latitude: Number(item.lat),
      longitude: Number(item.lon),
      category: item.category,
      type: item.type
    })).filter(item =>
      Number.isFinite(item.latitude) &&
      Number.isFinite(item.longitude) &&
      item.latitude >= -90 && item.latitude <= 90 &&
      item.longitude >= -180 && item.longitude <= 180
    );

    if (geocodeCache.size >= 500) {
      const oldestKey = geocodeCache.keys().next().value;
      if (oldestKey) geocodeCache.delete(oldestKey);
    }

    geocodeCache.set(cacheKey, {
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      data
    });

    return res.json({ data, source: "OpenStreetMap Nominatim", cached: false });
  } catch {
    return res.status(502).json({
      error: { code: "GEOCODING_PROVIDER_UNAVAILABLE" }
    });
  }
}));
app.get("/api/v1/properties", auth, allow(Role.ADMIN, Role.OWNER), asyncRoute(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const city = typeof req.query.city === "string" ? req.query.city : undefined;

  const where = {
    ...(req.user!.role === Role.OWNER ? { ownerId: req.user!.id } : {}),
    ...(city ? { city: { contains: city, mode: "insensitive" as const } } : {})
  };

  const [data, total] = await Promise.all([
    prisma.property.findMany({
      where,
      include: {
        units: true,
        listings: { where: { status: "PUBLISHED" } }
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" }
    }),
    prisma.property.count({ where })
  ]);

  res.json({
    data,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
}));
app.patch("/api/v1/properties/:id", auth, allow(Role.ADMIN, Role.OWNER), asyncRoute(async (req, res) => {
  const parsed = z.object({
    name: z.string().min(2).max(120).optional(),
    address: z.string().min(5).optional(),
    city: z.string().min(2).optional(),
    description: z.string().max(2000).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional()
  }).strict().refine(data => Object.keys(data).length > 0).safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }

  const existing = await prisma.property.findUnique({
    where: { id: String(req.params.id) },
    select: { id: true, ownerId: true, latitude: true, longitude: true }
  });

  if (!existing || (req.user!.role === Role.OWNER && existing.ownerId !== req.user!.id)) {
    return res.status(404).json({ error: { code: "PROPERTY_NOT_FOUND" } });
  }

  const nextLatitude = parsed.data.latitude !== undefined ? parsed.data.latitude : existing.latitude;
  const nextLongitude = parsed.data.longitude !== undefined ? parsed.data.longitude : existing.longitude;

  if ((nextLatitude === null) !== (nextLongitude === null)) {
    return res.status(400).json({ error: { code: "INVALID_COORDINATE_PAIR" } });
  }

  const updated = await prisma.property.update({
    where: { id: existing.id },
    data: parsed.data
  });

  res.json({ data: updated });
}));
app.get("/api/v1/properties/nearby", auth, allow(Role.ADMIN, Role.OWNER), asyncRoute(async (req, res) => {
  const parsed = z.object({
    latitude: z.coerce.number().min(-90).max(90),
    longitude: z.coerce.number().min(-180).max(180),
    radiusKm: z.coerce.number().positive().max(500).default(25)
  }).safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }

  const { latitude, longitude, radiusKm } = parsed.data;

  const properties = await prisma.property.findMany({
    where: {
      latitude: { not: null },
      longitude: { not: null },
      ...(req.user!.role === Role.OWNER ? { ownerId: req.user!.id } : {})
    },
    select: {
      id: true,
      name: true,
      address: true,
      city: true,
      latitude: true,
      longitude: true
    }
  });

  const toRadians = (degrees: number) => degrees * Math.PI / 180;
  const distanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const data = properties
    .map(property => {
      const exactDistance = distanceKm(latitude, longitude, property.latitude!, property.longitude!);
      return {
        ...property,
        distanceKm: Number(exactDistance.toFixed(2)),
        exactDistance
      };
    })
    .filter(property => property.exactDistance <= radiusKm)
    .sort((a, b) => a.exactDistance - b.exactDistance)
    .map(({ exactDistance, ...property }) => property);

  res.json({ data, count: data.length, radiusKm, method: "Haversine" });
}));
app.post("/api/v1/properties", auth, allow(Role.ADMIN, Role.OWNER), asyncRoute(async (req, res) => {
  const parsed = z.object({ name: z.string().min(2).max(120), address: z.string().min(5), city: z.string().min(2), description: z.string().max(2000).optional(), latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  const property = await prisma.property.create({ data: { ...parsed.data, ownerId: req.user!.id } });
  res.status(201).json({ data: property });
}));
app.get("/api/v1/listings", asyncRoute(async (_req, res) => {
  const data = await prisma.listing.findMany({ where: { status: "PUBLISHED" }, include: { property: true }, take: 50, orderBy: { publishedAt: "desc" } });
  res.json({ data });
}));
app.post("/api/v1/listings", auth, allow(Role.ADMIN, Role.OWNER, Role.BROKER), asyncRoute(async (req, res) => {
  const parsed = z.object({ propertyId: z.string(), title: z.string().min(4), monthlyRent: z.number().int().positive() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR" } });
  const property = await prisma.property.findUnique({ where: { id: parsed.data.propertyId } });
  if (!property || (req.user!.role === Role.OWNER && property.ownerId !== req.user!.id)) return res.status(404).json({ error: { code: "PROPERTY_NOT_FOUND" } });
  const listing = await prisma.listing.create({ data: { ...parsed.data, status: "PUBLISHED", publishedAt: new Date() } });
  res.status(201).json({ data: listing });
}));
app.post("/api/v1/inquiries", auth, asyncRoute(async (req, res) => {
  const parsed = z.object({ listingId: z.string(), message: z.string().min(5).max(1000) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "VALIDATION_ERROR" } });
  const listing = await prisma.listing.findFirst({ where: { id: parsed.data.listingId, status: "PUBLISHED" } });
  if (!listing) return res.status(404).json({ error: { code: "LISTING_NOT_FOUND" } });
  const inquiry = await prisma.inquiry.create({ data: { ...parsed.data, userId: req.user!.id } });
  res.status(201).json({ data: inquiry });
}));
app.get("/api/v1/maintenance", auth, allow(Role.ADMIN, Role.OWNER, Role.FACILITY_MANAGER), asyncRoute(async (req, res) => {
  let where = {};

  if (req.user!.role === Role.OWNER) {
    const properties = await prisma.property.findMany({
      where: { ownerId: req.user!.id },
      select: { id: true }
    });

    where = { propertyId: { in: properties.map(p => p.id) } };
  }

  const data = await prisma.maintenanceRequest.findMany({
    where,
    take: 100,
    orderBy: { createdAt: "desc" }
  });

  res.json({ data });
}));

app.post("/api/v1/maintenance", auth, allow(Role.ADMIN, Role.OWNER, Role.TENANT, Role.FACILITY_MANAGER), asyncRoute(async (req, res) => {
  const parsed = z.object({
    propertyId: z.string(),
    unitLabel: z.string().optional(),
    title: z.string().min(4).max(120),
    description: z.string().min(10).max(2000)
  }).safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() }
    });
  }

  const property = await prisma.property.findUnique({
    where: { id: parsed.data.propertyId }
  });

  if (!property) {
    return res.status(404).json({ error: { code: "PROPERTY_NOT_FOUND" } });
  }

  if (req.user!.role === Role.OWNER && property.ownerId !== req.user!.id) {
    return res.status(403).json({ error: { code: "FORBIDDEN" } });
  }

  if (req.user!.role === Role.TENANT) {
    const activeLease = await prisma.lease.findFirst({
      where: {
        tenantId: req.user!.id,
        status: LeaseStatus.ACTIVE,
        unit: { propertyId: property.id }
      }
    });

    if (!activeLease) {
      return res.status(403).json({
        error: { code: "FORBIDDEN", message: "You must have an active lease for this property" }
      });
    }
  }

  const item = await prisma.maintenanceRequest.create({
    data: parsed.data
  });

  res.status(201).json({ data: item });
}));

app.patch("/api/v1/maintenance/:id/status", auth, allow(Role.ADMIN, Role.FACILITY_MANAGER), asyncRoute(async (req, res) => {
  const parsed = z.object({
    status: z.enum(["OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CANCELLED"])
  }).safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR" } });
  }

  const exists = await prisma.maintenanceRequest.findUnique({
    where: { id: String(req.params.id) }
  });

  if (!exists) {
    return res.status(404).json({ error: { code: "NOT_FOUND" } });
  }

  const updated = await prisma.maintenanceRequest.update({
    where: { id: String(req.params.id) },
    data: { status: parsed.data.status }
  });

  res.json({ data: updated });
}));
app.post("/api/v1/applications", auth, allow(Role.PROSPECTIVE_TENANT, Role.TENANT), asyncRoute(async (req, res) => {
  const parsed = z.object({
    unitId: z.string().min(1)
  }).safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }

  const unit = await prisma.unit.findUnique({
    where: { id: parsed.data.unitId },
    include: { property: true }
  });

  if (!unit) {
    return res.status(404).json({ error: { code: "UNIT_NOT_FOUND" } });
  }

  const publishedListing = await prisma.listing.findFirst({
    where: {
      propertyId: unit.propertyId,
      status: "PUBLISHED"
    }
  });

  if (!publishedListing) {
    return res.status(409).json({
      error: { code: "UNIT_NOT_LISTED", message: "This unit is not currently listed for applications" }
    });
  }

  const activeLease = await prisma.lease.findFirst({
    where: {
      unitId: unit.id,
      status: LeaseStatus.ACTIVE,
      endDate: { gte: new Date() }
    }
  });

  if (activeLease) {
    return res.status(409).json({
      error: { code: "UNIT_OCCUPIED", message: "This unit currently has an active lease" }
    });
  }

  const existing = await prisma.application.findUnique({
    where: {
      userId_unitId: {
        userId: req.user!.id,
        unitId: unit.id
      }
    }
  });

  if (existing) {
    return res.status(409).json({
      error: { code: "APPLICATION_EXISTS", message: "You have already applied for this unit" }
    });
  }

  const application = await prisma.application.create({
    data: {
      userId: req.user!.id,
      unitId: unit.id
    },
    include: {
      unit: { include: { property: true } }
    }
  });

  res.status(201).json({ data: application });
}));

app.get("/api/v1/applications", auth, allow(Role.ADMIN, Role.OWNER), asyncRoute(async (req, res) => {
  const where = req.user!.role === Role.ADMIN
    ? {}
    : { unit: { property: { ownerId: req.user!.id } } };

  const data = await prisma.application.findMany({
    where,
    include: {
      user: {
        select: { id: true, name: true, email: true }
      },
      unit: {
        include: { property: true }
      }
    },
    take: 100,
    orderBy: { createdAt: "desc" }
  });

  res.json({ data });
}));

app.patch("/api/v1/applications/:id/status", auth, allow(Role.ADMIN, Role.OWNER), asyncRoute(async (req, res) => {
  const parsed = z.object({
    status: z.enum(["UNDER_REVIEW", "APPROVED", "REJECTED"]),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    rent: z.number().int().positive().optional()
  }).safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
  }

  const application = await prisma.application.findUnique({
    where: { id: String(req.params.id) },
    include: {
      unit: { include: { property: true } }
    }
  });

  if (!application) {
    return res.status(404).json({ error: { code: "APPLICATION_NOT_FOUND" } });
  }

  if (
    req.user!.role === Role.OWNER &&
    application.unit.property.ownerId !== req.user!.id
  ) {
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "You cannot review another owner's application" }
    });
  }

  if (
    application.status !== ApplicationStatus.SUBMITTED &&
    application.status !== ApplicationStatus.UNDER_REVIEW
  ) {
    return res.status(409).json({
      error: { code: "INVALID_APPLICATION_STATE", message: "This application has already been decided or withdrawn" }
    });
  }

  if (parsed.data.status === "UNDER_REVIEW") {
    const updated = await prisma.application.update({
      where: { id: application.id },
      data: { status: ApplicationStatus.UNDER_REVIEW }
    });

    return res.json({ data: updated });
  }

  if (parsed.data.status === "REJECTED") {
    const updated = await prisma.application.update({
      where: { id: application.id },
      data: { status: ApplicationStatus.REJECTED }
    });

    return res.json({ data: updated });
  }

  if (!parsed.data.startDate || !parsed.data.endDate || !parsed.data.rent) {
    return res.status(400).json({
      error: {
        code: "LEASE_TERMS_REQUIRED",
        message: "Approval requires startDate, endDate and positive rent"
      }
    });
  }

  const startDate = new Date(parsed.data.startDate);
  const endDate = new Date(parsed.data.endDate);

  if (endDate <= startDate) {
    return res.status(400).json({
      error: { code: "INVALID_LEASE_DATES", message: "Lease end date must be after start date" }
    });
  }

  const result = await prisma.$transaction(async (tx) => {
    const latestApplication = await tx.application.findUnique({
      where: { id: application.id }
    });

    if (
      !latestApplication ||
      (latestApplication.status !== ApplicationStatus.SUBMITTED &&
       latestApplication.status !== ApplicationStatus.UNDER_REVIEW)
    ) {
      throw new Error("APPLICATION_ALREADY_DECIDED");
    }

    const overlap = await tx.lease.findFirst({
      where: {
        unitId: application.unitId,
        status: LeaseStatus.ACTIVE,
        startDate: { lte: endDate },
        endDate: { gte: startDate }
      }
    });

    if (overlap) {
      throw new Error("ACTIVE_LEASE_OVERLAP");
    }

    const updatedApplication = await tx.application.update({
      where: { id: application.id },
      data: { status: ApplicationStatus.APPROVED }
    });

    const lease = await tx.lease.create({
      data: {
        unitId: application.unitId,
        tenantId: application.userId,
        startDate,
        endDate,
        rent: parsed.data.rent!,
        status: LeaseStatus.PENDING_SIGNATURE
      }
    });

    return { application: updatedApplication, lease };
  }, {
    isolationLevel: "Serializable"
  });

  res.json({
    data: result,
    message: "Application approved. Lease is pending signature."
  });
}));
app.get("/api/v1/leases", auth, allow(Role.ADMIN, Role.OWNER, Role.TENANT), asyncRoute(async (req, res) => {
  const where =
    req.user!.role === Role.ADMIN
      ? {}
      : req.user!.role === Role.TENANT
        ? { tenantId: req.user!.id }
        : { unit: { property: { ownerId: req.user!.id } } };

  const data = await prisma.lease.findMany({
    where,
    include: { unit: { include: { property: true } } },
    take: 100,
    orderBy: { startDate: "desc" }
  });

  res.json({ data });
}));
app.post("/api/v1/leases/:id/activate", auth, allow(Role.ADMIN, Role.OWNER), asyncRoute(async (req, res) => {
  const lease = await prisma.lease.findUnique({
    where: { id: String(req.params.id) },
    include: { unit: { include: { property: true } } }
  });

  if (!lease) return res.status(404).json({ error: { code: "LEASE_NOT_FOUND" } });

  if (
    req.user!.role === Role.OWNER &&
    lease.unit.property.ownerId !== req.user!.id
  ) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "You cannot activate another owner's lease" } });
  }

  if (lease.status !== LeaseStatus.PENDING_SIGNATURE) {
    return res.status(409).json({
      error: {
        code: "INVALID_LEASE_STATE",
        message: "Lease must be approved and pending signature before activation"
      }
    });
  }
  const overlap = await prisma.lease.findFirst({ where: { unitId: lease.unitId, id: { not: lease.id }, status: LeaseStatus.ACTIVE, startDate: { lte: lease.endDate }, endDate: { gte: lease.startDate } } });
  if (overlap) return res.status(409).json({ error: { code: "LEASE_OVERLAP", message: "This unit already has an overlapping active lease" } });
  const updated = await prisma.$transaction(async tx => tx.lease.update({ where: { id: lease.id }, data: { status: LeaseStatus.ACTIVE } }));
  res.json({ data: updated });
}));
app.get("/api/v1/analytics/summary", auth, allow(Role.ADMIN, Role.OWNER), asyncRoute(async (req, res) => {
  const propertyScope = req.user!.role === Role.OWNER
    ? { ownerId: req.user!.id }
    : {};

  const ownedProperties = req.user!.role === Role.OWNER
    ? await prisma.property.findMany({
        where: propertyScope,
        select: { id: true }
      })
    : [];

  const maintenanceScope = req.user!.role === Role.OWNER
    ? { propertyId: { in: ownedProperties.map(property => property.id) } }
    : {};

  const [properties, units, leases, maintenance] = await Promise.all([
    prisma.property.count({
      where: propertyScope
    }),
    prisma.unit.count({
      where: { property: propertyScope }
    }),
    prisma.lease.count({
      where: {
        status: LeaseStatus.ACTIVE,
        unit: { property: propertyScope }
      }
    }),
    prisma.maintenanceRequest.count({
      where: {
        status: { in: ["OPEN", "ASSIGNED", "IN_PROGRESS"] },
        ...maintenanceScope
      }
    })
  ]);

  res.json({
    data: {
      properties,
      units,
      activeLeases: leases,
      openMaintenance: maintenance,
      occupancyRate: units
        ? Math.round(leases / units * 10000) / 100
        : 0
    }
  });
}));

app.use((_req, res) => res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } }));
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(JSON.stringify({ level: "error", message: err.message, timestamp: new Date().toISOString() }));
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "An unexpected server error occurred" } });
});

export default app;
