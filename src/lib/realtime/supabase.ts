"use client";

import { supabaseClient } from "@/lib/supabase/client";

export function createRealtimeChannel(name: string) {
  if (!supabaseClient) return null;
  return supabaseClient.channel(name, {
    config: {
      broadcast: { self: false },
    },
  });
}
