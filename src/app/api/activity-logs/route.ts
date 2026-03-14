import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { requireProjectPermission } from "@/lib/api/project-access";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ activityLogs: [], message: "Missing Supabase server env vars." }, { status: 200 });
  }

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  if (!projectId) {
    return NextResponse.json({ error: "projectId is required." }, { status: 400 });
  }

  const role = await requireProjectPermission(supabase, projectId, auth.userId, "view");
  if (!role) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { data, error } = await supabase
    .from("activity_logs")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ activityLogs: data ?? [] }, { status: 200 });
}
