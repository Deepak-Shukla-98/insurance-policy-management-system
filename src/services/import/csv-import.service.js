import fs from "node:fs";
import csv from "csv-parser";
import importWorkerPool from "./worker-pool.service.js";
import { persistTransformedRow } from "./import.service.js";
import {
  startImportJob,
  recordBatchResults,
  completeImportJob,
  failImportJob,
} from "./import-job.service.js";

const DEFAULT_BATCH_SIZE = 500;
const MAX_IN_FLIGHT_BATCHES = 2;

const importCsvFile = async (
  filePath,
  jobId,
  batchSize = DEFAULT_BATCH_SIZE,
) => {
  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV file not found: ${filePath}`);
  }

  if (!jobId) {
    throw new Error("Import job ID is required");
  }

  if (!Number.isInteger(batchSize) || batchSize < 1) {
    throw new Error("Batch size must be a positive integer");
  }

  const results = {
    totalRows: 0,
    successfulRows: 0,
    failedRows: 0,
    errors: [],
  };

  let batch = [];
  let rowNumber = 0;
  const pendingBatches = [];

  const processBatch = async (rows) => {
    const batchResults = {
      successfulRows: 0,
      failedRows: 0,
      errors: [],
    };

    try {
      const workerResult = await importWorkerPool.processBatch(rows);

      batchResults.failedRows += workerResult.errors.length;
      batchResults.errors.push(...workerResult.errors);

      for (const item of workerResult.transformedRows) {
        try {
          await persistTransformedRow(item.data);
          batchResults.successfulRows++;
        } catch (error) {
          batchResults.failedRows++;

          batchResults.errors.push({
            rowNumber: item.rowNumber,
            policyNumber: item.policyNumber,
            message: error.message,
          });
        }
      }
    } catch (error) {
      batchResults.failedRows += rows.length;

      batchResults.errors.push(
        ...rows.map((item) => ({
          rowNumber: item.rowNumber,
          policyNumber: item.data.policy_number || null,
          message: error.message,
        })),
      );
    }

    await recordBatchResults(jobId, batchResults);

    results.successfulRows += batchResults.successfulRows;
    results.failedRows += batchResults.failedRows;
    results.errors.push(...batchResults.errors);
  };

  try {
    await startImportJob(jobId);

    const parser = fs.createReadStream(filePath).pipe(
      csv({
        strict: true,
        mapHeaders: ({ header }) => header.trim().replace(/^\uFEFF/, ""),
      }),
    );

    for await (const row of parser) {
      rowNumber++;
      results.totalRows++;

      batch.push({
        rowNumber,
        data: row,
      });

      if (batch.length >= batchSize) {
        pendingBatches.push(processBatch(batch));
        batch = [];

        if (pendingBatches.length >= MAX_IN_FLIGHT_BATCHES) {
          await pendingBatches.shift();
        }
      }
    }

    if (batch.length > 0) {
      pendingBatches.push(processBatch(batch));
    }

    await Promise.all(pendingBatches);

    await completeImportJob(jobId, results.totalRows);

    return results;
  } catch (error) {
    await failImportJob(jobId);
    throw error;
  }
};

export default importCsvFile;
