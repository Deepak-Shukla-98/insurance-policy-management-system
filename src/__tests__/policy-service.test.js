import { jest } from "@jest/globals";

const mockFindOneAndUpdate = jest.fn();

jest.unstable_mockModule("../models/Policy.js", () => ({
  default: {
    findOneAndUpdate: mockFindOneAndUpdate,
  },
}));

const upsertPolicy = (await import("../services/import/policy.service.js"))
  .default;

describe("upsertPolicy", () => {
  beforeEach(() => {
    mockFindOneAndUpdate.mockReset();
  });

  const policyData = {
    policyNumber: "POL-001",
    premiumAmount: 5000,
    policyType: "Health",
    producer: "John",
  };

  test("should create a new policy", async () => {
    const createdPolicy = {
      _id: "policy-123",
      ...policyData,
    };

    mockFindOneAndUpdate.mockResolvedValue(createdPolicy);

    const result = await upsertPolicy(policyData);

    expect(result).toEqual(createdPolicy);

    expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
      { policyNumber: "POL-001" },
      {
        $set: {
          premiumAmount: 5000,
          policyType: "Health",
          producer: "John",
        },
        $setOnInsert: {
          policyNumber: "POL-001",
        },
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
      },
    );
  });

  test("should update an existing policy", async () => {
    const updatedPolicy = {
      _id: "policy-123",
      ...policyData,
      premiumAmount: 7500,
    };

    mockFindOneAndUpdate.mockResolvedValue(updatedPolicy);

    const result = await upsertPolicy({
      ...policyData,
      premiumAmount: 7500,
    });

    expect(result.premiumAmount).toBe(7500);
    expect(mockFindOneAndUpdate).toHaveBeenCalledTimes(1);
    expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
      { policyNumber: "POL-001" },
      expect.objectContaining({
        $set: expect.objectContaining({
          premiumAmount: 7500,
        }),
      }),
      expect.objectContaining({
        upsert: true,
      }),
    );
  });

  test("should trim whitespace from policy number", async () => {
    mockFindOneAndUpdate.mockResolvedValue({
      ...policyData,
      policyNumber: "POL-001",
    });

    await upsertPolicy({
      ...policyData,
      policyNumber: "  POL-001  ",
    });

    expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
      { policyNumber: "POL-001" },
      expect.objectContaining({
        $setOnInsert: {
          policyNumber: "POL-001",
        },
      }),
      expect.any(Object),
    );
  });

  test("should reject when policy number is missing", async () => {
    const { policyNumber, ...dataWithoutPolicyNumber } = policyData;

    await expect(upsertPolicy(dataWithoutPolicyNumber)).rejects.toThrow(
      "Policy number is required",
    );

    expect(mockFindOneAndUpdate).not.toHaveBeenCalled();
  });
});
