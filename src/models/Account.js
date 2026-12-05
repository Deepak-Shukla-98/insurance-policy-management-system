
import mongoose from "mongoose";

const accountSchema = new mongoose.Schema(
  {
    accountName: {
      type: String,
      required: true,
      trim: true,
    },

    accountNameNormalized: {
      type: String,
      required: true,
      trim: true,
    },

    accountType: {
      type: String,
      trim: true,
    },

    accountTypeNormalized: {
      type: String,
      trim: true,
    },

    identityKey: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: "accounts",
  }
);

accountSchema.index(
  { identityKey: 1 },
  { unique: true }
);

const Account = mongoose.model("Account", accountSchema);

export default Account;
