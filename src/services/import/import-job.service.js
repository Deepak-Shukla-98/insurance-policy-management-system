import ImportJob from "../../models/ImportJob.js";
import ImportError from "../../models/ImportError.js";

export const createImportJob = async (fileName) => {
  return ImportJob.create({
    fileName,
    status: "pending",
  });
};

export const startImportJob = async (jobId) => {
  return ImportJob.updateOne(
    { _id: jobId, status: "pending" },
    {
      $set: {
        status: "processing",
        startedAt: new Date(),
      },
    },
  );
};

export const recordBatchResults = async (jobId, result) => {
  const processedRows = result.successfulRows + result.failedRows;

  await ImportJob.updateOne(
    { _id: jobId, status: "processing" },
    {
      $inc: {
        processedRows,
        successfulRows: result.successfulRows,
        failedRows: result.failedRows,
      },
    },
  );

  if (result.errors.length > 0) {
    await ImportError.insertMany(
      result.errors.map((error) => ({
        importJobId: jobId,
        rowNumber: error.rowNumber,
        policyNumber: error.policyNumber,
        message: error.message,
      })),
    );
  }
};

export const completeImportJob = async (jobId, totalRows) => {
  return ImportJob.updateOne(
    { _id: jobId, status: "processing" },
    {
      $set: {
        status: "completed",
        totalRows,
        completedAt: new Date(),
      },
    },
  );
};

export const failImportJob = async (jobId) =>
  ImportJob.updateOne(
    { _id: jobId, status: { $in: ["pending", "processing"] } },
    { $set: { status: "failed", completedAt: new Date() } },
  );
