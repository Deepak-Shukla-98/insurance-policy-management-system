import "dotenv/config";
import mongoose from "mongoose";

import app from "./app.js";
import connectDatabase from "./config/database.js";
import startCpuMonitor from "./services/cpu-monitor.service.js";
import { initializeAgenda } from "./config/agenda.js";
import { registerScheduledMessageJob } from "./services/scheduled-message.service.js";

const PORT = Number(process.env.PORT) || 3000;

let server;
let agenda;
let isShuttingDown = false;

const startServer = async () => {
  try {
    await connectDatabase();

    agenda = await initializeAgenda();

    registerScheduledMessageJob();

    server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);

      startCpuMonitor();
    });
  } catch (error) {
    console.error("Failed to start application:", error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`${signal} received. Shutting down gracefully...`);

  try {
    // 1. Stop accepting new HTTP requests.
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });

      console.log("HTTP server closed");
    }

    // 2. Stop Agenda and its job processing.
    if (agenda) {
      await agenda.stop();
      console.log("Agenda stopped");
    }

    // 3. Disconnect MongoDB.
    console.log("Disconnecting MongoDB...");

    await mongoose.disconnect();

    console.log("MongoDB disconnected");
    process.exit(0);
  } catch (error) {
    console.error("Error during shutdown:", error.message);
    process.exit(1);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
