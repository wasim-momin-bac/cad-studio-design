import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { requireProjectPermission } from "@/lib/api/project-access";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ assemblies: [], message: "Missing Supabase server env vars." }, { status: 200 });
  }

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");

  let query = supabase.from("assemblies").select("*").order("created_at", { ascending: false });
  if (projectId) {
    const role = await requireProjectPermission(supabase, projectId, auth.userId, "view");
    if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    query = query.eq("project_id", projectId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ assemblies: data }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: "Missing Supabase server env vars." }, { status: 500 });
  }

  const body = (await request.json()) as {
    projectId: string;
    name: string;
    assemblyJson?: Record<string, unknown>;
  };

  const role = await requireProjectPermission(supabase, body.projectId, auth.userId, "edit");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { data, error } = await supabase
    .from("assemblies")
    .insert({
      project_id: body.projectId,
      name: body.name,
      assembly_json: body.assemblyJson ?? {},
      created_by: auth.userId,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ assembly: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: "Missing Supabase server env vars." }, { status: 500 });
  }

  const body = (await request.json()) as {
    assemblyId?: string;
    name?: string;
    assemblyJson?: Record<string, unknown>;
  };
  if (!body.assemblyId) {
    return NextResponse.json({ error: "assemblyId is required." }, { status: 400 });
  }

  const { data: row, error: rowError } = await supabase
    .from("assemblies")
    .select("id,project_id")
    .eq("id", body.assemblyId)
    .single<{ id: string; project_id: string }>();
  if (rowError) return NextResponse.json({ error: rowError.message }, { status: 400 });

  const role = await requireProjectPermission(supabase, row.project_id, auth.userId, "edit");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const patch: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim();
  if (body.assemblyJson) patch.assembly_json = body.assemblyJson;
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "No fields to update." }, { status: 400 });
  }

  const { data, error } = await supabase.from("assemblies").update(patch).eq("id", body.assemblyId).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ assembly: data }, { status: 200 });
}
