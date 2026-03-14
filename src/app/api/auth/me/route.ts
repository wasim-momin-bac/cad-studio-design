import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) return NextResponse.json({ user: { id: auth.userId } }, { status: 200 });

  const { data } = await supabase.from("users").select("id,email,full_name").eq("id", auth.userId).maybeSingle();
  return NextResponse.json({ user: data ?? { id: auth.userId } }, { status: 200 });
}
