import { expect, test } from "bun:test";

import { clock, clockLabel, dayKey } from "./hours";

test("times and days are written the way BlueLink stores them", () => {
  expect(clock(new Date(2026, 0, 5, 9, 5))).toBe("09:05");
  expect(dayKey(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  expect(clockLabel("00:30")).toBe("12:30 AM");
  expect(clockLabel("13:00")).toBe("1:00 PM");
  expect(clockLabel("12:00")).toBe("12:00 PM");
});
