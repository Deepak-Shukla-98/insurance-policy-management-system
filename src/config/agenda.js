import { Agenda } from "agenda";
import { MongoBackend } from "@agendajs/mongo-backend";
import mongoose from "mongoose";

let agenda;

const initializeAgenda = async () => {
  if (!mongoose.connection.db) {
    throw new Error("MongoDB connection is not established");
  }

  agenda = new Agenda({
    backend: new MongoBackend({
      mongo: mongoose.connection.db,
      collection: "agendaJobs",
    }),
    processEvery: "5 seconds",
    maxConcurrency: 5,
    defaultConcurrency: 1,
  });

  agenda.on("error", (error) => {
    console.error("Agenda error:", error);
  });

  await agenda.start();

  console.log("Agenda scheduler started successfully");

  return agenda;
};

const getAgenda = () => {
  if (!agenda) {
    throw new Error("Agenda has not been initialized");
  }

  return agenda;
};

export { initializeAgenda, getAgenda };
