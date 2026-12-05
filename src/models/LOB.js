
import mongoose from "mongoose";

const lobSchema = new mongoose.Schema(
  {
    categoryName: {
      type: String,
      required: true,
      trim: true,
    },

    categoryNameNormalized: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: "lines_of_business",
  }
);

lobSchema.index(
  { categoryNameNormalized: 1 },
  { unique: true }
);

const LOB = mongoose.model("LOB", lobSchema);

export default LOB;
    