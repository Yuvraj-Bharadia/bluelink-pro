import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, LayoutDashboard, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { TutorialButton } from "@/components/tutorial";
import logoMark from "@/assets/bluelink-logo.png";

const NAV = [
  { to: "/search", label: "Find a Service", tour: "nav-find" },
  { to: "/auth", label: "Become a Provider", tour: "nav-provider", search: { mode: "signup", role: "worker", ref: "" } },
  { to: "/referrals", label: "Refer & Win", tour: "nav-refer" },
  { to: "/about", label: "About" },
  { to: "/b2b", label: "B2B" },
] as const;

const linkCls =
  "relative rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";
const activeCls = "text-foreground after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:bg-primary";

async function signOut() {
  await supabase.auth.signOut();
  window.location.href = "/";
}

export function SiteHeader() {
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
    <header
      className={
        "sticky top-0 z-40 w-full border-b transition-all duration-300 " +
        (scrolled ? "glass shadow-soft" : "border-transparent bg-background")
      }
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <img src={logoMark} alt="BlueLink logo" width={32} height={32} className="size-8 object-contain" />
          <span className="font-display text-lg font-bold tracking-tight">BlueLink</span>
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
                <Button asChild variant="ghost" size="sm">
                  <Link to="/auth" search={{ mode: "login" }}>Sign In</Link>
                </Button>
                <Button asChild size="sm" className="press shadow-soft">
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
                    className="rounded-lg px-3 py-3 text-base font-medium hover:bg-secondary"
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
  );
}
