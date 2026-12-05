
import mongoose from "mongoose";

const policySchema = new mongoose.Schema(
  {
    policyNumber: {
      type: String,
      required: true,
      trim: true,
    },

    policyStartDate: {
      type: Date,
      required: true,
    },

    policyEndDate: {
      type: Date,
      required: true,
    },

    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agent",
      required: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },

    lobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LOB",
      required: true,
    },

    carrierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Carrier",
      required: true,
    },

    policyMode: {
      type: Number,
    },

    policyType: {
      type: String,
      trim: true,
    },

    producer: {
      type: String,
      trim: true,
    },

    csr: {
      type: String,
      trim: true,
    },

    premiumAmount: {
      type: Number,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: "policies",
  }
);

policySchema.index(
  { policyNumber: 1 },
  { unique: true }
);

policySchema.index({ userId: 1 });
policySchema.index({ lobId: 1 });
policySchema.index({ carrierId: 1 });

const Policy = mongoose.model("Policy", policySchema);

export default Policy;
