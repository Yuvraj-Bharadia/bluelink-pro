// Job progress for service providers: one step at a time, in this order.
const STEPS = ["accepted", "worker_on_the_way", "arrived", "in_progress", "completed"] as const;
export type JobStatus = (typeof STEPS)[number];

const ACTION: Record<string, string> = {
  accepted: "On the way",
  worker_on_the_way: "Arrived",
  arrived: "Start work",
  in_progress: "Mark as done",
};

const LABEL: Record<string, string> = {
  accepted: "Confirmed",
  worker_on_the_way: "On the way",
  arrived: "Arrived",
  in_progress: "In progress",
  completed: "Done",
};

export function nextJobStatus(status: string): JobStatus | null {
  const at = STEPS.indexOf(status as JobStatus);
  return at < 0 || at === STEPS.length - 1 ? null : (STEPS[at + 1] ?? null);
}

export const nextJobAction = (status: string): string | null => ACTION[status] ?? null;
export const jobStatusLabel = (status: string): string => LABEL[status] ?? "Other";

/** "09:00" from the database's "09:00:00". */
export const shortTime = (value: string): string => value.slice(0, 5);

/** Working hours must end after they start, on the same day. */
export function validHours(start: string, end: string): boolean {
  const ok = /^([01]\d|2[0-3]):[0-5]\d$/;
  return ok.test(start) && ok.test(end) && end > start;
}

/** A client can be rated once, after the job is done, and only when they booked with an account. */
export function canRateClient(status: string, clientId: string | null, alreadyRated: boolean): boolean {
  return status === "completed" && clientId !== null && !alreadyRated;
}
