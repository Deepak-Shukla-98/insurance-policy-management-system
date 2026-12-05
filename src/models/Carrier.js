
import mongoose from "mongoose";

const carrierSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: true,
      trim: true,
    },

    companyNameNormalized: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: "carriers",
  }
);

carrierSchema.index(
  { companyNameNormalized: 1 },
  { unique: true }
);

const Carrier = mongoose.model("Carrier", carrierSchema);

export default Carrier;
