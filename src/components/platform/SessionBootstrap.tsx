"use client";

import { useEffect } from "react";
import { supabaseClient } from "@/lib/supabase/client";
import { syncCurrentUserProfile } from "@/lib/api/client";

export function SessionBootstrap() {
  useEffect(() => {
    let active = true;

    const run = async () => {
      if (!supabaseClient) return;

      const { data } = await supabaseClient.auth.getSession();
      const session = data.session;
      if (!session?.user?.id) return;

      const cacheKey = `profile-synced:${session.user.id}`;
      if (typeof window !== "undefined" && window.sessionStorage.getItem(cacheKey) === "1") {
        return;
      }

      try {
        await syncCurrentUserProfile();
        if (active && typeof window !== "undefined") {
          window.sessionStorage.setItem(cacheKey, "1");
        }
      } catch {
        // Non-blocking; protected APIs will still return explicit errors if auth/profile setup fails.
      }
    };

    void run();

    return () => {
      active = false;
    };
  }, []);

  return null;
}
