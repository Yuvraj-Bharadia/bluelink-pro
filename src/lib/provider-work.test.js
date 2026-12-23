import { describe, expect, test } from "bun:test";
import { canRateClient, jobStatusLabel, nextJobAction, nextJobStatus, validHours } from "./provider-work.ts";

describe("job progress", () => {
  test("moves one step at a time and stops when done", () => {
    expect(nextJobStatus("accepted")).toBe("worker_on_the_way");
    expect(nextJobStatus("worker_on_the_way")).toBe("arrived");
    expect(nextJobStatus("arrived")).toBe("in_progress");
    expect(nextJobStatus("in_progress")).toBe("completed");
    expect(nextJobStatus("completed")).toBeNull();
    expect(nextJobStatus("cancelled")).toBeNull();
  });
  test("names the next button and unknown states", () => {
    expect(nextJobAction("in_progress")).toBe("Mark as done");
    expect(nextJobAction("completed")).toBeNull();
    expect(jobStatusLabel("something_new")).toBe("Other");
  });
});

describe("working hours", () => {
  test("must end after they start", () => {
    expect(validHours("09:00", "17:00")).toBe(true);
    expect(validHours("17:00", "09:00")).toBe(false);
    expect(validHours("09:00", "09:00")).toBe(false);
    expect(validHours("9:00", "17:00")).toBe(false);
    expect(validHours("25:00", "26:00")).toBe(false);
  });
});

describe("rating a client", () => {
  test("only after a finished job, once, for clients with an account", () => {
    expect(canRateClient("completed", "client-1", false)).toBe(true);
    expect(canRateClient("in_progress", "client-1", false)).toBe(false);
    expect(canRateClient("completed", null, false)).toBe(false);
    expect(canRateClient("completed", "client-1", true)).toBe(false);
  });
});
