import { ApiError } from "./lovable-api";

/** BlueLink's own plain-language refusal when the server sent one, otherwise the screen's fallback. */
export function problemText(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 401) {
    const body = error.body as { error?: unknown } | null;
    const text = body && typeof body.error === "string" ? body.error : "";
    if (text && text !== "Invalid input" && text !== "Input is not valid JSON") return text;
  }
  return fallback;
}
