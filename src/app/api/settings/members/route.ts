import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { resolveProjectRole } from "@/lib/api/project-access";
import { canRole } from "@/lib/auth/rbac";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";
import type { AppRole } from "@/types/platform";

interface ProjectRow {
  id: string;
  name: string;
  owner_id: string;
}

interface MembershipWithProjectRow {
  project_id: string;
  role: AppRole;
  projects?: { id: string; name: string } | null;
}

interface ProjectMemberRow {
  project_id: string;
  user_id: string;
  role: AppRole;
  can_comment: boolean | null;
  can_export: boolean | null;
}

interface UserRow {
  id: string;
  email: string | null;
  full_name: string | null;
}

const roles: AppRole[] = ["admin", "engineer", "viewer"];

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ projects: [] }, { status: 200 });
  }

  const { data: owned, error: ownedError } = await supabase
    .from("projects")
    .select("id,name,owner_id")
    .eq("owner_id", auth.userId)
    .returns<ProjectRow[]>();
  if (ownedError) return NextResponse.json({ error: ownedError.message }, { status: 500 });

  const { data: adminMemberships, error: adminMembershipError } = await supabase
    .from("project_members")
    .select("project_id,role,projects:project_id(id,name)")
    .eq("user_id", auth.userId)
    .eq("role", "admin")
    .returns<MembershipWithProjectRow[]>();
  if (adminMembershipError) return NextResponse.json({ error: adminMembershipError.message }, { status: 500 });

  const projectById = new Map<string, { projectId: string; projectName: string; ownerId: string | null }>();

  for (const row of owned ?? []) {
    projectById.set(row.id, {
      projectId: row.id,
      projectName: row.name,
      ownerId: row.owner_id,
    });
  }

  for (const row of adminMemberships ?? []) {
    if (!row.projects) continue;
    if (!projectById.has(row.project_id)) {
      projectById.set(row.project_id, {
        projectId: row.projects.id,
        projectName: row.projects.name,
        ownerId: null,
      });
    }
  }

  const projectIds = [...projectById.keys()];
  if (projectIds.length === 0) {
    return NextResponse.json({ projects: [] }, { status: 200 });
  }

  const { data: ownerRows } = await supabase.from("projects").select("id,owner_id").in("id", projectIds).returns<Array<{ id: string; owner_id: string }>>();
  for (const row of ownerRows ?? []) {
    const project = projectById.get(row.id);
    if (project) project.ownerId = row.owner_id;
  }

  const { data: members, error: memberError } = await supabase
    .from("project_members")
    .select("project_id,user_id,role,can_comment,can_export")
    .in("project_id", projectIds)
    .returns<ProjectMemberRow[]>();
  if (memberError) return NextResponse.json({ error: memberError.message }, { status: 500 });

  const userIds = [...new Set((members ?? []).map((row) => row.user_id))];
  const usersById = new Map<string, UserRow>();
  if (userIds.length > 0) {
    const { data: users } = await supabase.from("users").select("id,email,full_name").in("id", userIds).returns<UserRow[]>();
    for (const user of users ?? []) {
      usersById.set(user.id, user);
    }
  }

  const projects = projectIds.map((projectId) => {
    const project = projectById.get(projectId)!;
    return {
      projectId,
      projectName: project.projectName,
      members: (members ?? [])
        .filter((row) => row.project_id === projectId)
        .map((row) => ({
          userId: row.user_id,
          role: row.role,
          canComment: Boolean(row.can_comment),
          canExport: Boolean(row.can_export),
          isOwner: project.ownerId === row.user_id,
          email: usersById.get(row.user_id)?.email ?? null,
          fullName: usersById.get(row.user_id)?.full_name ?? null,
        })),
    };
  });

  return NextResponse.json({ projects }, { status: 200 });
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: "Missing Supabase server env vars." }, { status: 500 });
  }

  const body = (await request.json()) as {
    projectId?: string;
    userId?: string;
    role?: AppRole;
  };

  if (!body.projectId || !body.userId || !body.role) {
    return NextResponse.json({ error: "projectId, userId, and role are required." }, { status: 400 });
  }
  if (!roles.includes(body.role)) {
    return NextResponse.json({ error: "Invalid role." }, { status: 400 });
  }

  const callerRole = await resolveProjectRole(supabase, body.projectId, auth.userId);
  if (callerRole !== "admin") {
    return NextResponse.json({ error: "Only admins can change member roles." }, { status: 403 });
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("owner_id")
    .eq("id", body.projectId)
    .single<{ owner_id: string }>();
  if (projectError) {
    return NextResponse.json({ error: projectError.message }, { status: 400 });
  }

  if (body.userId === project.owner_id && body.role !== "admin") {
    return NextResponse.json({ error: "Project owner role cannot be downgraded." }, { status: 400 });
  }

  if (body.userId === auth.userId && body.role !== "admin") {
    return NextResponse.json({ error: "You cannot remove your own admin access." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("project_members")
    .update({
      role: body.role,
      can_comment: canRole(body.role, "comment"),
      can_export: canRole(body.role, "export"),
    })
    .eq("project_id", body.projectId)
    .eq("user_id", body.userId)
    .select("project_id,user_id,role,can_comment,can_export")
    .maybeSingle<ProjectMemberRow>();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!data) {
    return NextResponse.json({ error: "Project member not found." }, { status: 404 });
  }

  return NextResponse.json(
    {
      member: {
        projectId: data.project_id,
        userId: data.user_id,
        role: data.role,
        canComment: Boolean(data.can_comment),
        canExport: Boolean(data.can_export),
      },
    },
    { status: 200 },
  );
}
