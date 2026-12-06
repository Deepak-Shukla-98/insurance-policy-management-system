import { Router } from "express";
import mongoose from "mongoose";

const router = Router();

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Check server and database health
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Server and database are healthy
 *       503:
 *         description: Database connection unavailable
 */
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
