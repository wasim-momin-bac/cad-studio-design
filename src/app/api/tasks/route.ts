import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { logProjectActivity } from "@/lib/api/activity-log";
import { requireProjectPermission } from "@/lib/api/project-access";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  const supabase = getSupabaseServiceClient();
  if (!supabase) return NextResponse.json({ tasks: [] }, { status: 200 });

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  if (!projectId) return NextResponse.json({ error: "projectId is required." }, { status: 400 });

  const role = await requireProjectPermission(supabase, projectId, auth.userId, "view");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { data, error } = await supabase.from("tasks").select("*").eq("project_id", projectId).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ tasks: data }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  const supabase = getSupabaseServiceClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured." }, { status: 500 });

  const body = (await request.json()) as {
    projectId: string;
    title: string;
    description?: string;
    assigneeId?: string;
    milestoneId?: string;
    dueDate?: string;
  };

  const role = await requireProjectPermission(supabase, body.projectId, auth.userId, "edit");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      project_id: body.projectId,
      milestone_id: body.milestoneId ?? null,
      title: body.title,
      description: body.description ?? "",
      assignee_id: body.assigneeId ?? null,
      due_date: body.dueDate ?? null,
      created_by: auth.userId,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logProjectActivity(supabase, body.projectId, auth.userId, "task_created", {
    taskId: data.id,
    title: data.title,
  });

  return NextResponse.json({ task: data }, { status: 201 });
}
