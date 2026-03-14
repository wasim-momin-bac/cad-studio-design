import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server-client";

export interface RequestAuth {
  userId: string;
  accessToken: string;
}

export function getBearerToken(request: Request) {
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  return auth.slice("Bearer ".length);
}

export async function requireAuth(request: Request): Promise<RequestAuth | NextResponse> {
  const accessToken = getBearerToken(request);
  if (!accessToken) {
    return NextResponse.json({ error: "Missing bearer token." }, { status: 401 });
  }

  const supabase = getSupabaseServerClient(accessToken);
  if (!supabase) {
    return NextResponse.json({ error: "Supabase environment is not configured." }, { status: 500 });
  }

  const { data, error } = await supabase.auth.getUser(accessToken);
  if (error || !data.user) {
    return NextResponse.json({ error: "Invalid token." }, { status: 401 });
  }

  return {
    userId: data.user.id,
    accessToken,
  };
}
