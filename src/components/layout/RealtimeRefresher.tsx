"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useToast } from "@/components/ui/Toast";
import { getBrowserClient } from "@/lib/supabase/client";

/**
 * Listens to Supabase Realtime for this user's new notifications and for task changes,
 * then refreshes the current page's server data (bell badge, lists) without a reload.
 */
export function RealtimeRefresher({ userId }: { userId: string }) {
  const router = useRouter();
  const toast = useToast();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const supabase = getBrowserClient();
    // Coalesce bursts of events into one refresh.
    const refresh = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => router.refresh(), 400);
    };

    const channel = supabase
      .channel(`mochi:${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        (payload) => {
          const title = (payload.new as { payload?: { title?: string } }).payload?.title;
          toast({ message: title ? `มีอัปเดตใหม่: ${title}` : "มีการแจ้งเตือนใหม่" });
          refresh();
        },
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, refresh)
      .subscribe();

    return () => {
      clearTimeout(timer.current);
      void supabase.removeChannel(channel);
    };
  }, [userId, router, toast]);

  return null;
}
