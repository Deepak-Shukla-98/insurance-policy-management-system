import express from "express";
import scheduleMessage from "../services/message-scheduler.service.js";

const router = express.Router();

/**
 * @swagger
 * /api/messages/schedule:
 *   post:
 *     summary: Schedule a message for future delivery
 *     tags: [Messages]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - message
 *               - day
 *               - time
 *             properties:
 *               message:
 *                 type: string
 *                 example: Your insurance policy renewal is due
 *               day:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-07"
 *               time:
 *                 type: string
 *                 example: "10:30"
 *               timezone:
 *                 type: string
 *                 example: Asia/Kolkata
 *                 default: Asia/Kolkata
 *     responses:
 *       201:
 *         description: Message successfully scheduled
 *       400:
 *         description: Invalid input, timezone, or scheduled date/time
 */
router.post("/schedule", async (req, res) => {
  try {
    const { message, day, time, timezone } = req.body;

    if (
      typeof message !== "string" ||
      !message.trim() ||
      typeof day !== "string" ||
      typeof time !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Message, day and time are required",
      });
    }

    const result = await scheduleMessage({
      message: message.trim(),
      day,
      time,
      timezone,
    });

    return res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

export default router;
