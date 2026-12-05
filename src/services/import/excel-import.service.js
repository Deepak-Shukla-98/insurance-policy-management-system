import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import XLSX from "xlsx";

import importCsvFile from "./csv-import.service.js";

const importExcelFile = async (filePath, jobId) => {
  const temporaryCsvPath = path.join(
    path.dirname(filePath),
    `${randomUUID()}.csv`,
  );

  try {
    const workbook = XLSX.readFile(filePath);

    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
      throw new Error("Excel file does not contain any worksheets");
    }

    const worksheet = workbook.Sheets[firstSheetName];

    const csvContent = XLSX.utils.sheet_to_csv(worksheet);

    if (!csvContent.trim()) {
      throw new Error("Excel worksheet is empty");
    }

    await fs.writeFile(temporaryCsvPath, csvContent, "utf8");

    return await importCsvFile(temporaryCsvPath, jobId);
  } finally {
    await fs.rm(temporaryCsvPath, { force: true });
  }
};

export default importExcelFile;
