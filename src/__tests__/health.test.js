import request from "supertest";
import app from "../app.js";

describe("Health Check API", () => {
  test("should return 503 when the database is disconnected", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      success: false,
      message: "Database connection unavailable",
      data: {
        server: "running",
        database: "disconnected",
      },
    });
  });
});
