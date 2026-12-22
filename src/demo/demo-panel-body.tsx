import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { FlaskConical, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEMO_SWITCH_KEY } from "./enabled";
import { DEMO_ADMIN, DEMO_PASSWORD, DEMO_PEOPLE, faceUrl } from "./seed";
import { DemoBackend } from "./backend";
import categories from "./categories.json";

const NAMES = new Map(categories.map((c) => [c.slug, c.name]));
const WORKERS = DEMO_PEOPLE.workers.map((w) => ({
  id: w.id,
  name: w.name,
  email: w.email,
  face: faceUrl(w.face),
  line: [w.company, NAMES.get(w.cats[0] ?? ""), `AED ${w.hourly}/hr`].filter(Boolean).join(" · "),
}));
const CLIENTS = DEMO_PEOPLE.clients.map((c) => ({
  id: c.id,
  name: c.name,
  email: c.email,
  face: faceUrl(c.face),
  line: c.email,
}));

export default function DemoPanelBody({ on }: { on: boolean }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"workers" | "clients">("workers");
  const [find, setFind] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const navigate = useNavigate();
  const qc = useQueryClient();

  // A real sign-in left over from before the demo was switched on doesn't exist here, so close it on this device.
  useEffect(() => {
    if (!on) return;
    void supabase.auth.getSession().then(({ data }) => {
      const token = data.session?.access_token.split(".")[1];
      if (!token) return;
      try {
        if (
          !(JSON.parse(atob(token.replace(/-/g, "+").replace(/_/g, "/"))) as { demo?: boolean })
            .demo
        )
          void supabase.auth.signOut({ scope: "local" });
      } catch {
        void supabase.auth.signOut({ scope: "local" });
      }
    });
  }, [on]);

  const list = useMemo(() => {
    const q = find.trim().toLowerCase();
    return (tab === "workers" ? WORKERS : CLIENTS).filter(
      (p) => !q || `${p.name} ${p.line}`.toLowerCase().includes(q),
    );
  }, [tab, find]);

  const openAccount = async (email: string) => {
    setBusy(email);
    const { error } = await supabase.auth.signInWithPassword({ email, password: DEMO_PASSWORD });
    setBusy(null);
    if (error) {
      toast.error("That account's password was changed. Choose Start fresh to reset it.");
      return;
    }
    await qc.cancelQueries();
    qc.clear();
    setOpen(false);
    await navigate({ to: "/dashboard" });
  };

  const switchTo = async (value: "on" | "off") => {
    await supabase.auth.signOut({ scope: "local" });
    localStorage.setItem(DEMO_SWITCH_KEY, value);
    window.location.assign("/");
  };
  const startFresh = async () => {
    await supabase.auth.signOut({ scope: "local" });
    DemoBackend.clear(localStorage);
    window.location.assign("/");
  };

  if (!on) {
    return (
      <button
        type="button"
        onClick={() => void switchTo("on")}
        className="fixed bottom-[8.6rem] right-3 md:bottom-4 md:right-4 z-50 min-h-11 rounded-2xl bg-ink px-4 text-sm font-semibold text-ink-foreground shadow-lifted md:bottom-4"
      >
        Real data. Switch to demo
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-[8.6rem] right-3 md:bottom-4 md:right-4 z-50 inline-flex min-h-11 items-center gap-2 rounded-2xl bg-ink px-3.5 text-sm font-semibold text-ink-foreground shadow-lifted md:bottom-4"
      >
        <FlaskConical className="size-4" aria-hidden /> <span className="max-md:sr-only">Demo</span>
      </button>
      <ResponsiveSheet
        open={open}
        onOpenChange={setOpen}
        title="Demo accounts"
        description={`Invented people for testing. Nothing here reaches the live site. Password for every account: ${DEMO_PASSWORD}`}
        footer={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => void openAccount(DEMO_ADMIN.email)}>
              Open admin
            </Button>
            <Button variant="outline" size="sm" onClick={() => void startFresh()}>
              Start fresh
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void switchTo("off")}>
              Use real data
            </Button>
          </div>
        }
      >
        <div className="flex rounded-2xl bg-surface p-1" role="group" aria-label="Account type">
          {(
            [
              ["workers", `Providers (${WORKERS.length})`],
              ["clients", `Clients (${CLIENTS.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={
                "min-h-11 flex-1 rounded-xl text-[15px] font-semibold " +
                (tab === key ? "bg-ink text-ink-foreground" : "")
              }
            >
              {label}
            </button>
          ))}
        </div>
        <Input
          aria-label="Find a demo account"
          value={find}
          onChange={(e) => setFind(e.target.value)}
          placeholder={tab === "workers" ? "Name, company or service" : "Name"}
          className="mt-3"
        />
        <ul className="mt-2 divide-y">
          {list.map((p) => (
            <li
              key={p.id}
              className="flex items-center gap-3 py-2.5 [contain-intrinsic-size:auto_68px] [content-visibility:auto]"
            >
              <img
                src={p.face}
                alt=""
                loading="lazy"
                width={48}
                height={48}
                className="size-12 rounded-2xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{p.name}</div>
                <div className="truncate text-sm text-muted-foreground">{p.line}</div>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={busy !== null}
                onClick={() => void openAccount(p.email)}
                aria-label={`Open ${p.name}'s account`}
              >
                {busy === p.email ? <Loader2 className="size-4 animate-spin" /> : "Open"}
              </Button>
            </li>
          ))}
          {list.length === 0 && (
            <li className="py-6 text-center text-muted-foreground">
              No demo account matches that.
            </li>
          )}
        </ul>
      </ResponsiveSheet>
    </>
  );
}
