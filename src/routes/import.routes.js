import { Router } from "express";
import {
  getImportJobById,
  getImportErrors,
} from "../services/import/import-query.service.js";

const router = Router();

/**
 * @swagger
 * /api/imports/{jobId}:
 *   get:
 *     summary: Get import job details and processing status
 *     tags: [Imports]
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB import job ID
 *     responses:
 *       200:
 *         description: Import job details retrieved successfully
 *       404:
 *         description: Import job not found
 *       400:
 *         description: Invalid request
 */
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

/**
 * @swagger
 * /api/imports/{jobId}/errors:
 *   get:
 *     summary: Get paginated errors for an import job
 *     tags: [Imports]
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB import job ID
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Number of errors per page
 *     responses:
 *       200:
 *         description: Import errors retrieved successfully
 *       404:
 *         description: Import job not found
 *       400:
 *         description: Invalid request or pagination parameters
 */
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
