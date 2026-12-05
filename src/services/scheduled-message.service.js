import { getAgenda } from "../config/agenda.js";
import Message from "../models/Message.js";

const MESSAGE_JOB = "save-scheduled-message";

const registerScheduledMessageJob = () => {
  const agenda = getAgenda();

  agenda.define(MESSAGE_JOB, async (job) => {
    const { message, scheduledAt } = job.attrs.data;

    await Message.create({
      message,
      scheduledAt,
      deliveredAt: new Date(),
    });

    console.log("Scheduled message saved successfully");
  });

  console.log("Scheduled message job registered");
};

export { MESSAGE_JOB, registerScheduledMessageJob };
