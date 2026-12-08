import type { ThemeMode } from "./types";

export type ResolvedTheme = "light" | "dark";

/** Turn a user preference into the concrete palette the app should paint. */
export function resolveTheme(mode: ThemeMode, prefersDark: boolean): ResolvedTheme {
  if (mode === "system") return prefersDark ? "dark" : "light";
  return mode;
}
