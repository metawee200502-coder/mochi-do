"use client";

import { useEffect } from "react";
import { THEME_COOKIE, type ThemeKey } from "@/styles/tokens";

/**
 * The saved theme lives in the database (profiles.theme); a cookie copies it so the
 * server can paint the right colours first time. This keeps the two in step when
 * someone signs in on a new device or changes theme elsewhere.
 */
export function ThemeSync({ theme }: { theme: ThemeKey }) {
  useEffect(() => {
    if (document.documentElement.dataset.theme !== theme) document.documentElement.dataset.theme = theme;
    if (!document.cookie.split("; ").includes(`${THEME_COOKIE}=${theme}`)) {
      document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
    }
  }, [theme]);
  return null;
}
