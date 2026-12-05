import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const UPLOAD_DIRECTORY = path.resolve("uploads");

const saveFile = async (file) => {
  await fs.mkdir(UPLOAD_DIRECTORY, { recursive: true });

  const extension = path.extname(file.originalname).toLowerCase();
  const storedFileName = `${randomUUID()}${extension}`;
  const filePath = path.join(UPLOAD_DIRECTORY, storedFileName);

  await fs.writeFile(filePath, file.buffer);

  return {
    originalName: file.originalname,
    storedFileName,
    filePath,
    size: file.size,
  };
};

const deleteFile = async (filePath) => {
  await fs.unlink(filePath);
};

export default {
  saveFile,
  deleteFile,
};
