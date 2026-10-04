import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import logoMark from "@/assets/bluelink-logo.png";

export function SiteHeader() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={
        "sticky top-0 z-40 w-full border-b transition-all " +
        (scrolled ? "glass shadow-soft" : "border-transparent bg-background/0")
      }
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          <img
            src={logoMark}
            alt="BlueLink logo"
            width={32}
            height={32}
            className="size-8 object-contain"
          />
          <span className="font-display text-lg font-bold tracking-tight">BlueLink</span>
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
          <Link to="/search" className="text-sm text-muted-foreground hover:text-foreground">
            Find a service
          </Link>
          <Link to="/auth" search={{ mode: "signup", role: "worker", ref: "" }} className="text-sm text-muted-foreground hover:text-foreground">
            Become a service provider
          </Link>
          <Link to="/referrals" className="text-sm text-muted-foreground hover:text-foreground">
            Refer & win
          </Link>
          <Link to="/about" className="text-sm text-muted-foreground hover:text-foreground">
            About
          </Link>
          <Link to="/b2b" className="text-sm text-muted-foreground hover:text-foreground">
            B2B
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/dashboard">Dashboard</Link>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  await supabase.auth.signOut();
                  window.location.href = "/";
                }}
              >
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/auth" search={{ mode: "login" }}>Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/auth" search={{ mode: "signup" }}>Get started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
