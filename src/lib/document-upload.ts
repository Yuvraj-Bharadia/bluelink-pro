export const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
export const DOCUMENT_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
export const DOCUMENT_ACCEPT = DOCUMENT_TYPES.join(",");

/** Returns a message when a verification document cannot be accepted, or null when it can. */
export function documentUploadError(file: { size: number; type: string }): string | null {
  if (!DOCUMENT_TYPES.includes(file.type)) return "Please choose a photo (JPG, PNG, WebP or HEIC) or a PDF.";
  if (file.size === 0) return "This file is empty.";
  if (file.size > DOCUMENT_MAX_BYTES) return "This file is too large. The limit is 10 MB.";
  return null;
}
