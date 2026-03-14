import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { requireProjectPermission } from "@/lib/api/project-access";
import { runFeaPlaceholder, type FeaJobInput } from "@/lib/simulation/feaEngine";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";
import type { SimulationType } from "@/types/platform";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) return NextResponse.json({ simulations: [] }, { status: 200 });

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  if (!projectId) return NextResponse.json({ error: "projectId is required." }, { status: 400 });

  const role = await requireProjectPermission(supabase, projectId, auth.userId, "view");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { data, error } = await supabase
    .from("simulations")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ simulations: data }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured." }, { status: 500 });

  const body = (await request.json()) as {
    projectId: string;
    modelId?: string;
    simulationType: SimulationType;
    input: FeaJobInput;
  };

  const role = await requireProjectPermission(supabase, body.projectId, auth.userId, "edit");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const result = runFeaPlaceholder(body.input);
  const { data, error } = await supabase
    .from("simulations")
    .insert({
      project_id: body.projectId,
      model_id: body.modelId ?? null,
      simulation_type: body.simulationType,
      input_json: body.input,
      result_json: result,
      status: "completed",
      created_by: auth.userId,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ simulation: data, result }, { status: 201 });
}
