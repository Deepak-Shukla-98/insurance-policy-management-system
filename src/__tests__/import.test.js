import { jest } from "@jest/globals";

const mockGetImportJobById = jest.fn();
const mockGetImportErrors = jest.fn();

jest.unstable_mockModule("../services/import/import-query.service.js", () => ({
  getImportJobById: mockGetImportJobById,
  getImportErrors: mockGetImportErrors,
}));

const request = (await import("supertest")).default;
const app = (await import("../app.js")).default;

describe("Import Job APIs", () => {
  beforeEach(() => {
    mockGetImportJobById.mockReset();
    mockGetImportErrors.mockReset();
  });

  test("should return import job details", async () => {
    const mockJob = {
      _id: "job-123",
      fileName: "policies.csv",
      status: "completed",
      totalRows: 100,
      successfulRows: 95,
      failedRows: 5,
    };

    mockGetImportJobById.mockResolvedValue(mockJob);

    const response = await request(app).get("/api/imports/job-123");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: mockJob,
    });

    expect(mockGetImportJobById).toHaveBeenCalledWith("job-123");
  });

  test("should return 404 when import job is not found", async () => {
    mockGetImportJobById.mockRejectedValue(new Error("Import job not found"));

    const response = await request(app).get("/api/imports/unknown-job");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: "Import job not found",
    });
  });

  test("should return paginated import errors", async () => {
    const mockResult = {
      errors: [
        {
          rowNumber: 5,
          policyNumber: "POL-005",
          message: "Invalid email",
        },
      ],
      totalErrors: 25,
      totalPages: 3,
      currentPage: 2,
    };

    mockGetImportErrors.mockResolvedValue(mockResult);

    const response = await request(app)
      .get("/api/imports/job-123/errors")
      .query({ page: 2, limit: 10 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: mockResult,
    });

    expect(mockGetImportErrors).toHaveBeenCalledWith("job-123", 2, 10);
  });

  test("should use default pagination values", async () => {
    mockGetImportErrors.mockResolvedValue({
      errors: [],
      totalErrors: 0,
      totalPages: 0,
      currentPage: 1,
    });

    const response = await request(app).get("/api/imports/job-123/errors");

    expect(response.status).toBe(200);

    expect(mockGetImportErrors).toHaveBeenCalledWith("job-123", 1, 50);
  });

  test("should return 404 when import job errors are requested for a missing job", async () => {
    mockGetImportErrors.mockRejectedValue(new Error("Import job not found"));

    const response = await request(app).get("/api/imports/unknown-job/errors");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: "Import job not found",
    });
  });
});
