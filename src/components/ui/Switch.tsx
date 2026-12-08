"use client";

import { cn } from "./cn";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

export function Switch({ checked, onChange, label, disabled }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-8 w-13 shrink-0 rounded-chip border-2 border-ink transition-colors disabled:opacity-60",
        checked ? "bg-primary" : "bg-todo",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 size-6 rounded-full border-[1.5px] border-ink bg-surface transition-[left] duration-150",
          checked ? "left-[22px]" : "left-0.5",
        )}
      />
    </button>
  );
}
