import express from "express";
import searchPoliciesByEmail from "../services/policy-query.service.js";

const router = express.Router();

router.get("/search", async (req, res) => {
  try {
    const { username } = req.query;

    if (typeof username !== "string" || !username.trim()) {
      return res.status(400).json({
        success: false,
        message: "Username (email) is required",
      });
    }

    const result = await searchPoliciesByEmail(username);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Policy search failed:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to search policies",
    });
  }
});

export default router;
