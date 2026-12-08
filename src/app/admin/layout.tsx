import type { Metadata } from "next";
import type { ReactNode } from "react";

/**
 * The admin app: a separate area of the site with its own sign-in page, header and
 * install manifest ("Mochi Do Admin"). Nothing in the to-do app links here.
 */
export const metadata: Metadata = {
  title: { default: "Mochi Do Admin", template: "%s · Mochi Do Admin" },
  applicationName: "Mochi Do Admin",
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "Mochi Admin", statusBarStyle: "default" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return children;
}
