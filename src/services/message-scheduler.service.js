import { getAgenda } from "../config/agenda.js";
import { MESSAGE_JOB } from "./scheduled-message.service.js";
import { parse, isValid } from "date-fns";
import { fromZonedTime } from "date-fns-tz";

const DEFAULT_TIMEZONE = "Asia/Kolkata";

const scheduleMessage = async ({ message, day, time, timezone }) => {
  const selectedTimezone = timezone || DEFAULT_TIMEZONE;

  // Validate timezone.
  try {
    Intl.DateTimeFormat("en-US", {
      timeZone: selectedTimezone,
    });
  } catch {
    throw new Error("Invalid timezone");
  }

  // Validate date and time formats.
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  ) {
    throw new Error("Invalid date or time format");
  }

  // Validate actual calendar date.
  const parsedDate = parse(`${day} ${time}`, "yyyy-MM-dd HH:mm", new Date());

  if (!isValid(parsedDate)) {
    throw new Error("Invalid scheduled date or time");
  }

  // Convert the requested timezone into a UTC instant.
  const scheduledDateTime = fromZonedTime(
    `${day}T${time}:00`,
    selectedTimezone,
  );

  if (!isValid(scheduledDateTime)) {
    throw new Error("Invalid scheduled date or time");
  }

  if (scheduledDateTime <= new Date()) {
    throw new Error("Scheduled time must be in the future");
  }

  const agenda = getAgenda();

  const job = agenda.create(MESSAGE_JOB, {
    message,
    scheduledAt: scheduledDateTime,
    timezone: selectedTimezone,
  });

  job.schedule(scheduledDateTime);

  await job.save();

  return {
    jobId: job.attrs._id,
    message,
    scheduledAt: scheduledDateTime,
    timezone: selectedTimezone,
    status: "scheduled",
  };
};

export default scheduleMessage;
