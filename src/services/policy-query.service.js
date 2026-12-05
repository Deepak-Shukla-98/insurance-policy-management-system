import Policy from "../models/Policy.js";
import User from "../models/User.js";

const searchPoliciesByEmail = async (email) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  }).lean();

  if (!user) {
    return {
      user: null,
      policies: [],
    };
  }

  const policies = await Policy.find({
    userId: user._id,
  })
    .populate("agentId")
    .populate("accountId")
    .populate("lobId")
    .populate("carrierId")
    .sort({ createdAt: -1 })
    .lean();

  return {
    user,
    policies,
  };
};

export default searchPoliciesByEmail;
