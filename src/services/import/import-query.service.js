import mongoose from "mongoose";
import ImportJob from "../../models/ImportJob.js";
import ImportError from "../../models/ImportError.js";

export const getImportJobById = async (jobId) => {
  if (!mongoose.isValidObjectId(jobId)) {
    throw new Error("Invalid import job ID");
  }

  const job = await ImportJob.findById(jobId).lean();

  if (!job) {
    throw new Error("Import job not found");
  }

  return job;
};

export const getImportErrors = async (jobId, page = 1, limit = 50) => {
  if (!mongoose.isValidObjectId(jobId)) {
    throw new Error("Invalid import job ID");
  }

  const jobExists = await ImportJob.exists({ _id: jobId });

  if (!jobExists) {
    throw new Error("Import job not found");
  }

  if (!Number.isInteger(page) || page < 1) {
    throw new Error("Page must be a positive integer");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Limit must be between 1 and 100");
  }

  const skip = (page - 1) * limit;

  const [errors, totalErrors] = await Promise.all([
    ImportError.find({ importJobId: jobId })
      .sort({ rowNumber: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    ImportError.countDocuments({ importJobId: jobId }),
  ]);

  return {
    page,
    limit,
    totalErrors,
    totalPages: Math.ceil(totalErrors / limit),
    errors,
  };
};
