import {
  findOrCreateAgent,
  findOrCreateCarrier,
  findOrCreateLOB,
  findOrCreateAccount,
  findOrCreateUser,
} from "./master-data.service.js";
import upsertPolicy from "./policy.service.js";
import transformImportRow from "./row-transform.service.js";

export const persistTransformedRow = async (transformedData) => {
  const {
    agentName,
    userData,
    accountName,
    accountType,
    companyName,
    categoryName,
    policyData,
  } = transformedData;

  const [agent, user, account, carrier, lob] = await Promise.all([
    findOrCreateAgent(agentName),
    findOrCreateUser(userData),
    findOrCreateAccount(accountName, accountType),
    findOrCreateCarrier(companyName),
    findOrCreateLOB(categoryName),
  ]);

  const policy = await upsertPolicy({
    ...policyData,
    agentId: agent._id,
    userId: user._id,
    accountId: account._id,
    carrierId: carrier._id,
    lobId: lob._id,
  });

  return {
    success: true,
    policyId: policy._id,
    policyNumber: policy.policyNumber,
  };
};
