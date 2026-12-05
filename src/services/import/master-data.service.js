import Agent from "../../models/Agent.js";
import User from "../../models/User.js";
import Account from "../../models/Account.js";
import LOB from "../../models/LOB.js";
import Carrier from "../../models/Carrier.js";

const normalize = (value) => value.trim().toLowerCase();

const findOrCreateAgent = async (agentName) => {
  const name = agentName.trim();
  const agentNameNormalized = normalize(name);

  return Agent.findOneAndUpdate(
    { agentNameNormalized },
    {
      $setOnInsert: {
        agentName: name,
        agentNameNormalized,
      },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
    },
  );
};

const findOrCreateCarrier = async (companyName) => {
  const name = companyName.trim();
  const companyNameNormalized = normalize(name);

  return Carrier.findOneAndUpdate(
    { companyNameNormalized },
    {
      $setOnInsert: {
        companyName: name,
        companyNameNormalized,
      },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
    },
  );
};

const findOrCreateLOB = async (categoryName) => {
  const name = categoryName.trim();
  const categoryNameNormalized = normalize(name);

  return LOB.findOneAndUpdate(
    { categoryNameNormalized },
    {
      $setOnInsert: {
        categoryName: name,
        categoryNameNormalized,
      },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
    },
  );
};

const findOrCreateAccount = async (accountName, accountType) => {
  const name = accountName.trim();
  const type = accountType.trim();

  const accountNameNormalized = normalize(name);
  const accountTypeNormalized = normalize(type);

  const identityKey = JSON.stringify([
    accountNameNormalized,
    accountTypeNormalized,
  ]);

  return Account.findOneAndUpdate(
    { identityKey },
    {
      $setOnInsert: {
        accountName: name,
        accountNameNormalized,
        accountType: type,
        accountTypeNormalized,
        identityKey,
      },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
    },
  );
};

const findOrCreateUser = async (userData) => {
  const { email, firstName, dob, phone } = userData;

  if (!email || !firstName || !dob || !phone) {
    throw new Error("User email, first name, DOB and phone are required");
  }

  const normalizedEmail = normalize(email);
  const normalizedFirstName = normalize(firstName);
  const normalizedPhone = String(phone).replace(/\D/g, "");

  const userDocument = {
    ...userData,
    email: normalizedEmail,
    firstNameNormalized: normalizedFirstName,
    phoneNormalized: normalizedPhone,
  };

  let user;

  try {
    user = await User.findOneAndUpdate(
      { email: normalizedEmail },
      { $setOnInsert: userDocument },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
      },
    );
  } catch (error) {
    // Another concurrent operation may have inserted this email first.
    if (error.code !== 11000) {
      throw error;
    }

    user = await User.findOne({ email: normalizedEmail });
  }

  if (!user) {
    throw new Error(`Unable to find or create user: ${normalizedEmail}`);
  }

  const hasConflictingDetails =
    user.firstNameNormalized !== normalizedFirstName ||
    user.dob !== dob ||
    user.phoneNormalized !== normalizedPhone;

  if (hasConflictingDetails) {
    throw new Error(
      `Email ${normalizedEmail} is already associated with different user details`,
    );
  }

  return user;
};

export {
  findOrCreateAgent,
  findOrCreateCarrier,
  findOrCreateLOB,
  findOrCreateAccount,
  findOrCreateUser,
};
