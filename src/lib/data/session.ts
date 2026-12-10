import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Profile } from "@/lib/domain/types";
import { createClient } from "@/lib/supabase/server";
import { isTheme } from "@/styles/tokens";

/**
 * The signed-in user's profile. Cached per request, so layouts and pages can all call it.
 * Redirects to /login when nobody is signed in.
 */
export const requireProfile = cache(async (): Promise<Profile> => {
  const supabase = await createClient();
  // getClaims checks the token signature locally (no request to Supabase Auth when the project uses
  // asymmetric JWT keys); the middleware has already validated and refreshed the session.
  const { data: auth } = await supabase.auth.getClaims();
  const user = auth?.claims ? { id: auth.claims.sub, email: auth.claims.email } : null;
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("profiles")
    .select("id, nickname, avatar_color, avatar_url, timezone, locale, theme, onboarded")
    .eq("id", user.id)
    .single();
  if (error || !data) throw new Error("ไม่พบโปรไฟล์ของผู้ใช้");

  return {
    id: data.id,
    nickname: data.nickname,
    avatarColor: data.avatar_color,
    avatarUrl: data.avatar_url,
    email: user.email ?? "",
    timezone: data.timezone,
    locale: data.locale === "en" ? "en" : "th",
    theme: isTheme(data.theme) ? data.theme : "pink",
    onboarded: data.onboarded,
  };
});

/**
 * Whether the signed-in user may open /admin (listed in public.app_admins).
 * False if the admin migration has not been run yet. Cached per request.
 */
export const isAdmin = cache(async (): Promise<boolean> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_app_admin");
  return !error && data === true;
});

/** Records "last online" for the admin dashboard. Never breaks the page if it fails. */
export async function markSeen(): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.rpc("touch_last_seen");
  } catch {
    // Not important enough to fail a page load.
  }
}
