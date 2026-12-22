import { useEffect, useState } from "react";
import { lazy, Suspense } from "react";
import { isDemo, isDemoHost } from "./enabled";

const Panel = lazy(() => import("./demo-panel-body"));

/** The "Demo" button on test addresses. Renders nothing, and loads nothing, on the live site. */
export function DemoPanel() {
  const [state, setState] = useState<"hidden" | "demo" | "real">("hidden");
  useEffect(() => {
    if (isDemoHost(window.location.hostname)) setState(isDemo() ? "demo" : "real");
  }, []);
  if (state === "hidden") return null;
  return (
    <Suspense fallback={null}>
      <Panel on={state === "demo"} />
    </Suspense>
  );
}
