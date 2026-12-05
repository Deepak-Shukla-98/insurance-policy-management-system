import express from "express";
import scheduleMessage from "../services/message-scheduler.service.js";

const router = express.Router();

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
