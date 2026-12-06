// node src/test-csv-import.js "./data-sheet.csv"
import "dotenv/config";
import mongoose from "mongoose";
import path from "node:path";

import connectDB from "./config/database.js";
import importCsvFile from "./services/import/csv-import.service.js";
import importWorkerPool from "./services/import/worker-pool.service.js";
import { createImportJob } from "./services/import/import-job.service.js";

const filePath = process.argv[2];

try {
  await connectDB();

  const job = await createImportJob(path.basename(filePath));

  console.log("Import job created:", job._id);

  const result = await importCsvFile(filePath, job._id);

  console.log("\nCSV import completed");
  console.log("--------------------");
  console.log(`Job ID: ${job._id}`);
  console.log(`Total rows: ${result.totalRows}`);
  console.log(`Successful: ${result.successfulRows}`);
  console.log(`Failed: ${result.failedRows}`);

  if (result.errors.length > 0) {
    console.log("\nErrors:");
    console.table(result.errors);
  }
} catch (error) {
  console.error("CSV import failed:", error.message);
  process.exitCode = 1;
} finally {
  await importWorkerPool.close();
  await mongoose.disconnect();
}
