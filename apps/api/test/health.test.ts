import request from "supertest";
import { app } from "../src/app";
describe("health endpoints", () => {
  it("returns service health", async () => {
    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });
  it("returns a safe 404 for unknown routes", async () => {
    const response = await request(app).get("/not-a-route");
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
  it("rejects invalid registration input", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({ email: "bad" });
    expect(response.status).toBe(400);
  });
});
