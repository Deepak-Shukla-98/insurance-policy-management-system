import express from "express";
import upload from "../middleware/upload.middleware.js";
import uploadImportFile from "../services/import/upload.service.js";
import validateImportFile from "../services/import/file-validation.service.js";

const router = express.Router();

/**
 * @swagger
 * /api/imports:
 *   post:
 *     summary: Upload a CSV or XLSX file for background import
 *     tags: [Imports]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: CSV or XLSX file to import
 *     responses:
 *       202:
 *         description: File accepted and import job started
 *       400:
 *         description: Missing file, unsupported format, or upload error
 *       500:
 *         description: Internal server error
 */
router.post("/", (req, res) => {
  upload.single("file")(req, res, async (uploadError) => {
    if (uploadError) {
      return res.status(400).json({
        success: false,
        message: uploadError.message,
      });
    }

    // First: validate the uploaded file
    try {
      validateImportFile(req.file);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    // Second: save the file and create the import job
    try {
      const result = await uploadImportFile(req.file);

      return res.status(202).json({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error("File upload failed:", error);

      return res.status(500).json({
        success: false,
        message: "File upload failed",
      });
    }
  });
});

export default router;
