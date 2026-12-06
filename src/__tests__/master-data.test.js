import { jest } from "@jest/globals";

const mockFindOneAndUpdate = jest.fn();
const mockFindOne = jest.fn();

jest.unstable_mockModule("../models/User.js", () => ({
  default: {
    findOneAndUpdate: mockFindOneAndUpdate,
    findOne: mockFindOne,
  },
}));

const { findOrCreateUser } =
  await import("../services/import/master-data.service.js");

describe("findOrCreateUser", () => {
  const userData = {
    email: "john@example.com",
    firstName: "John",
    dob: "1990-01-01",
    phone: "9876543210",
    gender: "Male",
  };

  const existingUser = {
    _id: "user-123",
    email: "john@example.com",
    firstNameNormalized: "john",
    dob: "1990-01-01",
    phoneNormalized: "9876543210",
  };

  beforeEach(() => {
    mockFindOneAndUpdate.mockReset();
    mockFindOne.mockReset();
  });

  test("should create a new user", async () => {
    mockFindOneAndUpdate.mockResolvedValue(existingUser);

    const result = await findOrCreateUser(userData);

    expect(result).toEqual(existingUser);

    expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
      { email: "john@example.com" },
      {
        $setOnInsert: expect.objectContaining({
          email: "john@example.com",
          firstName: "John",
          firstNameNormalized: "john",
          phoneNormalized: "9876543210",
        }),
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
      },
    );
  });

  test("should reuse an existing user when details match", async () => {
    mockFindOneAndUpdate.mockResolvedValue(existingUser);

    const result = await findOrCreateUser(userData);

    expect(result._id).toBe("user-123");
    expect(mockFindOneAndUpdate).toHaveBeenCalledTimes(1);
  });

  test("should normalize email, first name and phone", async () => {
    mockFindOneAndUpdate.mockResolvedValue({
      ...existingUser,
      phoneNormalized: "919876543210",
    });

    await findOrCreateUser({
      ...userData,
      email: " JOHN@EXAMPLE.COM ",
      firstName: "JOHN",
      phone: "+91 98765-43210",
    });

    expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
      { email: "john@example.com" },
      {
        $setOnInsert: expect.objectContaining({
          email: "john@example.com",
          firstNameNormalized: "john",
          phoneNormalized: "919876543210",
        }),
      },
      expect.any(Object),
    );
  });

  test("should reject an existing email with conflicting details", async () => {
    mockFindOneAndUpdate.mockResolvedValue({
      ...existingUser,
      firstNameNormalized: "james",
    });

    await expect(findOrCreateUser(userData)).rejects.toThrow(
      "Email john@example.com is already associated with different user details",
    );
  });

  test("should reject when required user details are missing", async () => {
    await expect(
      findOrCreateUser({
        email: "john@example.com",
        firstName: "John",
        dob: "1990-01-01",
      }),
    ).rejects.toThrow("User email, first name, DOB and phone are required");

    expect(mockFindOneAndUpdate).not.toHaveBeenCalled();
  });

  test("should handle a duplicate-key race condition", async () => {
    mockFindOneAndUpdate.mockRejectedValue({
      code: 11000,
    });

    mockFindOne.mockResolvedValue(existingUser);

    const result = await findOrCreateUser(userData);

    expect(result).toEqual(existingUser);
    expect(mockFindOne).toHaveBeenCalledWith({
      email: "john@example.com",
    });
  });

  test("should reject conflicting details after a duplicate-key race", async () => {
    mockFindOneAndUpdate.mockRejectedValue({
      code: 11000,
    });

    mockFindOne.mockResolvedValue({
      ...existingUser,
      phoneNormalized: "1111111111",
    });

    await expect(findOrCreateUser(userData)).rejects.toThrow(
      "Email john@example.com is already associated with different user details",
    );
  });
});
