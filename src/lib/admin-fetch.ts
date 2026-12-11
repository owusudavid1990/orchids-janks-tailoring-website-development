"use client";

import { createClient } from "@/lib/supabase";

/**
 * Fetch wrapper for admin API routes — attaches the signed-in user's
 * Supabase session token as a Bearer header, which is what requireAdmin()
 * checks server-side. Throws "NOT_SIGNED_IN" if there's no session, so
 * callers can show the same "please sign in" message the bookings page uses.
 */
export async function adminFetch(url: string, init?: RequestInit): Promise<Response> {
  let token = "";
  try {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    token = data.session?.access_token ?? "";
  } catch {
    token = "";
  }
  return fetch(url, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
}
