"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "./cn";
import { Mascot } from "./Feedback";
import { Icon } from "./Icon";

interface ResultDialogProps {
  open: boolean;
  tone: "success" | "error";
  title: string;
  /** Short line under the title, e.g. the task name or the reason it failed. */
  body?: ReactNode;
  /** Extra reasons / notes shown as a list. */
  details?: string[];
  /** Buttons; the first one gets focus. */
  actions: ReactNode;
  /** Esc and a click on the backdrop call this (same as the main "OK" button). */
  onClose: () => void;
}

/** A small centred popup that reports how an action went. Works on top of an open Sheet. */
export function ResultDialog({ open, tone, title, body, details, actions, onClose }: ResultDialogProps) {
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
      role={tone === "error" ? "alertdialog" : "dialog"}
      aria-labelledby="result-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-[calc(100%-32px)] max-w-sm overflow-visible border-0 bg-transparent p-0 text-ink backdrop:bg-ink/40"
    >
      <div className="flex flex-col items-center gap-3 rounded-panel border-2 border-ink bg-surface px-6 pt-6 pb-5 text-center shadow-float">
        {tone === "success" ? (
          <Mascot className="h-20" />
        ) : (
          <span className="grid size-16 place-items-center rounded-full border-2 border-danger bg-danger-soft text-danger" aria-hidden="true">
            <Icon name="x" size={32} strokeWidth={3} />
          </span>
        )}
        <h2 id="result-dialog-title" className="font-heading text-xl font-bold">
          {title}
        </h2>
        {body && <div className={cn("text-[15px] break-words", tone === "error" ? "text-ink" : "text-ink-muted")}>{body}</div>}
        {details && details.length > 0 && (
          <ul className="w-full list-disc rounded-md bg-surface-soft py-2 pr-3 pl-7 text-left text-sm text-ink-muted">
            {details.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        )}
        <div className="mt-2 flex w-full flex-col-reverse gap-2 min-[360px]:flex-row">{actions}</div>
      </div>
    </dialog>
  );
}
