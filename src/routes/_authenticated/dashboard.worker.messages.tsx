import { createFileRoute } from "@tanstack/react-router";
import { ConversationsPanel } from "@/components/conversations-panel";

export const Route = createFileRoute("/_authenticated/dashboard/worker/messages")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Service provider Messages \u2014 BlueLink" }, { name: "description", content: "BlueLink service provider messages." }, { property: "og:title", content: "Service provider Messages \u2014 BlueLink" }, { property: "og:description", content: "BlueLink service provider messages." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <ConversationsPanel role="worker" />,
});
