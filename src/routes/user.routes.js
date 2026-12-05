import express from "express";
import getUserPolicyAggregation from "../services/user-policy-aggregation.service.js";

const router = express.Router();

router.get("/policies", async (req, res) => {
  try {
    const { email } = req.query;

    if (email !== undefined && (typeof email !== "string" || !email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Email must be a non-empty string",
      });
    }

    const result = await getUserPolicyAggregation(email);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("User policy aggregation failed:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve user policy aggregation",
    });
  }
});

export default router;
