"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "./cn";
import { IconButton } from "./Button";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** "side" docks to the right on desktop (task form); "center" is a centred dialog (filters). */
  desktop?: "side" | "center";
}

/**
 * One responsive container:
 *   phone   → bottom sheet sliding up, full width, rounded top
 *   desktop → centred dialog or right-hand panel
 * Built on <dialog> so focus trapping, Esc to close and the backdrop come for free.
 */
export function Sheet({ open, onClose, title, children, footer, desktop = "center" }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        // Click on the backdrop (the dialog element itself) closes it.
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        "m-0 max-h-[92dvh] w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-ink backdrop:bg-ink/40",
        "fixed inset-x-0 top-auto bottom-0",
        desktop === "side"
          ? "md:inset-y-0 md:right-0 md:left-auto md:h-dvh md:max-h-none md:w-[480px]"
          : "md:inset-0 md:m-auto md:h-fit md:w-[560px]",
      )}
    >
      <div
        className={cn(
          "flex max-h-[92dvh] flex-col bg-surface",
          "rounded-t-panel border-t-2 border-ink",
          desktop === "side"
            ? "md:h-dvh md:max-h-none md:rounded-none md:border-t-0 md:border-l-2"
            : "md:rounded-panel md:border-2",
        )}
      >
        <div className="mx-auto mt-2 h-1.5 w-12 rounded-chip bg-line md:hidden" aria-hidden="true" />
        <header className="flex items-center justify-between gap-3 px-5 pt-3 pb-2">
          <h2 className="text-xl font-bold">{title}</h2>
          <IconButton icon="x" label="ปิด" onClick={onClose} type="button" />
        </header>
        <div className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-5 pb-5">{children}</div>
        {footer && <footer className="safe-bottom border-t-[1.5px] border-line-soft bg-surface px-5 py-4">{footer}</footer>}
      </div>
    </dialog>
  );
}
