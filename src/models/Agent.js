
import mongoose from "mongoose";

const agentSchema = new mongoose.Schema(
  {
    agentName: {
      type: String,
      required: true,
      trim: true,
    },

    agentNameNormalized: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: "agents",
  }
);

agentSchema.index(
  { agentNameNormalized: 1 },
  { unique: true }
);

const Agent = mongoose.model("Agent", agentSchema);

export default Agent;
