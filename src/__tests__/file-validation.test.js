import XLSX from "xlsx";
import validateImportFile from "../services/import/file-validation.service.js";

describe("validateImportFile", () => {
  const validHeaders = [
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
  ].join(",");

  test("should accept a valid CSV file", () => {
    const file = {
      originalname: "policies.csv",
      buffer: Buffer.from(validHeaders),
    };

    expect(() => validateImportFile(file)).not.toThrow();
  });

  test("should reject an empty CSV file", () => {
    const file = {
      originalname: "policies.csv",
      buffer: Buffer.from(""),
    };

    expect(() => validateImportFile(file)).toThrow("CSV file is empty");
  });

  test("should reject a CSV with missing required headers", () => {
    const file = {
      originalname: "policies.csv",
      buffer: Buffer.from("policy_number,email"),
    };

    expect(() => validateImportFile(file)).toThrow(
      "CSV is missing required columns:",
    );
  });

  test("should accept a valid XLSX workbook", () => {
    const workbook = XLSX.utils.book_new();

    const worksheet = XLSX.utils.aoa_to_sheet([
      ["agent", "policy_number"],
      ["John Agent", "POL-001"],
    ]);

    XLSX.utils.book_append_sheet(workbook, worksheet, "Policies");

    const buffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx",
    });

    const file = {
      originalname: "policies.xlsx",
      buffer,
    };

    expect(() => validateImportFile(file)).not.toThrow();
  });

  test("should reject a corrupted XLSX file", () => {
    const file = {
      originalname: "policies.xlsx",
      buffer: Buffer.from("This is not an Excel workbook"),
    };

    expect(() => validateImportFile(file)).toThrow(
      "Invalid or corrupted XLSX file",
    );
  });

  test("should reject an XLSX workbook without worksheets", () => {
    const file = {
      originalname: "policies.xlsx",
      buffer: Buffer.from("PK\x03\x04"),
    };

    expect(() => validateImportFile(file)).toThrow(
      "Invalid or corrupted XLSX file",
    );
  });

  test("should reject a missing file", () => {
    expect(() => validateImportFile(undefined)).toThrow("Please upload a file");
  });

  test("should reject unsupported extensions", () => {
    const file = {
      originalname: "policies.txt",
      buffer: Buffer.from("some content"),
    };

    expect(() => validateImportFile(file)).toThrow(
      "Only CSV and XLSX files are supported",
    );
  });
});
