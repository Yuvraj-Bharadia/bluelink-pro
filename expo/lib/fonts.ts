// The website's faces: Funnel Display for headings, Funnel Sans for everything else. Each weight is its own file,
// so the family name carries the weight and `fontWeight` stays normal (Android would fake a second bold on top).
export const sans = {
  regular: "FunnelSans_400Regular",
  medium: "FunnelSans_500Medium",
  semibold: "FunnelSans_600SemiBold",
  bold: "FunnelSans_700Bold",
} as const;

export const display = { medium: "FunnelDisplay_500Medium", semibold: "FunnelDisplay_600SemiBold" } as const;

/** The font file for a text's classes: headings (22px and up, or `font-display`) take the display face. */
export function fontFor(className: string | undefined): string {
  const classes = className ?? "";
  const heavy = /\bfont-(bold|extrabold|semibold)\b/.test(classes);
  if (/\bfont-display\b|text-\[(20|22|28|34)px\]|\btext-(2xl|3xl)\b/.test(classes)) return heavy ? display.semibold : display.medium;
  if (/\bfont-(bold|extrabold)\b/.test(classes)) return sans.bold;
  if (/\bfont-semibold\b/.test(classes)) return sans.semibold;
  if (/\bfont-medium\b/.test(classes)) return sans.medium;
  return sans.regular;
}
