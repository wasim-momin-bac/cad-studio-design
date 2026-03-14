import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { canRole } from "@/lib/auth/rbac";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";
import type { AppRole, Permission } from "@/types/platform";

interface ProjectRow {
  id: string;
  name: string;
}

interface MembershipRow {
  project_id: string;
  role: AppRole;
  projects?: ProjectRow | null;
}

const permissions: Permission[] = ["view", "comment", "edit", "export"];

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ permissions: [] }, { status: 200 });
  }

  const { data: ownedRows, error: ownedError } = await supabase
    .from("projects")
    .select("id,name")
    .eq("owner_id", auth.userId)
    .order("created_at", { ascending: false });
  if (ownedError) return NextResponse.json({ error: ownedError.message }, { status: 500 });

  const { data: memberRows, error: memberError } = await supabase
    .from("project_members")
    .select("project_id,role,projects:project_id(id,name)")
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false })
    .returns<MembershipRow[]>();
  if (memberError) return NextResponse.json({ error: memberError.message }, { status: 500 });

  const roleByProject = new Map<string, { projectId: string; projectName: string; role: AppRole }>();

  for (const row of memberRows ?? []) {
    if (!row.projects) continue;
    roleByProject.set(row.project_id, {
      projectId: row.project_id,
      projectName: row.projects.name,
      role: row.role,
    });
  }

  for (const owned of (ownedRows ?? []) as ProjectRow[]) {
    roleByProject.set(owned.id, {
      projectId: owned.id,
      projectName: owned.name,
      role: "admin",
    });
  }

  const result = [...roleByProject.values()].map((entry) => ({
    ...entry,
    permissions: permissions.filter((permission) => canRole(entry.role, permission)),
  }));

  return NextResponse.json({ permissions: result }, { status: 200 });
}
