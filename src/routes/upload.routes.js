import express from "express";
import upload from "../middleware/upload.middleware.js";
import uploadImportFile from "../services/import/upload.service.js";

const router = express.Router();

router.post("/", (req, res) => {
  upload.single("file")(req, res, async (uploadError) => {
    if (uploadError) {
      return res.status(400).json({
        success: false,
        message: uploadError.message,
      });
    }

    try {
      const result = await uploadImportFile(req.file);

      return res.status(202).json({
        success: true,
        data: result,
      });
    } catch (error) {
      const statusCode =
        error.message === "Please upload a file" ||
        error.message === "Only CSV and XLSX files are supported"
          ? 400
          : 500;

      return res.status(statusCode).json({
        success: false,
        message: error.message,
      });
    }
  });
});

export default router;
