
import { Router } from "express";
import mongoose from "mongoose";

const router = Router();

router.get("/", (req, res) => {
  const databaseState = mongoose.connection.readyState;

  const databaseConnected = databaseState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected
      ? "Server is healthy"
      : "Database connection unavailable",
    data: {
      server: "running",
      database: databaseConnected ? "connected" : "disconnected",
    },
  });
});

export default router;
