import type { ReactNode } from "react";
import { AddTaskFab, MobileHeader, MobileTabBar } from "@/components/layout/MobileNav";
import { InstallBanner } from "@/components/layout/Pwa";
import { RealtimeRefresher } from "@/components/layout/RealtimeRefresher";
import { ThemeSync } from "@/components/layout/ThemeSync";
import { WebSidebar } from "@/components/layout/WebSidebar";
import { listCategories } from "@/lib/data/categories";
import { countUnread } from "@/lib/data/notifications";
import { listTeammates } from "@/lib/data/people";
import { isAdmin, markSeen, requireProfile } from "@/lib/data/session";

/**
 * App shell for every signed-in page.
 *   phone   (<768px)   : top bar + content + bottom tab bar + floating "add" button
 *   tablet  (768–1199) : icon rail + content
 *   desktop (≥1200px)  : full sidebar + content
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const me = await requireProfile();
  const [categories, teammates, unread, admin] = await Promise.all([
    listCategories(me.id),
    listTeammates(me.id),
    countUnread(me.id),
    isAdmin(),
    markSeen(),
  ]);

  return (
    <div className="flex min-h-dvh">
      <WebSidebar me={me} categories={categories} teammates={teammates} unread={unread} isAdmin={admin} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileHeader me={me} unread={unread} />
        <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-4 pb-32 md:px-8 md:pt-8 md:pb-12">
          <InstallBanner />
          {children}
        </main>
      </div>
      <AddTaskFab />
      <MobileTabBar />
      <RealtimeRefresher userId={me.id} />
      <ThemeSync theme={me.theme} />
    </div>
  );
}
