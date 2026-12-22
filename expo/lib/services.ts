import type { AndroidSymbol, SFSymbol } from "expo-symbols";

type Icon = { sf: SFSymbol; android: AndroidSymbol };

const fallback: Icon = { sf: "sparkles", android: "auto_awesome" };

// One symbol per kind of service, matched on words in its name so new services still get a fitting one.
const icons: [RegExp, Icon][] = [
  [/plumb/, { sf: "wrench.adjustable", android: "plumbing" }],
  [/electric/, { sf: "bolt", android: "bolt" }],
  [/clean|laundry|housekeep/, { sf: "bubbles.and.sparkles", android: "cleaning_services" }],
  [/tutor|academ|lesson|school|coach/, { sf: "graduationcap", android: "school" }],
  [/^ac-|hvac|cool/, { sf: "snowflake", android: "ac_unit" }],
  [/cook|chef/, { sf: "fork.knife", android: "restaurant" }],
  [/appliance/, { sf: "washer", android: "local_laundry_service" }],
  [/child|baby|family|nanny/, { sf: "figure.and.child.holdinghands", android: "family_restroom" }],
  [/pet|dog|cat/, { sf: "pawprint", android: "pets" }],
  [/tech|computer|it-/, { sf: "laptopcomputer", android: "laptop_mac" }],
  [/event|party/, { sf: "party.popper", android: "celebration" }],
  [/mov|deliver|errand/, { sf: "shippingbox", android: "local_shipping" }],
  [/photo|video|creative|design/, { sf: "camera", android: "photo_camera" }],
  [/fitness|sport|wellness|health/, { sf: "figure.run", android: "fitness_center" }],
  [/paint/, { sf: "paintbrush", android: "format_paint" }],
  [/garden|landscap/, { sf: "leaf", android: "yard" }],
  [/handyman|repair|maint|carpent/, { sf: "hammer", android: "handyman" }],
  [/business|office|admin|assist/, { sf: "briefcase", android: "work" }],
  [/elder|care/, { sf: "heart", android: "volunteer_activism" }],
];

export function serviceIcon(slug: string): Icon {
  return icons.find(([pattern]) => pattern.test(slug))?.[1] ?? fallback;
}
