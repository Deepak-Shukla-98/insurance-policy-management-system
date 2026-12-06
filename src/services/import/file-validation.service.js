import path from "node:path";
import XLSX from "xlsx";

const REQUIRED_HEADERS = [
  "agent",
  "policy_number",
  "firstname",
  "dob",
  "phone",
  "account_name",
  "account_type",
  "company_name",
  "category_name",
  "email",
];

const validateCsv = (buffer) => {
  const content = buffer.toString("utf8");

  if (!content.trim()) {
    throw new Error("CSV file is empty");
  }

  const firstLine = content.split(/\r?\n/, 1)[0];

  const headers = firstLine
    .replace(/^\uFEFF/, "")
    .split(",")
    .map((header) => header.trim().replace(/^"|"$/g, ""));

  const missingHeaders = REQUIRED_HEADERS.filter(
    (header) => !headers.includes(header),
  );

  if (missingHeaders.length > 0) {
    throw new Error(
      `CSV is missing required columns: ${missingHeaders.join(", ")}`,
    );
  }
};

const validateExcel = (buffer) => {
  // XLSX files are ZIP archives and start with the PK signature.
  const isZipFile =
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04;

  if (!isZipFile) {
    throw new Error("Invalid or corrupted XLSX file");
  }

  let workbook;

  try {
    workbook = XLSX.read(buffer, {
      type: "buffer",
      bookSheets: true,
    });
  } catch {
    throw new Error("Invalid or corrupted XLSX file");
  }

  if (!workbook.SheetNames.length) {
    throw new Error("Excel file does not contain any worksheets");
  }
};

const validateImportFile = (file) => {
  if (!file?.buffer) {
    throw new Error("Please upload a file");
  }

  const extension = path.extname(file.originalname).toLowerCase();

  if (extension === ".csv") {
    validateCsv(file.buffer);
  } else if (extension === ".xlsx") {
    validateExcel(file.buffer);
  } else {
    throw new Error("Only CSV and XLSX files are supported");
  }
};

export default validateImportFile;
