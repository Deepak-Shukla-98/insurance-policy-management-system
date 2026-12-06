import { jest } from "@jest/globals";

const mockCreate = jest.fn();
const mockUpdateOne = jest.fn();
const mockInsertMany = jest.fn();

jest.unstable_mockModule("../models/ImportJob.js", () => ({
  default: {
    create: mockCreate,
    updateOne: mockUpdateOne,
  },
}));

jest.unstable_mockModule("../models/ImportError.js", () => ({
  default: {
    insertMany: mockInsertMany,
  },
}));

const {
  createImportJob,
  startImportJob,
  recordBatchResults,
  completeImportJob,
  failImportJob,
} = await import("../services/import/import-job.service.js");

describe("Import Job Service", () => {
  beforeEach(() => {
    mockCreate.mockReset();
    mockUpdateOne.mockReset();
    mockInsertMany.mockReset();

    mockUpdateOne.mockResolvedValue({ acknowledged: true });
    mockInsertMany.mockResolvedValue([]);
  });

  test("should create an import job with pending status", async () => {
    const createdJob = {
      _id: "job-123",
      fileName: "policies.csv",
      status: "pending",
    };

    mockCreate.mockResolvedValue(createdJob);

    const result = await createImportJob("policies.csv");

    expect(result).toEqual(createdJob);

    expect(mockCreate).toHaveBeenCalledWith({
      fileName: "policies.csv",
      status: "pending",
    });
  });

  test("should mark an import job as processing", async () => {
    await startImportJob("job-123");

    expect(mockUpdateOne).toHaveBeenCalledWith(
      {
        _id: "job-123",
        status: "pending",
      },
      {
        $set: expect.objectContaining({
          status: "processing",
          startedAt: expect.any(Date),
        }),
      },
    );
  });

  test("should update row counters after processing a batch", async () => {
    await recordBatchResults("job-123", {
      successfulRows: 8,
      failedRows: 2,
      errors: [],
    });

    expect(mockUpdateOne).toHaveBeenCalledWith(
      {
        _id: "job-123",
        status: "processing",
      },
      {
        $inc: {
          processedRows: 10,
          successfulRows: 8,
          failedRows: 2,
        },
      },
    );

    expect(mockInsertMany).not.toHaveBeenCalled();
  });

  test("should save import errors for failed rows", async () => {
    const errors = [
      {
        rowNumber: 5,
        policyNumber: "POL-005",
        message: "Invalid email",
      },
      {
        rowNumber: 8,
        policyNumber: "POL-008",
        message: "Invalid DOB",
      },
    ];

    await recordBatchResults("job-123", {
      successfulRows: 8,
      failedRows: 2,
      errors,
    });

    expect(mockInsertMany).toHaveBeenCalledWith([
      {
        importJobId: "job-123",
        rowNumber: 5,
        policyNumber: "POL-005",
        message: "Invalid email",
      },
      {
        importJobId: "job-123",
        rowNumber: 8,
        policyNumber: "POL-008",
        message: "Invalid DOB",
      },
    ]);
  });

  test("should mark an import job as completed", async () => {
    await completeImportJob("job-123", 100);

    expect(mockUpdateOne).toHaveBeenCalledWith(
      {
        _id: "job-123",
        status: "processing",
      },
      {
        $set: expect.objectContaining({
          status: "completed",
          totalRows: 100,
          completedAt: expect.any(Date),
        }),
      },
    );
  });

  test("should mark a pending or processing job as failed", async () => {
    await failImportJob("job-123");

    expect(mockUpdateOne).toHaveBeenCalledWith(
      {
        _id: "job-123",
        status: {
          $in: ["pending", "processing"],
        },
      },
      {
        $set: expect.objectContaining({
          status: "failed",
          completedAt: expect.any(Date),
        }),
      },
    );
  });
});
