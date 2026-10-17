import { createFileRoute } from "@tanstack/react-router";
import { ConversationsPanel } from "@/components/conversations-panel";

export const Route = createFileRoute("/_authenticated/dashboard/worker/messages")({
  staticData: { sitemap: false },
  component: () => <ConversationsPanel role="worker" />,
});
