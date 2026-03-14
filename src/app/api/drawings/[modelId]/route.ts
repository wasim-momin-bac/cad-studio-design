import { NextResponse } from "next/server";
import { loadModelGeometry } from "@/lib/drawing-engine/modelGeometry";
import { renderAllViewsSvg } from "@/lib/drawing-engine/svgRenderer";
import type { ScaleRatio } from "@/lib/drawing-engine/projection";

function normalizeScale(scale: string | null): ScaleRatio {
  if (scale === "1:1" || scale === "1:2" || scale === "1:5" || scale === "1:10") return scale;
  return "1:2";
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ modelId: string }> },
) {
  const { modelId } = await params;
  const { searchParams } = new URL(request.url);
  const scale = normalizeScale(searchParams.get("scale"));

  const { model, geometry } = await loadModelGeometry(modelId);
  const now = new Date();

  const views = renderAllViewsSvg(geometry, {
    scale,
    titleBlock: {
      modelName: model.name,
      drawingTitle: `${model.name} Technical Drawing`,
      author: "CAD System",
      date: now.toISOString().slice(0, 10),
      revision: "A",
      scale,
    },
    annotations: [
      {
        id: "note-1",
        text: "Reference edge",
        target: { x: 170, y: 170 },
        note: { x: 230, y: 130 },
      },
    ],
  });

  return NextResponse.json(
    {
      modelId,
      views,
      metadata: {
        modelName: model.name,
        scale,
        generatedAt: now.toISOString(),
      },
    },
    { status: 200 },
  );
}
