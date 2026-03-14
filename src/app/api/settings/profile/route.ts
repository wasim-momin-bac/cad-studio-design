import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";

interface UserProfileRow {
  id: string;
  email: string | null;
  full_name: string | null;
}

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ profile: { id: auth.userId, email: null, fullName: "" } }, { status: 200 });
  }

  const { data: row } = await supabase
    .from("users")
    .select("id,email,full_name")
    .eq("id", auth.userId)
    .maybeSingle<UserProfileRow>();

  if (row) {
    return NextResponse.json(
      {
        profile: {
          id: row.id,
          email: row.email,
          fullName: row.full_name ?? "",
        },
      },
      { status: 200 },
    );
  }

  const { data: authUser } = await supabase.auth.admin.getUserById(auth.userId);
  return NextResponse.json(
    {
      profile: {
        id: auth.userId,
        email: authUser.user?.email ?? null,
        fullName: typeof authUser.user?.user_metadata?.full_name === "string" ? authUser.user.user_metadata.full_name : "",
      },
    },
    { status: 200 },
  );
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: "Missing Supabase server env vars." }, { status: 500 });
  }

  const body = (await request.json()) as { fullName?: string };
  const fullName = (body.fullName ?? "").trim();
  if (!fullName) {
    return NextResponse.json({ error: "fullName is required." }, { status: 400 });
  }
  if (fullName.length > 120) {
    return NextResponse.json({ error: "fullName must be <= 120 characters." }, { status: 400 });
  }

  const { data: authUser, error: authUserError } = await supabase.auth.admin.getUserById(auth.userId);
  if (authUserError || !authUser.user) {
    return NextResponse.json({ error: authUserError?.message ?? "Unable to load auth user." }, { status: 400 });
  }

  const payload: UserProfileRow = {
    id: auth.userId,
    email: authUser.user.email ?? null,
    full_name: fullName,
  };

  const { data, error } = await supabase
    .from("users")
    .upsert(payload, { onConflict: "id" })
    .select("id,email,full_name")
    .single<UserProfileRow>();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(
    {
      profile: {
        id: data.id,
        email: data.email,
        fullName: data.full_name ?? "",
      },
    },
    { status: 200 },
  );
}
