import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const wsBase = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:4001";
  return NextResponse.json(
    {
      wsUrl: `${wsBase}/collab?userId=${auth.userId}`,
      userId: auth.userId,
    },
    { status: 200 },
  );
}
