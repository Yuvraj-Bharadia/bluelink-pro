import { requireOptionalNativeModule } from "expo";

import { toBase64 } from "./base64";

export type PickedDocument = { fileName: string; mimeType: string; data: string; bytes: number };

// The picker is part of the installed app; an older install without it says so instead of crashing.
export const canPickDocuments = Boolean(requireOptionalNativeModule("ExpoDocumentPicker"));

/** Lets the person choose a photo or PDF from their phone. Returns null when they back out. */
export async function pickDocument(): Promise<PickedDocument | null> {
  if (!canPickDocuments) throw new Error("unavailable");
  const picker = require("expo-document-picker") as typeof import("expo-document-picker");
  const result = await picker.getDocumentAsync({ type: ["image/*", "application/pdf"], copyToCacheDirectory: true, multiple: false });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  const { File } = require("expo-file-system") as typeof import("expo-file-system");
  const bytes = new Uint8Array(await new File(asset.uri).arrayBuffer());
  return { fileName: asset.name, mimeType: asset.mimeType ?? "application/octet-stream", data: toBase64(bytes), bytes: bytes.length };
}
