import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { requireProjectPermission } from "@/lib/api/project-access";
import { generateGCode } from "@/lib/cam/toolpathEngine";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";
import type { MachineType } from "@/types/platform";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) return NextResponse.json({ toolpaths: [] }, { status: 200 });

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  if (!projectId) return NextResponse.json({ error: "projectId is required." }, { status: 400 });

  const role = await requireProjectPermission(supabase, projectId, auth.userId, "view");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { data, error } = await supabase
    .from("toolpaths")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ toolpaths: data }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured." }, { status: 500 });

  const body = (await request.json()) as {
    projectId: string;
    modelId?: string;
    machineType: MachineType;
    feedRate: number;
    spindleRpm: number;
    depth: number;
    path2d: Array<[number, number]>;
  };

  const role = await requireProjectPermission(supabase, body.projectId, auth.userId, "edit");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const gcode = generateGCode({
    machineType: body.machineType,
    feedRate: body.feedRate,
    spindleRpm: body.spindleRpm,
    depth: body.depth,
    path2d: body.path2d,
  });

  const { data, error } = await supabase
    .from("toolpaths")
    .insert({
      project_id: body.projectId,
      model_id: body.modelId ?? null,
      machine_type: body.machineType,
      settings: {
        feedRate: body.feedRate,
        spindleRpm: body.spindleRpm,
        depth: body.depth,
      },
      gcode,
      created_by: auth.userId,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ toolpath: data, gcode }, { status: 201 });
}
