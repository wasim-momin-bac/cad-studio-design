"use client";

import { supabaseClient } from "@/lib/supabase/client";

export async function getAccessToken() {
  if (!supabaseClient) return null;
  const { data } = await supabaseClient.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function authorizedFetch(input: string, init?: RequestInit) {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Please login again.");
  }

  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(input, { ...init, headers });
}

export async function syncCurrentUserProfile(fullName?: string) {
  if (!supabaseClient) {
    throw new Error("Supabase env vars are missing or invalid.");
  }

  const body = typeof fullName === "string" && fullName.trim() ? { fullName: fullName.trim() } : {};
  const response = await authorizedFetch("/api/users", {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const json = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(json?.error ?? "Failed to sync user profile.");
  }

  return response.json() as Promise<{ user: { id: string; email: string | null; full_name: string | null } }>;
}
