import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    firstNameNormalized: {
      type: String,
      required: true,
      trim: true,
    },

    dob: {
      type: String,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },

    phone: {
      type: String,
      trim: true,
    },

    phoneNormalized: {
      type: String,
      trim: true,
    },

    address: {
      type: String,
      trim: true,
    },

    city: {
      type: String,
      trim: true,
    },

    state: {
      type: String,
      trim: true,
    },

    zipCode: {
      type: String,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    gender: {
      type: String,
      trim: true,
    },

    userType: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: "users",
  },
);

userSchema.index({ email: 1 }, { unique: true });

const User = mongoose.model("User", userSchema);

export default User;
