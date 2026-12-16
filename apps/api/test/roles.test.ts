import request from "supertest";
import jwt from "jsonwebtoken";
import { app } from "../src/app";

const secret = process.env.JWT_SECRET || "local-development-only-change-me";

function token(role: string) {
  return jwt.sign({ role }, secret, {
    subject: `test-${role.toLowerCase()}`,
    expiresIn: "5m",
  });
}

describe("role-based authorization", () => {
  it.each(["TENANT", "PROSPECTIVE_TENANT", "BROKER", "FACILITY_MANAGER"])(
    "%s cannot access owner/admin property listing",
    async (role) => {
      const response = await request(app)
        .get("/api/v1/properties")
        .set("Authorization", `Bearer ${token(role)}`);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe("FORBIDDEN");
    }
  );

  it.each(["TENANT", "PROSPECTIVE_TENANT", "BROKER"])(
    "%s cannot access maintenance management list",
    async (role) => {
      const response = await request(app)
        .get("/api/v1/maintenance")
        .set("Authorization", `Bearer ${token(role)}`);

      expect(response.status).toBe(403);
    }
  );

  it.each(["TENANT", "PROSPECTIVE_TENANT", "BROKER", "FACILITY_MANAGER"])(
    "%s cannot access owner/admin analytics",
    async (role) => {
      const response = await request(app)
        .get("/api/v1/analytics/summary")
        .set("Authorization", `Bearer ${token(role)}`);

      expect(response.status).toBe(403);
    }
  );
});
