import type { MetadataRoute } from "next";
import { colors } from "@/styles/tokens";

/**
 * Two installable apps share this site:
 *   /app.webmanifest   → "Mochi Do" (the to-do app, scope "/")
 *   /admin.webmanifest → "Mochi Do Admin" (scope "/admin")
 * They are served by route handlers instead of app/manifest.ts, because a file-based manifest
 * would override the admin layout's own `metadata.manifest`.
 */

const icons: MetadataRoute.Manifest["icons"] = [
  { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
];

export const appManifest: MetadataRoute.Manifest = {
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
  icons,
  shortcuts: [
    { name: "เพิ่มงานใหม่", url: "/tasks/new", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    { name: "ปฏิทิน", url: "/calendar", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
  ],
};

export const adminManifest: MetadataRoute.Manifest = {
  id: "/admin",
  name: "Mochi Do Admin",
  short_name: "Mochi Admin",
  description: "แดชบอร์ดผู้ดูแล Mochi Do",
  lang: "th",
  start_url: "/admin",
  scope: "/admin",
  display: "standalone",
  background_color: colors.app,
  theme_color: colors.primary,
  icons,
};

export function manifestResponse(manifest: MetadataRoute.Manifest) {
  return Response.json(manifest, {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" },
  });
}
