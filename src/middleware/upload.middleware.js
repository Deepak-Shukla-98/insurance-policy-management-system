import multer from "multer";
import path from "node:path";

const allowedExtensions = [".csv", ".xlsx"];

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      return callback(new Error("Only CSV and XLSX files are allowed"));
    }

    callback(null, true);
  },
});

export default upload;
