import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

function apply(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
}

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("bluelink-theme");
    const initial = stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    setDark(initial);
    apply(initial);
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    apply(next);
    localStorage.setItem("bluelink-theme", next ? "dark" : "light");
  };

  return (
    <Button size="icon" variant="ghost" aria-label="Toggle dark mode" onClick={toggle}>
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  );
}
