import { Router } from "express";
import {
  getImportJobById,
  getImportErrors,
} from "../services/import/import-query.service.js";

const router = Router();

// GET /api/imports/:jobId
router.get("/:jobId", async (req, res) => {
  try {
    const job = await getImportJobById(req.params.jobId);

    return res.status(200).json({
      success: true,
      data: job,
    });
  } catch (error) {
    const statusCode = error.message === "Import job not found" ? 404 : 400;

    return res.status(statusCode).json({
      success: false,
      message: error.message,
    });
  }
});

// GET /api/imports/:jobId/errors?page=1&limit=50
router.get("/:jobId/errors", async (req, res) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 50);

    const result = await getImportErrors(req.params.jobId, page, limit);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    const statusCode = error.message === "Import job not found" ? 404 : 400;

    return res.status(statusCode).json({
      success: false,
      message: error.message,
    });
  }
});

export default router;
