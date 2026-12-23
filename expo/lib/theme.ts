import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#ffffff",
    foreground: "#0a1f44",
    card: "#f1f6fb",
    cardForeground: "#0a1f44",
    primary: "#0a1f44",
    primaryForeground: "#ffffff",
    secondary: "#e4eef8",
    secondaryForeground: "#0a1f44",
    muted: "#e9f0f8",
    mutedForeground: "#40516f",
    destructive: "#c4321c",
    destructiveForeground: "#ffffff",
    border: "#dce7f2",
    input: "#e9f0f8",
    brand: "#0a4fdb",
    sky: "#c6e3ff",
    mango: "#ffc866",
    mint: "#c9ebd8",
    rose: "#ffd6cc",
    success: "#0f7a4d",
    star: "#d98a00",
  },
  dark: {
    background: "#081429",
    foreground: "#eaf2fc",
    card: "#12244a",
    cardForeground: "#eaf2fc",
    primary: "#c6e3ff",
    primaryForeground: "#081429",
    secondary: "#1a3059",
    secondaryForeground: "#eaf2fc",
    muted: "#182c53",
    mutedForeground: "#b3c4de",
    destructive: "#ff8a75",
    destructiveForeground: "#2a0802",
    border: "#24406f",
    input: "#182c53",
    brand: "#8fc3ff",
    sky: "#17386d",
    mango: "#6b4710",
    mint: "#1c4d3a",
    rose: "#5e2f2b",
    success: "#6fd6a5",
    star: "#ffc866",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.background,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
