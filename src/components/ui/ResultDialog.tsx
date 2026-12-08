"use client";

import type { ReactNode } from "react";
import { cn } from "./cn";
import { Mascot } from "./Feedback";
import { Icon } from "./Icon";
import { Modal } from "./Modal";

interface ResultDialogProps {
  open: boolean;
  tone: "success" | "error";
  title: string;
  /** Short line under the title, e.g. the task name or the reason it failed. */
  body?: ReactNode;
  /** Extra reasons / notes shown as a list. */
  details?: string[];
  /** Buttons; the one with autoFocus gets focus. */
  actions: ReactNode;
  /** Esc and a click on the backdrop call this (same as the main "OK" button). */
  onClose: () => void;
}

/** A small centred popup that reports how an action went. Works on top of an open Sheet. */
export function ResultDialog({ open, tone, title, body, details, actions, onClose }: ResultDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      role={tone === "error" ? "alertdialog" : "dialog"}
      art={
        tone === "success" ? (
          <Mascot className="h-20" />
        ) : (
          <span className="grid size-16 place-items-center rounded-full border-2 border-danger bg-danger-soft text-danger" aria-hidden="true">
            <Icon name="x" size={32} strokeWidth={3} />
          </span>
        )
      }
    >
      {body && <div className={cn("text-[15px] break-words", tone === "error" ? "text-ink" : "text-ink-muted")}>{body}</div>}
      {details && details.length > 0 && (
        <ul className="w-full list-disc rounded-md bg-surface-soft py-2 pr-3 pl-7 text-left text-sm text-ink-muted">
          {details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex w-full flex-col-reverse gap-2 min-[360px]:flex-row">{actions}</div>
    </Modal>
  );
}
