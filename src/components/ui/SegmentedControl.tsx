import Link from "next/link";
import { cn } from "./cn";

interface Option {
  value: string;
  label: string;
  href: string;
}

/** Tabs-like switch whose options are links (so the choice lives in the URL). */
export function SegmentedLinks({ options, value, label }: { options: Option[]; value: string; label: string }) {
  return (
    <nav aria-label={label} className="inline-flex rounded-chip border-[1.5px] border-line bg-surface p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Link
            key={o.value}
            href={o.href}
            aria-current={active ? "page" : undefined}
            scroll={false}
            className={cn(
              "rounded-chip px-4 py-2 text-sm font-bold no-underline",
              active ? "bg-primary text-ink" : "text-ink-muted hover:text-ink",
            )}
          >
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}
