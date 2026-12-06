import { jest } from "@jest/globals";

const mockGetUserPolicyAggregation = jest.fn();

jest.unstable_mockModule(
  "../services/user-policy-aggregation.service.js",
  () => ({
    default: mockGetUserPolicyAggregation,
  }),
);

const request = (await import("supertest")).default;
const app = (await import("../app.js")).default;

describe("User Policy Aggregation API", () => {
  beforeEach(() => {
    mockGetUserPolicyAggregation.mockReset();
  });

  test("should return aggregation for all users", async () => {
    const mockResult = [
      {
        email: "test@example.com",
        totalPolicies: 2,
        policies: [{ policyNumber: "POL-001" }, { policyNumber: "POL-002" }],
      },
    ];

    mockGetUserPolicyAggregation.mockResolvedValue(mockResult);

    const response = await request(app).get("/api/users/policies");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: mockResult,
    });

    expect(mockGetUserPolicyAggregation).toHaveBeenCalledWith(undefined);
  });

  test("should return aggregation filtered by email", async () => {
    const mockResult = [
      {
        email: "test@example.com",
        totalPolicies: 1,
        policies: [{ policyNumber: "POL-001" }],
      },
    ];

    mockGetUserPolicyAggregation.mockResolvedValue(mockResult);

    const response = await request(app)
      .get("/api/users/policies")
      .query({ email: "test@example.com" });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(mockResult);

    expect(mockGetUserPolicyAggregation).toHaveBeenCalledWith(
      "test@example.com",
    );
  });

  test("should return 400 when email is empty", async () => {
    const response = await request(app)
      .get("/api/users/policies")
      .query({ email: " " });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(mockGetUserPolicyAggregation).not.toHaveBeenCalled();
  });

  test("should return 500 when aggregation fails", async () => {
    mockGetUserPolicyAggregation.mockRejectedValue(
      new Error("Database aggregation failed"),
    );

    const response = await request(app).get("/api/users/policies");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      success: false,
      message: "Failed to retrieve user policy aggregation",
    });
  });
});
