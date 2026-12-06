// node src/test-import.js
import "dotenv/config";

import connectDatabase from "./config/database.js";
import mongoose from "mongoose";
import { persistTransformedRow } from "./services/import/import.service.js";
import transformImportRow from "./services/import/row-transform.service.js";

const sampleRow = {
  agent: "Alex Watson",
  userType: "Individual",
  policy_mode: "1",
  producer: "Test Producer",
  policy_number: "TEST-POLICY-001",
  premium_amount: "7500",
  policy_type: "Health",
  company_name: "Test Insurance Company",
  category_name: "Health",
  policy_start_date: "2025-01-01",
  policy_end_date: "2026-01-01",
  csr: "Test CSR",
  account_name: "Test Account",
  email: "test@example.com",
  gender: "Male",
  firstname: "Test User",
  city: "Delhi",
  account_type: "Individual",
  phone: "9876543210",
  address: "Test Address",
  state: "Delhi",
  zip: "110001",
  dob: "1990-01-01",
};

// Retain the existing single-row import functionality.
const processImportRow = async (row) => {
  const transformedData = transformImportRow(row);
  return persistTransformedRow(transformedData);
};

try {
  await connectDatabase();
  const result = await processImportRow(sampleRow);

  console.log("Import result:", result);
} catch (error) {
  console.error("Import failed:", error.message);
} finally {
  await mongoose.disconnect();
}
