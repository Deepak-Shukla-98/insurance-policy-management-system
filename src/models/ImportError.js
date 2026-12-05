import mongoose from "mongoose";

const importErrorSchema = new mongoose.Schema(
  {
    importJobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ImportJob",
      required: true,
    },

    rowNumber: {
      type: Number,
      required: true,
    },

    policyNumber: {
      type: String,
      default: null,
    },

    message: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "import_errors",
  },
);

importErrorSchema.index({ importJobId: 1, rowNumber: 1 });

const ImportError = mongoose.model("ImportError", importErrorSchema);

export default ImportError;
