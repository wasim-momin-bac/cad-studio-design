import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { logProjectActivity } from "@/lib/api/activity-log";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ projects: [], message: "Missing Supabase server env vars." }, { status: 200 });
  }

  const { data: owned, error: ownedError } = await supabase
    .from("projects")
    .select("*")
    .eq("owner_id", auth.userId)
    .order("created_at", { ascending: false });
  if (ownedError) return NextResponse.json({ error: ownedError.message }, { status: 500 });

  const { data: memberships, error: memberError } = await supabase
    .from("project_members")
    .select("project_id")
    .eq("user_id", auth.userId);
  if (memberError) return NextResponse.json({ error: memberError.message }, { status: 500 });

  const membershipProjectIds = (memberships ?? []).map((m) => m.project_id).filter((id) => !(owned ?? []).some((p) => p.id === id));
  let memberProjects: unknown[] = [];
  if (membershipProjectIds.length > 0) {
    const { data, error } = await supabase.from("projects").select("*").in("id", membershipProjectIds);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    memberProjects = data ?? [];
  }

  return NextResponse.json({ projects: [...(owned ?? []), ...memberProjects] }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: "Missing Supabase server env vars." }, { status: 500 });
  }

  const body = (await request.json()) as { name: string; description?: string };
  const name = (body.name ?? "").trim();
  if (!name) {
    return NextResponse.json({ error: "name is required." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("projects")
    .insert({
      owner_id: auth.userId,
      name,
      description: body.description ?? "",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("project_members").insert({
    project_id: data.id,
    user_id: auth.userId,
    role: "admin",
    can_export: true,
    can_comment: true,
  });

  await logProjectActivity(supabase, data.id, auth.userId, "project_created", {
    name: data.name,
  });

  return NextResponse.json({ project: data }, { status: 201 });
}
