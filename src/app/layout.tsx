import type { Metadata, Viewport } from "next";
import { Anuphan, Mali } from "next/font/google";
import type { ReactNode } from "react";
import { ServiceWorkerRegister } from "@/components/layout/Pwa";
import { ToastProvider } from "@/components/ui/Toast";
import { cookies } from "next/headers";
import { colors, isTheme, THEME_COOKIE, themeCss } from "@/styles/tokens";
import "@/styles/globals.css";

const mali = Mali({ subsets: ["thai", "latin"], weight: ["600", "700"], variable: "--font-mali", display: "swap" });
const anuphan = Anuphan({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-anuphan",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Mochi Do", template: "%s · Mochi Do" },
  description: "To-do list น่ารัก ๆ สำหรับจัดการงานของคุณและเพื่อนในทีม",
  applicationName: "Mochi Do",
  manifest: "/app.webmanifest",
  appleWebApp: { capable: true, title: "Mochi Do", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: colors.primary,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const saved = (await cookies()).get(THEME_COOKIE)?.value;
  const theme = isTheme(saved) ? saved : "pink";
  return (
    <html lang="th" data-theme={theme} className={`${mali.variable} ${anuphan.variable}`} suppressHydrationWarning>
      <head>
        {/* Brand colours for the non-default themes (generated from src/styles/tokens.ts). */}
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
        >
          ข้ามไปที่เนื้อหา
        </a>
        <ToastProvider>{children}</ToastProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
