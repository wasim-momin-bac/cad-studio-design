import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { requireProjectPermission } from "@/lib/api/project-access";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";
import type { ConstraintType } from "@/lib/cad/assemblyTypes";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ constraints: [], message: "Missing Supabase server env vars." }, { status: 200 });
  }

  const { searchParams } = new URL(request.url);
  const assemblyId = searchParams.get("assemblyId");
  if (!assemblyId) return NextResponse.json({ error: "assemblyId is required." }, { status: 400 });

  const { data: assembly, error: assemblyError } = await supabase
    .from("assemblies")
    .select("project_id")
    .eq("id", assemblyId)
    .single<{ project_id: string }>();
  if (assemblyError) return NextResponse.json({ error: assemblyError.message }, { status: 400 });

  const role = await requireProjectPermission(supabase, assembly.project_id, auth.userId, "view");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  let query = supabase.from("constraints").select("*").order("created_at", { ascending: false });
  query = query.eq("assembly_id", assemblyId);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ constraints: data }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: "Missing Supabase server env vars." }, { status: 500 });
  }

  const body = (await request.json()) as {
    assemblyId: string;
    constraintType: ConstraintType;
    partA: string;
    partB: string;
    axis?: "x" | "y" | "z";
    distance?: number;
    payload?: Record<string, unknown>;
  };

  const { data: assembly, error: assemblyError } = await supabase
    .from("assemblies")
    .select("project_id")
    .eq("id", body.assemblyId)
    .single<{ project_id: string }>();
  if (assemblyError) return NextResponse.json({ error: assemblyError.message }, { status: 400 });

  const role = await requireProjectPermission(supabase, assembly.project_id, auth.userId, "edit");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { data, error } = await supabase
    .from("constraints")
    .insert({
      assembly_id: body.assemblyId,
      constraint_type: body.constraintType,
      part_a: body.partA,
      part_b: body.partB,
      axis: body.axis ?? null,
      distance: body.distance ?? null,
      payload: body.payload ?? {},
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ constraint: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: "Missing Supabase server env vars." }, { status: 500 });
  }

  const body = (await request.json()) as {
    constraintId?: string;
    constraintType?: ConstraintType;
    axis?: "x" | "y" | "z";
    distance?: number;
    payload?: Record<string, unknown>;
  };
  if (!body.constraintId) return NextResponse.json({ error: "constraintId is required." }, { status: 400 });

  const { data: existing, error: existingError } = await supabase
    .from("constraints")
    .select("id,assembly_id")
    .eq("id", body.constraintId)
    .single<{ id: string; assembly_id: string }>();
  if (existingError) return NextResponse.json({ error: existingError.message }, { status: 400 });

  const { data: assembly, error: assemblyError } = await supabase
    .from("assemblies")
    .select("project_id")
    .eq("id", existing.assembly_id)
    .single<{ project_id: string }>();
  if (assemblyError) return NextResponse.json({ error: assemblyError.message }, { status: 400 });

  const role = await requireProjectPermission(supabase, assembly.project_id, auth.userId, "edit");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const patch: Record<string, unknown> = {};
  if (body.constraintType) patch.constraint_type = body.constraintType;
  if (body.axis) patch.axis = body.axis;
  if (typeof body.distance === "number") patch.distance = body.distance;
  if (body.payload) patch.payload = body.payload;
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "No fields to update." }, { status: 400 });

  const { data, error } = await supabase
    .from("constraints")
    .update(patch)
    .eq("id", body.constraintId)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ constraint: data }, { status: 200 });
}

export async function DELETE(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: "Missing Supabase server env vars." }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const constraintId = searchParams.get("constraintId");
  if (!constraintId) return NextResponse.json({ error: "constraintId is required." }, { status: 400 });

  const { data: existing, error: existingError } = await supabase
    .from("constraints")
    .select("id,assembly_id")
    .eq("id", constraintId)
    .single<{ id: string; assembly_id: string }>();
  if (existingError) return NextResponse.json({ error: existingError.message }, { status: 400 });

  const { data: assembly, error: assemblyError } = await supabase
    .from("assemblies")
    .select("project_id")
    .eq("id", existing.assembly_id)
    .single<{ project_id: string }>();
  if (assemblyError) return NextResponse.json({ error: assemblyError.message }, { status: 400 });

  const role = await requireProjectPermission(supabase, assembly.project_id, auth.userId, "edit");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { error } = await supabase.from("constraints").delete().eq("id", constraintId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true }, { status: 200 });
}
