import { parentPort } from "node:worker_threads";
import transformImportRow from "../import/row-transform.service.js";

if (!parentPort) {
  throw new Error("This file must be executed as a Worker Thread");
}

parentPort.on("message", ({ batchId, rows }) => {
  const transformedRows = [];
  const errors = [];

  for (const item of rows) {
    try {
      const transformedData = transformImportRow(item.data);

      transformedRows.push({
        rowNumber: item.rowNumber,
        policyNumber: item.data.policy_number || null,
        data: transformedData,
      });
    } catch (error) {
      errors.push({
        rowNumber: item.rowNumber,
        policyNumber: item.data?.policy_number || null,
        message: error.message,
      });
    }
  }

  parentPort.postMessage({
    batchId,
    transformedRows,
    errors,
  });
});
