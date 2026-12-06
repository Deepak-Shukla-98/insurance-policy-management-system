import express from "express";
import getUserPolicyAggregation from "../services/user-policy-aggregation.service.js";

const router = express.Router();

/**
 * @swagger
 * /api/users/policies:
 *   get:
 *     summary: Get users with their aggregated policy information
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: email
 *         required: false
 *         schema:
 *           type: string
 *           format: email
 *         description: Optional email to filter a specific user
 *     responses:
 *       200:
 *         description: User policy aggregation retrieved successfully
 *       400:
 *         description: Email must be a non-empty string
 *       500:
 *         description: Failed to retrieve user policy aggregation
 */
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
