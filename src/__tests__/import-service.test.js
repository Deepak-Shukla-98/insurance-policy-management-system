import { jest } from "@jest/globals";

const mockFindOrCreateAgent = jest.fn();
const mockFindOrCreateCarrier = jest.fn();
const mockFindOrCreateLOB = jest.fn();
const mockFindOrCreateAccount = jest.fn();
const mockFindOrCreateUser = jest.fn();
const mockUpsertPolicy = jest.fn();

jest.unstable_mockModule("../services/import/master-data.service.js", () => ({
  findOrCreateAgent: mockFindOrCreateAgent,
  findOrCreateCarrier: mockFindOrCreateCarrier,
  findOrCreateLOB: mockFindOrCreateLOB,
  findOrCreateAccount: mockFindOrCreateAccount,
  findOrCreateUser: mockFindOrCreateUser,
}));

jest.unstable_mockModule("../services/import/policy.service.js", () => ({
  default: mockUpsertPolicy,
}));

const { persistTransformedRow } =
  await import("../services/import/import.service.js");

describe("persistTransformedRow", () => {
  const transformedData = {
    agentName: "John Agent",

    userData: {
      firstName: "Alice",
      email: "alice@example.com",
      dob: "1990-01-15",
      phone: "9876543210",
    },

    accountName: "ABC Account",
    accountType: "Individual",

    companyName: "ABC Insurance",
    categoryName: "Health",

    policyData: {
      policyNumber: "POL-001",
      premiumAmount: 5000,
      policyType: "Health",
    },
  };

  const agent = { _id: "agent-123" };
  const user = { _id: "user-123" };
  const account = { _id: "account-123" };
  const carrier = { _id: "carrier-123" };
  const lob = { _id: "lob-123" };

  beforeEach(() => {
    mockFindOrCreateAgent.mockReset();
    mockFindOrCreateCarrier.mockReset();
    mockFindOrCreateLOB.mockReset();
    mockFindOrCreateAccount.mockReset();
    mockFindOrCreateUser.mockReset();
    mockUpsertPolicy.mockReset();

    mockFindOrCreateAgent.mockResolvedValue(agent);
    mockFindOrCreateUser.mockResolvedValue(user);
    mockFindOrCreateAccount.mockResolvedValue(account);
    mockFindOrCreateCarrier.mockResolvedValue(carrier);
    mockFindOrCreateLOB.mockResolvedValue(lob);
  });

  test("should create master records and save the policy with their IDs", async () => {
    mockUpsertPolicy.mockResolvedValue({
      _id: "policy-123",
      policyNumber: "POL-001",
    });

    const result = await persistTransformedRow(transformedData);

    expect(mockFindOrCreateAgent).toHaveBeenCalledWith("John Agent");
    expect(mockFindOrCreateUser).toHaveBeenCalledWith(transformedData.userData);
    expect(mockFindOrCreateAccount).toHaveBeenCalledWith(
      "ABC Account",
      "Individual",
    );
    expect(mockFindOrCreateCarrier).toHaveBeenCalledWith("ABC Insurance");
    expect(mockFindOrCreateLOB).toHaveBeenCalledWith("Health");

    expect(mockUpsertPolicy).toHaveBeenCalledWith({
      ...transformedData.policyData,
      agentId: "agent-123",
      userId: "user-123",
      accountId: "account-123",
      carrierId: "carrier-123",
      lobId: "lob-123",
    });

    expect(result).toEqual({
      success: true,
      policyId: "policy-123",
      policyNumber: "POL-001",
    });
  });

  test("should not save the policy when master-data persistence fails", async () => {
    mockFindOrCreateUser.mockRejectedValue(new Error("User email conflict"));

    await expect(persistTransformedRow(transformedData)).rejects.toThrow(
      "User email conflict",
    );

    expect(mockUpsertPolicy).not.toHaveBeenCalled();
  });

  test("should propagate policy persistence errors", async () => {
    mockUpsertPolicy.mockRejectedValue(
      new Error("Policy database operation failed"),
    );

    await expect(persistTransformedRow(transformedData)).rejects.toThrow(
      "Policy database operation failed",
    );

    expect(mockUpsertPolicy).toHaveBeenCalledTimes(1);
  });
});
