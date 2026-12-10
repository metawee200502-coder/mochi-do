import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/data/database.types";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./env";

/** Pages anyone can open without signing in. */
const PUBLIC_PATHS = [
  "/login",
  "/signup",
  "/reset-password",
  "/auth",
  "/welcome",
  "/setup",
  "/offline",
  "/invite",
  "/join",
  "/privacy",
  "/admin/login",
];

/** The admin app (/admin) is separate: it has its own sign-in page and never shows the welcome screens. */
const isAdminPath = (path: string) => path === "/admin" || path.startsWith("/admin/");

const isPublic = (path: string) => PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * Refreshes the Supabase session cookie on every request and guards private pages.
 * Signed-out visitors go to /login (or /welcome on first visit); signed-in visitors skip the auth pages.
 */
export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (!isSupabaseConfigured) {
    return path === "/setup" ? NextResponse.next() : NextResponse.redirect(new URL("/setup", request.url));
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  // Do not run code between createServerClient and getClaims(): it keeps the session in sync.
  // getClaims refreshes an expired session and verifies the JWT signature (locally with asymmetric keys).
  const { data: auth } = await supabase.auth.getClaims();
  const user = auth?.claims ?? null;

  if (!user && isAdminPath(path) && !isPublic(path)) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (user && path === "/admin/login") {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  if (!user && !isPublic(path)) {
    const url = request.nextUrl.clone();
    const seenWelcome = request.cookies.get("mochi_seen_welcome");
    url.pathname = seenWelcome ? "/login" : "/welcome";
    url.search = path === "/" ? "" : `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }

  if (user && (path === "/login" || path === "/signup" || path === "/welcome" || path === "/")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}
