import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchUserRole, useAuth, selectAccountType } from "@/lib/auth";
import { dashboardForRole } from '@/lib/account-role';
import { toast } from 'sonner';
import { Button } from "@/components/ui/button";
import { ArrowLeft, Home, Calendar, MessageSquare, Heart, Wallet, User, Star, BarChart3, Briefcase, Loader2, LogOut, Clock, CalendarDays, ShieldCheck, Gift, Search, HardHat, UserRound } from "lucide-react";
import { NotificationsBell } from "@/components/notifications-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { TutorialButton } from "@/components/tutorial";
import logoMark from "@/assets/bluelink-logo.png";

export const Route = createFileRoute("/_authenticated/dashboard")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Account dashboard \u2014 BlueLink" }, { name: "description", content: "BlueLink account dashboard." }, { property: "og:title", content: "Account dashboard \u2014 BlueLink" }, { property: "og:description", content: "BlueLink account dashboard." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DashboardLayout,
});

const CLIENT_NAV = [
  { to: "/dashboard/client/overview", label: "Overview", icon: Home },
  { to: "/search", label: "Find professionals", icon: Search },
  { to: "/dashboard/client/bookings", label: "Bookings", icon: Calendar },
  { to: "/dashboard/client/messages", label: "Messages", icon: MessageSquare },
  { to: "/dashboard/client/favorites", label: "Favorites", icon: Heart },
  { to: "/dashboard/client/payments", label: "Payments", icon: Wallet },
  { to: "/dashboard/client/referrals", label: "Refer & win", icon: Gift },
  { to: "/dashboard/client/settings", label: "Settings", icon: User },
] as const;

const WORKER_NAV = [
  { to: "/dashboard/worker/overview", label: "Overview", icon: Home },
  { to: "/dashboard/worker/requests", label: "Requests", icon: Briefcase },
  { to: "/dashboard/worker/jobs", label: "Jobs", icon: Calendar },
  { to: "/dashboard/worker/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/dashboard/worker/availability", label: "Availability", icon: Clock },
  { to: "/dashboard/worker/messages", label: "Messages", icon: MessageSquare },
  { to: "/dashboard/worker/earnings", label: "Earnings", icon: Wallet },
  { to: "/dashboard/worker/reviews", label: "Reviews", icon: Star },
  { to: "/dashboard/worker/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/dashboard/worker/documents", label: "Verification", icon: ShieldCheck },
  { to: "/dashboard/worker/referrals", label: "Refer & win", icon: Gift },
  { to: "/dashboard/worker/profile", label: "Profile", icon: User },

] as const;


function DashboardLayout() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const { data: role, isLoading: roleLoading, error: roleError, refetch } = useQuery({
    queryKey: ["user-role", user?.id],
    enabled: !!user,
    staleTime: 5 * 60_000,
    retry: 1,
    queryFn: async () => {
      if (!user) throw new Error('Sign in required');
      const result = await fetchUserRole(user.id);
      if (!result) throw new Error('Your account type is missing. Please register an account type.');
      return result;
    },
  });

  const { data: isAdmin } = useQuery({
    queryKey: ["is-admin", user?.id],
    enabled: !!user,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      if (!user) return false;
      const { data } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      return !!data;
    },
  });

  useEffect(() => {
    if (!role) return;
    if (pathname === "/dashboard" || pathname === "/dashboard/" ||
        (role === 'worker' && pathname.startsWith('/dashboard/client/')) ||
        (role === 'client' && pathname.startsWith('/dashboard/worker/'))) {
      navigate({ to: dashboardForRole(role), replace: true });
    }
  }, [role, pathname, navigate]);

  if (roleError) return <div className="mx-auto max-w-md space-y-4 p-8"><h1 className="text-xl font-semibold">We couldn’t open your account</h1><p className="text-muted-foreground">{roleError.message}</p><Button onClick={() => refetch()}>Try again</Button><Button asChild variant="outline"><Link to="/auth" search={{ mode: 'signup' }}>Choose account type</Link></Button></div>;
  if (!role || authLoading || roleLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const nav = role === "worker" ? WORKER_NAV : CLIENT_NAV;
  const wrongDashboard = role === 'worker' ? pathname.startsWith('/dashboard/client/') : pathname.startsWith('/dashboard/worker/');
  const signOut = async () => {
    await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut();
    await navigate({ to: '/auth', replace: true });
  };
  const switchAccount = async () => {
    try {
      const next = role === 'worker' ? 'client' : 'worker';
      await selectAccountType(next);
      await qc.cancelQueries(); qc.clear();
      await navigate({ to: dashboardForRole(next), replace: true });
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not switch account'); }
  };

  return (
    <div className="flex min-h-screen bg-secondary/30">
      <aside className="hidden w-64 shrink-0 border-r bg-sidebar text-sidebar-foreground md:flex md:flex-col">
        <div className="flex h-16 items-center gap-2 border-b px-6">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoMark} alt="BlueLink logo" width={32} height={32} className="size-8 object-contain" />
            <span className="font-display font-bold">BlueLink</span>
          </Link>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          <Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
            <ArrowLeft className="size-4" /> Back to website
          </Link>
          <div className="my-2 border-t" />
          {nav.map((item) => {
            const active = pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                data-tour={"nav-" + item.to.split("/").pop()}
                className={
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors " +
                  (active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground")
                }
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t p-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <ShieldCheck className="size-4" /> Admin console
            </Link>
          )}
          <Button
            variant="ghost"
            className="w-full justify-start"
            onClick={signOut}
          >
            <LogOut className="me-2 size-4" /> Sign out
          </Button>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-4 flex items-center justify-between gap-2 md:hidden">
            <Link to="/" className="flex items-center gap-2" aria-label="BlueLink home">
              <img src={logoMark} alt="" width={28} height={28} className="size-7 object-contain" />
              <span className="font-display font-bold">BlueLink</span>
            </Link>
            <Button asChild size="sm" variant="ghost"><Link to="/"><ArrowLeft className="size-4" /> Home</Link></Button>
          </div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
              {role === "worker" ? <HardHat className="size-3.5" /> : <UserRound className="size-3.5" />}
              {role === "worker" ? "Service provider account" : "Client account"}
            </span>
            <div className="flex flex-wrap items-center justify-end gap-1"><TutorialButton /><Button size="sm" variant="outline" data-tour="dash-switch" onClick={switchAccount}>{role === 'worker' ? 'Book as a client' : 'Offer services'}</Button><ThemeToggle /><NotificationsBell /></div>
          </div>

          <nav aria-label="Account navigation" className="mb-6 flex gap-2 overflow-x-auto border-b pb-3 md:hidden">{nav.map((item) => <Button key={item.to} asChild variant={pathname.startsWith(item.to) ? 'default' : 'outline'} size="sm"><Link to={item.to} data-tour={"nav-" + item.to.split("/").pop()}><item.icon className="size-4" />{item.label}</Link></Button>)}{isAdmin && <Button asChild size="sm" variant="outline"><Link to="/admin">Admin console</Link></Button>}<Button size="sm" variant="ghost" onClick={signOut}><LogOut className="size-4" />Sign out</Button></nav>
          {!wrongDashboard && <Outlet />}
        </div>
      </main>
    </div>
  );
}
