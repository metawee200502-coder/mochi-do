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
  const {
    data: { user },
  } = await supabase.auth.getUser();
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
