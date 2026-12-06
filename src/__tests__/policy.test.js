import { jest } from "@jest/globals";

const mockSearchPolicies = jest.fn();

jest.unstable_mockModule("../services/policy-query.service.js", () => ({
  default: mockSearchPolicies,
}));

const request = (await import("supertest")).default;
const app = (await import("../app.js")).default;

describe("Policy Search API", () => {
  beforeEach(() => {
    mockSearchPolicies.mockReset();
  });

  test("should return policies for a valid username", async () => {
    const mockResult = {
      user: {
        email: "test@example.com",
        firstName: "John",
      },
      policies: [
        {
          policyNumber: "POL-001",
          premiumAmount: 5000,
        },
      ],
    };

    mockSearchPolicies.mockResolvedValue(mockResult);

    const response = await request(app)
      .get("/api/policies/search")
      .query({ username: "test@example.com" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: mockResult,
    });

    expect(mockSearchPolicies).toHaveBeenCalledWith("test@example.com");
  });

  test("should return 400 when username is missing", async () => {
    const response = await request(app).get("/api/policies/search");

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(mockSearchPolicies).not.toHaveBeenCalled();
  });

  test("should return 400 when username is empty", async () => {
    const response = await request(app)
      .get("/api/policies/search")
      .query({ username: " " });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(mockSearchPolicies).not.toHaveBeenCalled();
  });

  test("should return 500 when policy search fails", async () => {
    mockSearchPolicies.mockRejectedValue(new Error("Database query failed"));

    const response = await request(app)
      .get("/api/policies/search")
      .query({ username: "test@example.com" });

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      success: false,
      message: "Failed to search policies",
    });
  });
});
