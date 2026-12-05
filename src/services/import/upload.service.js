import path from "node:path";
import localStorage from "../storage/local-storage.service.js";
import { createImportJob, failImportJob } from "./import-job.service.js";
import importCsvFile from "./csv-import.service.js";
import importExcelFile from "./excel-import.service.js";

const uploadImportFile = async (file) => {
  if (!file) {
    throw new Error("Please upload a file");
  }

  const extension = path.extname(file.originalname).toLowerCase();

  if (![".csv", ".xlsx"].includes(extension)) {
    throw new Error("Only CSV and XLSX files are supported");
  }

  const savedFile = await localStorage.saveFile(file);

  try {
    const job = await createImportJob(file.originalname);

    const importFile = extension === ".csv" ? importCsvFile : importExcelFile;

    void importFile(savedFile.filePath, job._id).catch(async (error) => {
      console.error(`Import job ${job._id} failed:`, error.message);
      await failImportJob(job._id);
    });

    return {
      jobId: job._id,
      fileName: job.fileName,
      status: job.status,
      message: "File uploaded. Import has been queued for processing.",
    };
  } catch (error) {
    await localStorage.deleteFile(savedFile.filePath);
    throw error;
  }
};

export default uploadImportFile;
