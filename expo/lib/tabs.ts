import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import { palette } from "./theme";

// The app's main sections, defined once so the phone tab bar and Quick view's cannot drift apart.
export const tabs: { name: string; title: string; sf: { default: SFSymbol; selected: SFSymbol }; md: AndroidSymbol; web: AndroidSymbol }[] = [
  { name: "index", title: "Explore", sf: { default: "magnifyingglass", selected: "magnifyingglass" }, md: "search", web: "search" },
  { name: "bookings", title: "Bookings", sf: { default: "calendar", selected: "calendar" }, md: "calendar_today", web: "calendar_today" },
  { name: "account", title: "Account", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
];

export const accent = palette.light.primary;
export const accentTint = palette.light.sky;
