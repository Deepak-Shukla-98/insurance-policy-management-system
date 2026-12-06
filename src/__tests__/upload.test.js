import { jest } from "@jest/globals";

const mockUploadImportFile = jest.fn();

jest.unstable_mockModule("../services/import/upload.service.js", () => ({
  default: mockUploadImportFile,
}));

const request = (await import("supertest")).default;
const app = (await import("../app.js")).default;

describe("Import Upload API", () => {
  beforeEach(() => {
    mockUploadImportFile.mockReset();
  });

  const validCsv = [
    "agent,policy_number,firstname,dob,phone,account_name,account_type,company_name,category_name,email",
    "John Agent,POL-001,Alice,1/15/1990,9876543210,ABC Account,Individual,ABC Insurance,Health,alice@example.com",
  ].join("\n");

  test("should accept a valid CSV file", async () => {
    const mockResult = {
      jobId: "test-job-123",
      fileName: "policies.csv",
      status: "pending",
      message: "File uploaded. Import has been queued for processing.",
    };

    mockUploadImportFile.mockResolvedValue(mockResult);

    const response = await request(app)
      .post("/api/imports")
      .attach("file", Buffer.from(validCsv), "policies.csv");

    expect(response.status).toBe(202);
    expect(response.body).toEqual({
      success: true,
      data: mockResult,
    });

    expect(mockUploadImportFile).toHaveBeenCalledWith(
      expect.objectContaining({
        originalname: "policies.csv",
        mimetype: "text/csv",
      }),
    );
  });

  test("should return 400 when no file is uploaded", async () => {
    const response = await request(app).post("/api/imports");

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Please upload a file");

    expect(mockUploadImportFile).not.toHaveBeenCalled();
  });

  test("should reject unsupported file extensions", async () => {
    const response = await request(app)
      .post("/api/imports")
      .attach("file", Buffer.from("some content"), "policies.txt");

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Only CSV and XLSX files are supported");

    expect(mockUploadImportFile).not.toHaveBeenCalled();
  });

  test("should reject CSV files with missing required headers", async () => {
    const response = await request(app)
      .post("/api/imports")
      .attach("file", Buffer.from("policy_number,email"), "policies.csv");

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain("CSV is missing required columns:");

    expect(mockUploadImportFile).not.toHaveBeenCalled();
  });

  test("should return 500 when upload service fails", async () => {
    mockUploadImportFile.mockRejectedValue(new Error("File upload failed"));

    const response = await request(app)
      .post("/api/imports")
      .attach("file", Buffer.from(validCsv), "policies.csv");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      success: false,
      message: "File upload failed",
    });
  });
});
