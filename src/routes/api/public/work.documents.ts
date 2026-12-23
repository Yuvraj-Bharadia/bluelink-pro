import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { requireProvider } from "@/lib/api-provider-work.server";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { iso, ProviderDocument } from "@/lib/api-schemas/social";
import { DOCUMENT_TYPES } from "@/lib/document-upload";

const KINDS = { id: "ID", police_clearance: "Police clearance", certificate: "Certificate", license: "Licence", resume: "CV" } as const;
const STATUS: Record<string, string> = { pending: "Being checked", approved: "Approved", rejected: "Not accepted" };
// A phone photo or scan; larger files go through the website.
const MAX_BYTES = 4 * 1024 * 1024;
const kindNames = ["id", "police_clearance", "certificate", "license", "resume"] as const;

type Row = { id: string; type: string; status: string; notes: string | null; created_at: string };
const toDocument = (d: Row) => ({
  id: d.id,
  type: d.type,
  typeLabel: KINDS[d.type as keyof typeof KINDS] ?? "Document",
  status: d.status,
  statusLabel: STATUS[d.status] ?? "Being checked",
  notes: d.notes,
  createdAt: iso(d.created_at),
});

// Verification documents the signed-in service provider has sent in. BlueLink's team decides their status.
export const Route = createFileRoute("/api/public/work/documents")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listProviderDocuments",
        output: z.object({ verification: z.string(), documents: z.array(ProviderDocument) }),
        handler: async ({ supabase, userId }) => {
          await requireProvider(supabase, userId);
          const [docs, worker] = await Promise.all([
            supabase
              .from("worker_documents")
              .select("id, type, status, notes, created_at")
              .eq("worker_id", userId)
              .order("created_at", { ascending: false })
              .limit(100),
            supabase.from("workers").select("verification_status").eq("user_id", userId).maybeSingle(),
          ]);
          if (docs.error) throw docs.error;
          return { verification: worker.data?.verification_status ?? "unverified", documents: docs.data.map(toDocument) };
        },
      }),
      apiPost({
        name: "uploadProviderDocument",
        input: z.object({
          type: z.enum(kindNames),
          fileName: z.string().trim().min(1).max(120),
          mimeType: z.string().trim().max(60),
          // The file as base64, at most 4 MB before encoding.
          data: z.string().min(16).max(5_700_000),
        }),
        output: ProviderDocument,
        handler: async ({ input, supabase, userId }) => {
          await requireProvider(supabase, userId);
          if (!DOCUMENT_TYPES.includes(input.mimeType)) throw apiError(400, "Send a photo (JPG, PNG, WebP, HEIC) or a PDF");
          let bytes: Uint8Array;
          try {
            bytes = Uint8Array.from(atob(input.data), (ch) => ch.charCodeAt(0));
          } catch {
            throw apiError(400, "That file could not be read");
          }
          if (!bytes.length || bytes.length > MAX_BYTES) throw apiError(400, "The file must be under 4 MB");
          const path = `${userId}/${input.type}-${Date.now()}-${input.fileName.replace(/[^\w.\-]/g, "_")}`;
          const uploaded = await supabase.storage.from("worker-documents").upload(path, bytes, { contentType: input.mimeType });
          if (uploaded.error) throw apiError(400, "The file could not be saved. Try a smaller photo or a PDF");
          const { data, error } = await supabase
            .from("worker_documents")
            .insert({ worker_id: userId, type: input.type, file_url: path })
            .select("id, type, status, notes, created_at")
            .single();
          if (error) throw error;
          return toDocument(data);
        },
      }),
    ),
  },
});
