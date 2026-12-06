import { jest } from "@jest/globals";

const mockScheduleMessage = jest.fn();

jest.unstable_mockModule("../services/message-scheduler.service.js", () => ({
  default: mockScheduleMessage,
}));

const request = (await import("supertest")).default;
const app = (await import("../app.js")).default;

describe("Scheduled Message API", () => {
  beforeEach(() => {
    mockScheduleMessage.mockReset();
  });

  test("should schedule a message successfully", async () => {
    mockScheduleMessage.mockResolvedValue({
      jobId: "test-job-123",
      message: "Policy renewal reminder",
      scheduledAt: "2026-12-10T04:30:00.000Z",
      timezone: "Asia/Kolkata",
      status: "scheduled",
    });

    const response = await request(app).post("/api/messages/schedule").send({
      message: " Policy renewal reminder ",
      day: "2026-12-10",
      time: "10:00",
      timezone: "Asia/Kolkata",
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.jobId).toBe("test-job-123");

    expect(mockScheduleMessage).toHaveBeenCalledWith({
      message: "Policy renewal reminder",
      day: "2026-12-10",
      time: "10:00",
      timezone: "Asia/Kolkata",
    });
  });

  test("should return 400 when required fields are missing", async () => {
    const response = await request(app).post("/api/messages/schedule").send({
      message: "",
      day: "2026-12-10",
      time: "10:00",
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(mockScheduleMessage).not.toHaveBeenCalled();
  });

  test("should return 400 when scheduling fails", async () => {
    mockScheduleMessage.mockRejectedValue(
      new Error("Scheduled time must be in the future"),
    );

    const response = await request(app).post("/api/messages/schedule").send({
      message: "Policy renewal reminder",
      day: "2026-12-10",
      time: "10:00",
      timezone: "Asia/Kolkata",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: "Scheduled time must be in the future",
    });
  });
});
