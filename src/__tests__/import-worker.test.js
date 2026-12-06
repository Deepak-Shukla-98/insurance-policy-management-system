import { Worker } from "node:worker_threads";

const workerUrl = new URL(
  "../services/worker/import.worker.js",
  import.meta.url,
);

const createValidRow = (policyNumber) => ({
  agent: "John Agent",
  userType: "Individual",
  policy_mode: "1",
  producer: "Producer A",
  policy_number: policyNumber,
  premium_amount: "1500",
  policy_type: "Life",
  company_name: "ABC Insurance",
  category_name: "Life",
  account_name: "John Account",
  account_type: "Individual",
  email: "john@example.com",
  firstname: "John",
  phone: "9876543210",
  dob: "01/15/1990",
});

const runWorkerBatch = async (batchId, rows) => {
  const worker = new Worker(workerUrl);

  try {
    return await new Promise((resolve, reject) => {
      worker.once("message", resolve);
      worker.once("error", reject);

      worker.postMessage({ batchId, rows });
    });
  } finally {
    await worker.terminate();
  }
};

describe("Import Worker", () => {
  test("should transform valid rows and return the batch ID", async () => {
    const result = await runWorkerBatch(1, [
      {
        rowNumber: 1,
        data: createValidRow("POL-001"),
      },
      {
        rowNumber: 2,
        data: createValidRow("POL-002"),
      },
    ]);

    expect(result.batchId).toBe(1);
    expect(result.transformedRows).toHaveLength(2);
    expect(result.errors).toEqual([]);

    expect(result.transformedRows[0]).toEqual(
      expect.objectContaining({
        rowNumber: 1,
        policyNumber: "POL-001",
        data: expect.objectContaining({
          policyData: expect.objectContaining({
            policyNumber: "POL-001",
          }),
        }),
      }),
    );
  });

  test("should record invalid rows and continue processing valid rows", async () => {
    const invalidRow = createValidRow("POL-002");
    invalidRow.dob = "invalid-date";

    const result = await runWorkerBatch(2, [
      {
        rowNumber: 1,
        data: createValidRow("POL-001"),
      },
      {
        rowNumber: 2,
        data: invalidRow,
      },
      {
        rowNumber: 3,
        data: createValidRow("POL-003"),
      },
    ]);

    expect(result.batchId).toBe(2);
    expect(result.transformedRows).toHaveLength(2);
    expect(result.errors).toHaveLength(1);

    expect(result.errors[0]).toEqual(
      expect.objectContaining({
        rowNumber: 2,
        policyNumber: "POL-002",
      }),
    );

    expect(result.errors[0].message).toContain("dob");
  });

  test("should report validation errors for rows without a policy number", async () => {
    const invalidRow = createValidRow("POL-003");
    delete invalidRow.policy_number;

    const result = await runWorkerBatch(3, [
      {
        rowNumber: 1,
        data: invalidRow,
      },
    ]);

    expect(result.batchId).toBe(3);
    expect(result.transformedRows).toHaveLength(0);
    expect(result.errors).toHaveLength(1);

    expect(result.errors[0].rowNumber).toBe(1);
    expect(result.errors[0].policyNumber).toBeNull();
    expect(result.errors[0].message).toContain("policy_number");
  });
});
