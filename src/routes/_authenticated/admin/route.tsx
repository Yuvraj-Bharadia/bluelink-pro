import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

import { ArrowLeft, LayoutDashboard, Briefcase, Gift, HardHat, Loader2, ShieldAlert, ShieldCheck, Tags, Ticket, UserRound } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Verifications", icon: ShieldCheck, exact: true },
  { to: "/admin/workers", label: "Service providers", icon: HardHat, exact: false },
  { to: "/admin/customers", label: "Customers", icon: UserRound, exact: false },
  { to: "/admin/jobs", label: "Jobs", icon: Briefcase, exact: false },
  { to: "/admin/referrals", label: "Referrals", icon: Gift, exact: false },
  { to: "/admin/disputes", label: "Disputes", icon: ShieldAlert, exact: false },
  { to: "/admin/categories", label: "Categories", icon: Tags, exact: false },
  { to: "/admin/coupons", label: "Coupons", icon: Ticket, exact: false },
] as const;



function AdminLayout() {
  const { user, loading } = useAuth();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!user) return;
    supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data }) => setAllowed(!!data));
  }, [user]);


  if (loading || allowed === null) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>;
  }

  if (!allowed) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold">Admins only</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your account doesn’t have access to the admin console.</p>
        <div className="mt-6 flex justify-center gap-4 text-sm font-medium text-primary"><Link to="/">Back to home</Link><Link to="/dashboard">My dashboard</Link></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <div className="bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="me-2 font-display text-xl font-semibold tracking-tight">BlueLink <span className="text-muted-foreground">admin</span></Link>
          <Link to="/" className="flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-[15px] font-medium text-muted-foreground hover:bg-muted"><ArrowLeft className="size-4" /> Website</Link>
          <Link to="/dashboard" className="me-2 flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-[15px] font-medium text-muted-foreground hover:bg-muted"><LayoutDashboard className="size-4" /> My dashboard</Link>
          <span className="hidden h-5 w-px bg-border sm:block" aria-hidden />
          {NAV.map((n) => {
            const active = n.exact ? pathname === n.to || pathname === `${n.to}/` : pathname.startsWith(n.to);
            const Icon = n.icon;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={"flex items-center gap-2 rounded-2xl px-4 py-2.5 text-[15px] font-medium transition-colors " + (active ? "bg-ink text-ink-foreground" : "text-muted-foreground hover:bg-muted")}
              >
                <Icon className="size-4" /> {n.label}
              </Link>
            );
          })}
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8"><Outlet /></div>
    </div>
  );
}
