import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import logoMark from "@/assets/bluelink-logo.png";

/** Slim top bar for standalone pages (sign in, password) so visitors can always get back home. */
export function BackHomeBar({ className = "" }: { className?: string }) {
  return (
    <div className={"flex w-full items-center justify-between gap-3 " + className}>
      <Link to="/" className="flex items-center gap-2" aria-label="BlueLink home">
        <img src={logoMark} alt="" width={28} height={28} className="size-7 object-contain" />
        <span className="font-display text-xl font-semibold tracking-tight">BlueLink</span>
      </Link>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <Button asChild variant="ghost" size="sm">
          <Link to="/"><ArrowLeft className="size-4" /> Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
