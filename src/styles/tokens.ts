/**
 * JS-side copy of the design tokens for places CSS utilities can't reach
 * (the web manifest, inline SVG charts, the theme-color meta tag).
 * Keep in sync with src/styles/globals.css; tokens.test.ts checks contrast.
 */
export const colors = {
  app: "#FFF5F8",
  surface: "#FFFFFF",
  ink: "#3D2433",
  inkMuted: "#6B4A5C",
  line: "#F2CADA",
  primary: "#FF9EC0",
  primarySoft: "#FFE3EE",
  primaryInk: "#8A1F4E",
  danger: "#A3203A",
} as const;

export type CategoryColorKey = "study" | "work" | "personal" | "health" | "sky";

/** Background / text pairs for category tags. */
export const categoryColors: Record<CategoryColorKey, { bg: string; ink: string }> = {
  study: { bg: "#EAE1FF", ink: "#4B3A8C" },
  work: { bg: "#FFD9E7", ink: "#8A1F4E" },
  personal: { bg: "#D5F2E3", ink: "#1F6B4A" },
  health: { bg: "#FFF0C2", ink: "#7A5600" },
  sky: { bg: "#CFE6FF", ink: "#1E4F80" },
};

export const statusColors = {
  todo: { bg: "#F3ECF7", ink: "#5B4A63" },
  doing: { bg: "#FFF0C2", ink: "#6E4D00" },
  done: { bg: "#D5F2E3", ink: "#17553A" },
} as const;
