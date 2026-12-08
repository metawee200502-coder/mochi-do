"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

interface ToastOptions {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Milliseconds before the toast hides. Undo toasts use 6000. */
  duration?: number;
}

const ToastContext = createContext<(options: ToastOptions) => void>(() => {});

/** Shows one toast at a time at the bottom of the screen (above the mobile tab bar). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastOptions & { id: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback((options: ToastOptions) => {
    clearTimeout(timer.current);
    const id = Date.now();
    setToast({ ...options, id });
    timer.current = setTimeout(() => setToast((t) => (t?.id === id ? null : t)), options.duration ?? 4000);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-8"
      >
        {toast && (
          <div className="pointer-events-auto flex items-center gap-4 rounded-chip border-2 border-ink bg-ink py-2 pr-2 pl-5 text-sm font-semibold text-surface shadow-float">
            <span>{toast.message}</span>
            {toast.actionLabel && (
              <button
                type="button"
                className="h-10 rounded-chip bg-primary px-4 font-bold text-ink"
                onClick={() => {
                  toast.onAction?.();
                  setToast(null);
                }}
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
