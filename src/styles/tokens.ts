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

/* App colour themes ------------------------------------------------------- */

export const THEMES = ["pink", "lavender", "mint", "peach", "sky", "lemon"] as const;
export type ThemeKey = (typeof THEMES)[number];

export interface ThemePalette {
  label: string;
  app: string;
  surfaceSoft: string;
  line: string;
  lineSoft: string;
  lineStrong: string;
  primary: string;
  primarySoft: string;
  primaryInk: string;
  focus: string;
}

/**
 * Brand colours per theme. "pink" is the default set in globals.css; the others
 * override the same CSS variables via <html data-theme="…"> (see themeCss below).
 * Text colours (ink, category and status pairs) are shared by every theme.
 */
export const themePalettes: Record<ThemeKey, ThemePalette> = {
  pink: {
    label: "ชมพูนม",
    app: "#FFF5F8",
    surfaceSoft: "#FFF9FB",
    line: "#F2CADA",
    lineSoft: "#F6DCE6",
    lineStrong: "#E3A9C1",
    primary: "#FF9EC0",
    primarySoft: "#FFE3EE",
    primaryInk: "#8A1F4E",
    focus: "#B3478A",
  },
  lavender: {
    label: "ลาเวนเดอร์",
    app: "#F7F4FF",
    surfaceSoft: "#FBF9FF",
    line: "#DDD3F5",
    lineSoft: "#E9E2FA",
    lineStrong: "#C3B2EE",
    primary: "#C9B6FF",
    primarySoft: "#ECE5FF",
    primaryInk: "#4B3A8C",
    focus: "#6B4FC4",
  },
  mint: {
    label: "มินต์",
    app: "#F1FBF6",
    surfaceSoft: "#F7FDFA",
    line: "#C7ECD9",
    lineSoft: "#DBF3E6",
    lineStrong: "#9FDCBD",
    primary: "#8FE0B8",
    primarySoft: "#DCF6E8",
    primaryInk: "#1F6B4A",
    focus: "#2A8A5F",
  },
  peach: {
    label: "พีช",
    app: "#FFF6F0",
    surfaceSoft: "#FFFAF6",
    line: "#F8D5C0",
    lineSoft: "#FBE3D4",
    lineStrong: "#F2B896",
    primary: "#FFBD96",
    primarySoft: "#FFE8DA",
    primaryInk: "#8A3A12",
    focus: "#B4541F",
  },
  sky: {
    label: "ฟ้าใส",
    app: "#F2F8FF",
    surfaceSoft: "#F8FBFF",
    line: "#CBE1F7",
    lineSoft: "#DFECFA",
    lineStrong: "#A3C9EF",
    primary: "#A3CFFF",
    primarySoft: "#E0EFFF",
    primaryInk: "#1E4F80",
    focus: "#2F6DB0",
  },
  lemon: {
    label: "เลมอน",
    app: "#FFFBEA",
    surfaceSoft: "#FFFDF4",
    line: "#F3E3A6",
    lineSoft: "#F8EDC4",
    lineStrong: "#E8CF6F",
    primary: "#FFDB6E",
    primarySoft: "#FFF3C4",
    primaryInk: "#6E4D00",
    focus: "#9A6C00",
  },
};

export const isTheme = (v: unknown): v is ThemeKey => typeof v === "string" && (THEMES as readonly string[]).includes(v);

/** Cookie that remembers the theme so the first paint is already in the right colours. */
export const THEME_COOKIE = "mochi-theme";

const cssVar: Record<Exclude<keyof ThemePalette, "label">, string> = {
  app: "--color-app",
  surfaceSoft: "--color-surface-soft",
  line: "--color-line",
  lineSoft: "--color-line-soft",
  lineStrong: "--color-line-strong",
  primary: "--color-primary",
  primarySoft: "--color-primary-soft",
  primaryInk: "--color-primary-ink",
  focus: "--color-focus",
};

/** CSS rules for every non-default theme, injected once in the root layout. */
export const themeCss = THEMES.filter((t) => t !== "pink")
  .map((t) => {
    const p = themePalettes[t];
    const decls = (Object.keys(cssVar) as (keyof typeof cssVar)[]).map((k) => `${cssVar[k]}:${p[k]}`).join(";");
    return `:root[data-theme="${t}"]{${decls}}`;
  })
  .join("");
