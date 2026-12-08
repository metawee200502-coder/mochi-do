"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "./cn";

interface ModalProps {
  open: boolean;
  /** Esc and a click on the backdrop call this. */
  onClose: () => void;
  /** Visible heading; also names the dialog for screen readers. */
  title: ReactNode;
  /** Shown above the title (an icon or the mascot). */
  art?: ReactNode;
  children?: ReactNode;
  /** Use "alertdialog" for questions that need an answer (delete?) or errors. */
  role?: "dialog" | "alertdialog";
  className?: string;
}

/**
 * Small popup in the middle of the screen, on phones and desktop alike.
 * Built on <dialog>, so it stacks above an open Sheet, traps focus and handles Esc.
 */
export function Modal({ open, onClose, title, art, children, role = "dialog", className }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-[calc(100%-32px)] max-w-sm overflow-visible border-0 bg-transparent p-0 text-ink backdrop:bg-ink/40"
    >
      <div className={cn("flex flex-col items-center gap-3 rounded-panel border-2 border-ink bg-surface px-6 pt-6 pb-5 text-center shadow-float", className)}>
        {art}
        <h2 id={titleId} className="font-heading text-xl font-bold">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
