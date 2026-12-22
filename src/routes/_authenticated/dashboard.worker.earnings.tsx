import { createFileRoute, redirect } from "@tanstack/react-router";

// Keep existing bookmarks useful without exposing a retired feature.
export const Route = createFileRoute("/_authenticated/dashboard/worker/earnings")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/dashboard/worker/jobs", statusCode: 301, replace: true });
  },
});
