import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ user: null, message: "Missing Supabase server env vars." }, { status: 200 });
  }

  const { data, error } = await supabase.from("users").select("*").eq("id", auth.userId).maybeSingle();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ user: data }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "Missing Supabase server env vars." }, { status: 500 });
  }

  const body = (await request.json().catch(() => ({}))) as { fullName?: string };
  const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(auth.userId);
  if (authError || !authUser.user) {
    return NextResponse.json({ error: authError?.message ?? "Unable to load auth user." }, { status: 400 });
  }

  const fullNameFromMetadata =
    typeof authUser.user.user_metadata?.full_name === "string" ? authUser.user.user_metadata.full_name : null;
  const fullName = (body.fullName ?? "").trim() || fullNameFromMetadata;

  const { data, error } = await supabase
    .from("users")
    .upsert({
      id: auth.userId,
      email: authUser.user.email ?? "",
      full_name: fullName,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ user: data }, { status: 201 });
}
