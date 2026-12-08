import type { ReactNode } from "react";
import { SettingsNav } from "@/components/features/settings/SettingsNav";

/** Settings: menu on the left on desktop; on phones /settings itself is the menu. */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
      <div className="hidden md:block">
        <SettingsNav />
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
