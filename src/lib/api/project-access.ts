import type { SupabaseClient } from "@supabase/supabase-js";
import { canRole } from "@/lib/auth/rbac";
import type { AppRole, Permission } from "@/types/platform";

export async function resolveProjectRole(
  supabase: SupabaseClient,
  projectId: string,
  userId: string,
): Promise<AppRole | null> {
  const { data: projectOwner } = await supabase
    .from("projects")
    .select("owner_id")
    .eq("id", projectId)
    .maybeSingle<{ owner_id: string }>();
  if (projectOwner?.owner_id === userId) return "admin";

  const { data: membership } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle<{ role: AppRole }>();
  return membership?.role ?? null;
}

export async function requireProjectPermission(
  supabase: SupabaseClient,
  projectId: string,
  userId: string,
  permission: Permission,
) {
  const role = await resolveProjectRole(supabase, projectId, userId);
  if (!role) return null;
  return canRole(role, permission) ? role : null;
}
