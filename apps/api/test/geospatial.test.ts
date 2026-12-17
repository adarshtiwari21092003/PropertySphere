import request from "supertest";
import jwt from "jsonwebtoken";
import { app, prisma } from "../src/app";

const token = jwt.sign(
  { sub: "test-owner", role: "OWNER" },
  process.env.JWT_SECRET || "local-development-only-change-me"
);

describe("Geospatial search", () => {
  afterEach(() => jest.restoreAllMocks());

  it("rejects requests without authentication", async () => {
    const response = await request(app)
      .get("/api/v1/properties/nearby?latitude=23.25&longitude=77.40");

    expect(response.status).toBe(401);
  });

  it("rejects invalid latitude", async () => {
    const response = await request(app)
      .get("/api/v1/properties/nearby?latitude=100&longitude=77.40")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
  });

  it("rejects invalid longitude", async () => {
    const response = await request(app)
      .get("/api/v1/properties/nearby?latitude=23.25&longitude=200")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
  });

  it("calculates distance, filters by radius and sorts nearest first", async () => {
    const findMany = jest.spyOn(prisma.property, "findMany");

    findMany.mockResolvedValue([
      {
        id: "far",
        name: "Far Property",
        address: "Test Address 3",
        city: "Bhopal",
        latitude: 23.2585,
        longitude: 77.5020
      },
      {
        id: "near-2",
        name: "Second Nearby",
        address: "Test Address 2",
        city: "Bhopal",
        latitude: 23.2585,
        longitude: 77.4220
      },
      {
        id: "near-1",
        name: "Nearest Property",
        address: "Test Address 1",
        city: "Bhopal",
        latitude: 23.2585,
        longitude: 77.4120
      }
    ] as never);

    const response = await request(app)
      .get("/api/v1/properties/nearby?latitude=23.2585&longitude=77.4020&radiusKm=3")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.method).toBe("Haversine");
    expect(response.body.count).toBe(2);
    expect(response.body.data.map((p: any) => p.name)).toEqual([
      "Nearest Property",
      "Second Nearby"
    ]);
    expect(response.body.data[0].distanceKm).toBeGreaterThan(0);
    expect(response.body.data[0].distanceKm).toBeLessThan(
      response.body.data[1].distanceKm
    );
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          ownerId: "test-owner",
          latitude: { not: null },
          longitude: { not: null }
        })
      })
    );
  });
});
