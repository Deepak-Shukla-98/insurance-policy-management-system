import multer from "multer";
import path from "node:path";

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const allowedMimeTypes = {
      ".csv": ["text/csv", "application/vnd.ms-excel"],
      ".xlsx": [
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ],
    };

    const isValidExtension = Object.hasOwn(allowedMimeTypes, extension);

    const isValidMimeType =
      isValidExtension && allowedMimeTypes[extension].includes(file.mimetype);

    if (!isValidMimeType) {
      return callback(new Error("Only CSV and XLSX files are supported"));
    }

    callback(null, true);
  },
});

export default upload;
