"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/data/database.types";
import { supabaseAnonKey, supabaseUrl } from "./env";

let client: ReturnType<typeof createBrowserClient<Database>> | undefined;

/** Browser Supabase client (one per tab). Used for Realtime subscriptions. */
export function getBrowserClient() {
  client ??= createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
  return client;
}
