"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

/**
 * Registers /sw.js once the page has loaded (production only, so dev hot-reload isn't cached).
 * In dev it removes a worker left behind by an earlier `npm start` on the same localhost,
 * which would otherwise serve stale dev chunks.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
      if ("caches" in window) caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
      return;
    }
    const register = () => navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "mochi:install-dismissed";

/**
 * Phone-only banner inviting the user to add the app to their home screen.
 * Android/Chrome: uses the browser's install prompt. iPhone/Safari: explains Share → Add to Home Screen.
 * Hidden once installed or dismissed.
 */
export function InstallBanner() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [mode, setMode] = useState<"hidden" | "android" | "ios">("hidden");

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone || localStorage.getItem(DISMISS_KEY)) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setMode("android");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIos) setMode("ios");

    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (mode === "hidden") return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setMode("hidden");
  };

  return (
    <aside
      aria-label="ติดตั้งแอป"
      className="mb-4 flex items-center gap-3 rounded-card border-2 border-ink bg-primary-soft p-3 md:hidden"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-sm bg-primary">
        <Icon name="download" />
      </span>
      <p className="flex-1 text-sm">
        {mode === "android" ? (
          <>
            <strong>ติดตั้ง Mochi Do</strong> ไว้บนหน้าจอโฮม เปิดได้เร็วเหมือนแอป
          </>
        ) : (
          <>
            <strong>ติดตั้งบน iPhone:</strong> กดปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”
          </>
        )}
      </p>
      {mode === "android" && deferred && (
        <Button
          className="h-10 px-4"
          onClick={async () => {
            await deferred.prompt();
            await deferred.userChoice;
            dismiss();
          }}
        >
          ติดตั้ง
        </Button>
      )}
      <button type="button" onClick={dismiss} aria-label="ปิดแบนเนอร์ติดตั้ง" className="grid size-10 place-items-center rounded-sm">
        <Icon name="x" size={18} />
      </button>
    </aside>
  );
}
