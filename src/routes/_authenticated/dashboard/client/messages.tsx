import { createFileRoute } from "@tanstack/react-router";
import { ConversationsPanel } from "@/components/conversations-panel";

export const Route = createFileRoute("/_authenticated/dashboard/client/messages")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Client Messages \u2014 BlueLink" }, { name: "description", content: "BlueLink client messages." }, { property: "og:title", content: "Client Messages \u2014 BlueLink" }, { property: "og:description", content: "BlueLink client messages." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <ConversationsPanel role="client" />,
});
