import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { requireProjectPermission } from "@/lib/api/project-access";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ models: [], message: "Missing Supabase server env vars." }, { status: 200 });
  }

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");

  let query = supabase.from("models").select("*").order("created_at", { ascending: false });
  if (projectId) {
    const role = await requireProjectPermission(supabase, projectId, auth.userId, "view");
    if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    query = query.eq("project_id", projectId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ models: data }, { status: 200 });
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
    modelJson?: Record<string, unknown>;
    parameters: Record<string, unknown>;
  };

  const role = await requireProjectPermission(supabase, body.projectId, auth.userId, "edit");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { data, error } = await supabase
    .from("models")
    .insert({
      project_id: body.projectId,
      name: body.name,
      model_json: body.modelJson ?? {},
      parameters: body.parameters ?? {},
      created_by: auth.userId,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ model: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: "Missing Supabase server env vars." }, { status: 500 });
  }

  const body = (await request.json()) as {
    modelId?: string;
    name?: string;
    modelJson?: Record<string, unknown>;
    parameters?: Record<string, unknown>;
  };
  if (!body.modelId) {
    return NextResponse.json({ error: "modelId is required." }, { status: 400 });
  }

  const { data: modelRow, error: modelError } = await supabase
    .from("models")
    .select("id,project_id")
    .eq("id", body.modelId)
    .single<{ id: string; project_id: string }>();
  if (modelError) return NextResponse.json({ error: modelError.message }, { status: 400 });

  const role = await requireProjectPermission(supabase, modelRow.project_id, auth.userId, "edit");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const patch: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim();
  if (body.modelJson) patch.model_json = body.modelJson;
  if (body.parameters) patch.parameters = body.parameters;
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "No fields to update." }, { status: 400 });
  }

  const { data, error } = await supabase.from("models").update(patch).eq("id", body.modelId).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ model: data }, { status: 200 });
}
