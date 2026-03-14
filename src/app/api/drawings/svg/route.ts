import { NextResponse } from "next/server";
import { buildAllViews, buildSvgForView } from "@/lib/cad/drawings";
import type { DrawingView, PartModel } from "@/types/cad";

export async function POST(request: Request) {
  const body = (await request.json()) as { parts: PartModel[]; view?: DrawingView };
  const parts = body.parts ?? [];

  if (body.view) {
    const svg = buildSvgForView(parts, body.view);
    return new NextResponse(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml",
        "Content-Disposition": `attachment; filename="${body.view}-view.svg"`,
      },
    });
  }

  const drawings = buildAllViews(parts);
  return NextResponse.json({ drawings }, { status: 200 });
}
