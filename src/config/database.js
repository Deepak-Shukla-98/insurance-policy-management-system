
import mongoose from "mongoose";

const connectDatabase = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is not configured");
  }

  await mongoose.connect(mongoUri, {
    autoIndex: process.env.NODE_ENV !== "production",
    // Connection Pool Settings
    maxPoolSize: 10, // Maximum number of concurrent socket connections (default is 100)
    minPoolSize: 2,  // Minimum number of connections to keep open in the pool (default is 0)
    maxIdleTimeMS: 30000, // Close idle connections after 30 seconds
    serverSelectionTimeoutMS: 5000, // Fail fast if no server is available within 5 seconds
  });

  console.log("MongoDB connected successfully");
};

export default connectDatabase;
