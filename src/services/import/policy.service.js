
import Policy from "../../models/Policy.js";

const upsertPolicy = async (policyData) => {
  const { policyNumber, ...updateData } = policyData;

  if (!policyNumber) {
    throw new Error("Policy number is required");
  }

  return Policy.findOneAndUpdate(
    { policyNumber: String(policyNumber).trim() },
    {
      $set: updateData,
      $setOnInsert: {
        policyNumber: String(policyNumber).trim(),
      },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
    }
  );
};

export default upsertPolicy;
