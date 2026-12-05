import User from "../models/User.js";

const getUserPolicyAggregation = async (email) => {
  const pipeline = [];

  if (email) {
    pipeline.push({
      $match: {
        email: email.trim().toLowerCase(),
      },
    });
  }

  pipeline.push(
    {
      $lookup: {
        from: "policies",
        localField: "_id",
        foreignField: "userId",
        as: "policies",
      },
    },
    {
      $unwind: {
        path: "$policies",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $lookup: {
        from: "carriers",
        localField: "policies.carrierId",
        foreignField: "_id",
        as: "carrier",
      },
    },
    {
      $lookup: {
        from: "lines_of_business",
        localField: "policies.lobId",
        foreignField: "_id",
        as: "lob",
      },
    },
    {
      $addFields: {
        "policies.carrierName": {
          $arrayElemAt: ["$carrier.companyName", 0],
        },
        "policies.lobName": {
          $arrayElemAt: ["$lob.categoryName", 0],
        },
      },
    },
    {
      $group: {
        _id: "$_id",
        user: {
          $first: {
            _id: "$_id",
            firstName: "$firstName",
            email: "$email",
            phone: "$phone",
            userType: "$userType",
          },
        },
        policies: {
          $push: "$policies",
        },
      },
    },
    {
      $project: {
        _id: 0,
        user: 1,
        totalPolicies: {
          $size: {
            $filter: {
              input: "$policies",
              as: "policy",
              cond: {
                $ne: ["$$policy", null],
              },
            },
          },
        },
        policies: {
          $filter: {
            input: "$policies",
            as: "policy",
            cond: {
              $ne: ["$$policy", null],
            },
          },
        },
      },
    },
    {
      $sort: {
        "user.email": 1,
      },
    },
  );

  return User.aggregate(pipeline);
};

export default getUserPolicyAggregation;
