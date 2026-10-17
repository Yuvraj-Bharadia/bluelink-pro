import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Account dashboard \u2014 BlueLink" }, { name: "description", content: "BlueLink account dashboard." }, { property: "og:title", content: "Account dashboard \u2014 BlueLink" }, { property: "og:description", content: "BlueLink account dashboard." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <div className="flex items-center justify-center py-24 text-muted-foreground">
      <Loader2 className="size-5 animate-spin" />
    </div>
  ),
});
