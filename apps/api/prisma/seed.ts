import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
async function main() {
  const passwordHash = await bcrypt.hash("DemoOwner123!", 12);
  const owner = await prisma.user.upsert({
    where: { email: "owner@demo.propertysphere.test" },
    update: {},
    create: { name: "Demo Owner", email: "owner@demo.propertysphere.test", passwordHash, role: Role.OWNER }
  });
  const property = await prisma.property.create({
    data: { ownerId: owner.id, name: "The Willow House", address: "12 Lake View Road", city: "Bhopal", description: "Synthetic demo property." }
  });
  await prisma.unit.create({ data: { propertyId: property.id, unitNumber: "A-101", bedrooms: 2, bathrooms: 2, areaSqFt: 1100 } });
  console.log("Seeded synthetic demo owner and property. Demo login: owner@demo.propertysphere.test / DemoOwner123!");
}
main().finally(() => prisma.$disconnect());
