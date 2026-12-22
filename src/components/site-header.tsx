import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, LayoutDashboard, LogOut, Home, Search, Gift, UserRound, BriefcaseBusiness } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { TutorialButton } from "@/components/tutorial";
import logoMark from "@/assets/bluelink-logo.png";

const NAV = [
  { to: "/search", label: "Find a Service", tour: "nav-find" },
  { to: "/auth", label: "Offer Services", tour: "nav-provider", search: { mode: "signup", role: "worker", ref: "" } },
  { to: "/referrals", label: "Refer & Win", tour: "nav-refer" },
  { to: "/about", label: "About" },
  { to: "/b2b", label: "B2B" },
] as const;

const linkCls =
  "rounded-xl px-3 py-2.5 font-medium transition-colors hover:text-brand";
const activeCls = "underline decoration-2 underline-offset-8";

const tabCls = "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground";
const tabActive = "font-semibold text-foreground";

/** Fixed bottom bar on phones: the four places people go most. */
function MobileTabBar({ signedIn }: { signedIn: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const on = (path: string) => (path === "/" ? pathname === "/" : pathname.startsWith(path));
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 bg-card pb-safe shadow-[0_-8px_30px_-18px_rgba(10,31,68,.45)] md:hidden">
      <div className="mx-auto flex max-w-md px-2">
        <Link to="/" className={tabCls + " " + (on("/") ? tabActive : "")}><Home className="size-5" />Home</Link>
        <Link to="/search" className={tabCls + " " + (on("/search") || on("/worker") ? tabActive : "")}><Search className="size-5" />Find</Link>
        {signedIn ? (
          <>
            <Link to="/referrals" className={tabCls + " " + (on("/referrals") ? tabActive : "")}><Gift className="size-5" />Refer</Link>
            <Link to="/dashboard" className={tabCls}><LayoutDashboard className="size-5" />Dashboard</Link>
          </>
        ) : (
          <>
            <Link to="/auth" search={{ mode: "signup", role: "worker", ref: "" }} className={tabCls}><BriefcaseBusiness className="size-5" />Offer services</Link>
            <Link to="/auth" search={{ mode: "login", role: "", ref: "" }} className={tabCls + " " + (on("/auth") ? tabActive : "")}><UserRound className="size-5" />Sign in</Link>
          </>
        )}
      </div>
    </nav>
  );
}

async function signOut() {
  await supabase.auth.signOut();
  window.location.href = "/";
}

/** `tone="sky"` lets the bar sit on the sky-blue top of a page until the visitor scrolls. */
export function SiteHeader({ tone = "plain" }: { tone?: "plain" | "sky" }) {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
    <header
      className={
        "sticky top-0 z-40 w-full transition-colors duration-200 " +
        (tone === "sky" ? "bg-sky" : "bg-background") + (scrolled ? " shadow-lifted" : "")
      }
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-5 px-4 sm:h-20 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <img src={logoMark} alt="BlueLink logo" width={32} height={32} className="size-9 object-contain" />
          <span className="font-display text-2xl font-semibold tracking-tight">BlueLink</span>
        </Link>

        <nav className="hidden flex-1 items-center gap-0.5 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.label}
              to={n.to}
              search={"search" in n ? n.search : undefined}
              className={linkCls}
              data-tour={"tour" in n ? n.tour : undefined}
              activeProps={{ className: n.to === "/auth" ? "" : activeCls }}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-1.5">
          <TutorialButton />
          <ThemeToggle />
          <div className="hidden items-center gap-1.5 sm:flex" data-tour="header-account">
            {user ? (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/dashboard"><LayoutDashboard className="size-4" /> Dashboard</Link>
                </Button>
                <Button size="sm" variant="outline" onClick={signOut}>Sign out</Button>
              </>
            ) : (
              <>
                <Button asChild variant="ghost">
                  <Link to="/auth" search={{ mode: "login" }}>Sign In</Link>
                </Button>
                <Button asChild>
                  <Link to="/auth" search={{ mode: "signup" }}>Get Started</Link>
                </Button>
              </>
            )}
          </div>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <img src={logoMark} alt="" width={24} height={24} className="size-6" /> BlueLink
                </SheetTitle>
              </SheetHeader>
              <nav className="mt-2 flex flex-col px-2" aria-label="Mobile">
                {NAV.map((n) => (
                  <Link
                    key={n.label}
                    to={n.to}
                    search={"search" in n ? n.search : undefined}
                    onClick={() => setOpen(false)}
                    className="flex min-h-12 items-center rounded-2xl px-4 text-lg font-medium hover:bg-secondary"
                  >
                    {n.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-auto flex flex-col gap-2 p-4">
                {user ? (
                  <>
                    <Button asChild><Link to="/dashboard" onClick={() => setOpen(false)}><LayoutDashboard className="size-4" /> Dashboard</Link></Button>
                    <Button variant="outline" onClick={signOut}><LogOut className="size-4" /> Sign out</Button>
                  </>
                ) : (
                  <>
                    <Button asChild size="lg"><Link to="/auth" search={{ mode: "signup" }} onClick={() => setOpen(false)}>Get Started</Link></Button>
                    <Button asChild size="lg" variant="outline"><Link to="/auth" search={{ mode: "login" }} onClick={() => setOpen(false)}>Sign In</Link></Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
    <MobileTabBar signedIn={!!user} />
    </>
  );
}
