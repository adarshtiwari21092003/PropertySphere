import request from "supertest";
import { app } from "../src/app";

describe("authorization - protected routes", () => {
  const protectedRoutes = [
    ["GET", "/api/v1/auth/me"],
    ["GET", "/api/v1/properties"],
    ["GET", "/api/v1/properties/nearby"],
    ["POST", "/api/v1/properties"],
    ["PATCH", "/api/v1/properties/cm_test"],
    ["POST", "/api/v1/listings"],
    ["GET", "/api/v1/maintenance"],
    ["POST", "/api/v1/maintenance"],
    ["POST", "/api/v1/applications"],
    ["GET", "/api/v1/applications"],
    ["GET", "/api/v1/leases"],
    ["GET", "/api/v1/analytics/summary"],
  ] as const;

  it.each(protectedRoutes)(
    "%s %s rejects requests without authentication",
    async (method, path) => {
      const response =
        method === "GET"
          ? await request(app).get(path)
          : method === "POST"
            ? await request(app).post(path).send({})
            : await request(app).patch(path).send({});

      expect(response.status).toBe(401);
    }
  );
});