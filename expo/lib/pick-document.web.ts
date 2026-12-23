import { toBase64 } from "./base64";

export type PickedDocument = { fileName: string; mimeType: string; data: string; bytes: number };

export const canPickDocuments = true;

/** Lets the person choose a photo or PDF. Returns null when they back out. */
export function pickDocument(): Promise<PickedDocument | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*,application/pdf";
    input.oncancel = () => resolve(null);
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file
        .arrayBuffer()
        .then((buffer) => {
          const bytes = new Uint8Array(buffer);
          resolve({ fileName: file.name, mimeType: file.type || "application/octet-stream", data: toBase64(bytes), bytes: bytes.length });
        })
        .catch(reject);
    };
    input.click();
  });
}
