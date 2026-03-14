import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { logProjectActivity } from "@/lib/api/activity-log";
import { requireProjectPermission } from "@/lib/api/project-access";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  const supabase = getSupabaseServiceClient();
  if (!supabase) return NextResponse.json({ comments: [] }, { status: 200 });

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  if (!projectId) return NextResponse.json({ error: "projectId is required." }, { status: 400 });

  const role = await requireProjectPermission(supabase, projectId, auth.userId, "comment");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { data, error } = await supabase
    .from("comments")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ comments: data }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  const supabase = getSupabaseServiceClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured." }, { status: 500 });

  const body = (await request.json()) as {
    projectId: string;
    modelId?: string;
    taskId?: string;
    body: string;
  };

  const role = await requireProjectPermission(supabase, body.projectId, auth.userId, "comment");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { data, error } = await supabase
    .from("comments")
    .insert({
      project_id: body.projectId,
      model_id: body.modelId ?? null,
      task_id: body.taskId ?? null,
      author_id: auth.userId,
      body: body.body,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logProjectActivity(supabase, body.projectId, auth.userId, "comment_created", {
    commentId: data.id,
  });

  return NextResponse.json({ comment: data }, { status: 201 });
}
