import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  /** Small coloured dot before the label (a CSS colour or token class like bg-study-ink). */
  dotClass?: string;
  count?: number;
  children: ReactNode;
}

/** Toggle chip for filters. Announces its state with aria-pressed. */
export function Chip({ selected, dotClass, count, children, className, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-2 rounded-chip px-4 text-sm font-bold",
        selected ? "border-2 border-ink bg-primary" : "border-[1.5px] border-line bg-surface hover:bg-primary-soft",
        className,
      )}
      {...rest}
    >
      {dotClass && <span className={cn("size-2.5 rounded-full", dotClass)} aria-hidden="true" />}
      {children}
      {count !== undefined && <span className="font-semibold text-ink-muted">{count}</span>}
    </button>
  );
}

/** Static label pill (not interactive). */
export function Pill({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-chip px-3 text-[13px] font-bold", className)}>
      {children}
    </span>
  );
}
