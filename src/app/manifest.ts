import type { MetadataRoute } from "next";
import { colors } from "@/styles/tokens";

/** Web app manifest: makes the site installable ("Add to Home Screen") and open full-screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Mochi Do — To-do น่ารัก ๆ",
    short_name: "Mochi Do",
    description: "จัดการงานของคุณและเพื่อนในทีม",
    lang: "th",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: colors.app,
    theme_color: colors.primary,
    categories: ["productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "เพิ่มงานใหม่", url: "/tasks/new", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "ปฏิทิน", url: "/calendar", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
