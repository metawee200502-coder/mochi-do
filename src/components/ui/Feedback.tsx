import type { ReactNode } from "react";
import { cn } from "./cn";

export function ProgressBar({ value, label, className }: { value: number; label: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-3 overflow-hidden rounded-chip border-[1.5px] border-ink bg-surface", className)}
    >
      <div className="h-full rounded-chip bg-primary transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** A friendly message for empty lists, always with a way forward. */
export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border-[1.5px] border-dashed border-line-strong bg-surface px-6 py-10 text-center">
      <Mascot />
      <p className="font-heading text-lg font-bold">{title}</p>
      {body && <p className="max-w-xs text-sm text-ink-muted">{body}</p>}
      {action}
    </div>
  );
}

/** The little mochi mascot used in empty states. */
export function Mascot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 80" className={cn("h-16 w-auto", className)} aria-hidden="true">
      <ellipse cx="48" cy="72" rx="30" ry="5" fill="#F6DCE6" />
      <path d="M14 58c0-22 15-40 34-40s34 18 34 40c0 7-6 12-13 12H27c-7 0-13-5-13-12z" fill="#fff" stroke="#3D2433" strokeWidth="3" />
      <circle cx="36" cy="48" r="3.5" fill="#3D2433" />
      <circle cx="60" cy="48" r="3.5" fill="#3D2433" />
      <path d="M44 55q4 4 8 0" fill="none" stroke="#3D2433" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="29" cy="56" rx="5" ry="3" fill="#FF9EC0" />
      <ellipse cx="67" cy="56" rx="5" ry="3" fill="#FF9EC0" />
    </svg>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-line-soft", className)} aria-hidden="true" />;
}

export function Card({ className, children, as: Tag = "section" }: { className?: string; children: ReactNode; as?: "section" | "div" | "article" }) {
  return <Tag className={cn("rounded-card border-[1.5px] border-line bg-surface p-5", className)}>{children}</Tag>;
}

export function StatCard({ label, value, hint, tone = "plain" }: { label: string; value: ReactNode; hint?: string; tone?: "plain" | "pink" | "mint" | "butter" | "lavender" }) {
  const tones = {
    plain: "bg-surface",
    pink: "bg-primary-soft",
    mint: "bg-done",
    butter: "bg-doing",
    lavender: "bg-study",
  };
  return (
    <div className={cn("flex flex-col gap-1 rounded-card border-[1.5px] border-line p-4", tones[tone])}>
      <span className="text-sm font-semibold text-ink-muted">{label}</span>
      <span className="font-heading text-[28px] leading-none font-bold">{value}</span>
      {hint && <span className="text-[13px] text-ink-muted">{hint}</span>}
    </div>
  );
}
