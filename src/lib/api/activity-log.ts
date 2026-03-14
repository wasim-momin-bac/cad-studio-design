import type { SupabaseClient } from "@supabase/supabase-js";

export async function logProjectActivity(
  supabase: SupabaseClient,
  projectId: string,
  actorId: string,
  eventType: string,
  payload: Record<string, unknown> = {},
) {
  await supabase.from("activity_logs").insert({
    project_id: projectId,
    actor_id: actorId,
    event_type: eventType,
    payload,
  });
}
