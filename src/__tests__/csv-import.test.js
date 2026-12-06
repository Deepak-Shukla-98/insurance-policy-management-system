import { jest } from "@jest/globals";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const mockProcessBatch = jest.fn();
const mockPersistTransformedRow = jest.fn();

const mockStartImportJob = jest.fn();
const mockRecordBatchResults = jest.fn();
const mockCompleteImportJob = jest.fn();
const mockFailImportJob = jest.fn();

jest.unstable_mockModule("../services/import/worker-pool.service.js", () => ({
  default: {
    processBatch: mockProcessBatch,
  },
}));

jest.unstable_mockModule("../services/import/import.service.js", () => ({
  persistTransformedRow: mockPersistTransformedRow,
}));

jest.unstable_mockModule("../services/import/import-job.service.js", () => ({
  startImportJob: mockStartImportJob,
  recordBatchResults: mockRecordBatchResults,
  completeImportJob: mockCompleteImportJob,
  failImportJob: mockFailImportJob,
}));

const importCsvFile = (await import("../services/import/csv-import.service.js"))
  .default;

describe("CSV Import Service", () => {
  let tempDirectory;
  let filePath;

  const createCsvFile = async (content) => {
    filePath = path.join(tempDirectory, "policies.csv");
    await fs.writeFile(filePath, content, "utf8");
    return filePath;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    tempDirectory = await fs.mkdtemp(
      path.join(os.tmpdir(), "csv-import-test-"),
    );

    mockStartImportJob.mockResolvedValue({});
    mockRecordBatchResults.mockResolvedValue({});
    mockCompleteImportJob.mockResolvedValue({});
    mockFailImportJob.mockResolvedValue({});

    mockPersistTransformedRow.mockResolvedValue({
      success: true,
    });

    mockProcessBatch.mockImplementation(async (rows) => ({
      transformedRows: rows.map((item) => ({
        rowNumber: item.rowNumber,
        policyNumber: item.data.policy_number,
        data: item.data,
      })),
      errors: [],
    }));
  });

  afterEach(async () => {
    await fs.rm(tempDirectory, {
      recursive: true,
      force: true,
    });
  });

  test("should reject when the CSV file does not exist", async () => {
    await expect(
      importCsvFile(path.join(tempDirectory, "missing.csv"), "job-123"),
    ).rejects.toThrow("CSV file not found");

    expect(mockStartImportJob).not.toHaveBeenCalled();
  });

  test("should reject when the import job ID is missing", async () => {
    await createCsvFile("policy_number,email\nPOL-001,john@example.com");

    await expect(importCsvFile(filePath, "")).rejects.toThrow(
      "Import job ID is required",
    );
  });

  test("should reject an invalid batch size", async () => {
    await createCsvFile("policy_number,email\nPOL-001,john@example.com");

    await expect(importCsvFile(filePath, "job-123", 0)).rejects.toThrow(
      "Batch size must be a positive integer",
    );
  });

  test("should process CSV rows in batches and complete the import", async () => {
    await createCsvFile(
      [
        "policy_number,email",
        "POL-001,john@example.com",
        "POL-002,jane@example.com",
        "POL-003,bob@example.com",
      ].join("\n"),
    );

    const result = await importCsvFile(filePath, "job-123", 2);

    expect(result).toEqual({
      totalRows: 3,
      successfulRows: 3,
      failedRows: 0,
      errors: [],
    });

    expect(mockStartImportJob).toHaveBeenCalledWith("job-123");

    expect(mockProcessBatch).toHaveBeenCalledTimes(2);

    expect(mockPersistTransformedRow).toHaveBeenCalledTimes(3);

    expect(mockRecordBatchResults).toHaveBeenCalledTimes(2);

    expect(mockCompleteImportJob).toHaveBeenCalledWith("job-123", 3);

    expect(mockFailImportJob).not.toHaveBeenCalled();
  });

  test("should record worker validation errors and continue processing", async () => {
    await createCsvFile(
      [
        "policy_number,email",
        "POL-001,john@example.com",
        "POL-002,invalid-email",
      ].join("\n"),
    );

    mockProcessBatch.mockResolvedValue({
      transformedRows: [
        {
          rowNumber: 1,
          policyNumber: "POL-001",
          data: {
            policy_number: "POL-001",
            email: "john@example.com",
          },
        },
      ],
      errors: [
        {
          rowNumber: 2,
          policyNumber: "POL-002",
          message: "Invalid email",
        },
      ],
    });

    const result = await importCsvFile(filePath, "job-123", 2);

    expect(result).toEqual({
      totalRows: 2,
      successfulRows: 1,
      failedRows: 1,
      errors: [
        {
          rowNumber: 2,
          policyNumber: "POL-002",
          message: "Invalid email",
        },
      ],
    });

    expect(mockPersistTransformedRow).toHaveBeenCalledTimes(1);
    expect(mockCompleteImportJob).toHaveBeenCalledWith("job-123", 2);
  });

  test("should record persistence failures without stopping other rows", async () => {
    await createCsvFile(
      [
        "policy_number,email",
        "POL-001,john@example.com",
        "POL-002,jane@example.com",
      ].join("\n"),
    );

    mockPersistTransformedRow
      .mockRejectedValueOnce(new Error("User email conflict"))
      .mockResolvedValueOnce({ success: true });

    const result = await importCsvFile(filePath, "job-123", 2);

    expect(result.totalRows).toBe(2);
    expect(result.successfulRows).toBe(1);
    expect(result.failedRows).toBe(1);

    expect(result.errors).toEqual([
      {
        rowNumber: 1,
        policyNumber: "POL-001",
        message: "User email conflict",
      },
    ]);

    expect(mockPersistTransformedRow).toHaveBeenCalledTimes(2);
    expect(mockCompleteImportJob).toHaveBeenCalledWith("job-123", 2);
  });

  test("should record all rows as failed when worker processing fails", async () => {
    await createCsvFile(
      [
        "policy_number,email",
        "POL-001,john@example.com",
        "POL-002,jane@example.com",
      ].join("\n"),
    );

    mockProcessBatch.mockRejectedValue(new Error("Worker processing failed"));

    const result = await importCsvFile(filePath, "job-123", 2);

    expect(result.totalRows).toBe(2);
    expect(result.successfulRows).toBe(0);
    expect(result.failedRows).toBe(2);

    expect(result.errors).toEqual([
      {
        rowNumber: 1,
        policyNumber: "POL-001",
        message: "Worker processing failed",
      },
      {
        rowNumber: 2,
        policyNumber: "POL-002",
        message: "Worker processing failed",
      },
    ]);

    expect(mockPersistTransformedRow).not.toHaveBeenCalled();
    expect(mockCompleteImportJob).toHaveBeenCalledWith("job-123", 2);
  });

  test("should mark the import job as failed when the CSV stream fails", async () => {
    await createCsvFile("policy_number,email\nPOL-001,john@example.com");

    mockStartImportJob.mockRejectedValue(
      new Error("Unable to start import job"),
    );

    await expect(importCsvFile(filePath, "job-123")).rejects.toThrow(
      "Unable to start import job",
    );

    expect(mockFailImportJob).toHaveBeenCalledWith("job-123");
    expect(mockCompleteImportJob).not.toHaveBeenCalled();
  });
});
