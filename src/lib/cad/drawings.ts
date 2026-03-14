import { jsPDF } from "jspdf";
import type { DrawingView, PartModel } from "@/types/cad";

type Point2D = { x: number; y: number };

type DrawingPrimitive =
  | { type: "line"; start: Point2D; end: Point2D }
  | { type: "rect"; origin: Point2D; width: number; height: number }
  | { type: "circle"; center: Point2D; radius: number };

const VIEW_ORDER: DrawingView[] = ["front", "top", "side", "isometric"];

function projectPoint({ x, y, z }: { x: number; y: number; z: number }, view: DrawingView): Point2D {
  if (view === "front") return { x, y };
  if (view === "top") return { x, y: z };
  if (view === "side") return { x: z, y };
  return { x: (x - z) * 0.85, y: y + (x + z) * 0.3 };
}

function cubePrimitives(part: PartModel, view: DrawingView): DrawingPrimitive[] {
  const width = part.parameters.width ?? 1;
  const height = part.parameters.height ?? 1;
  const depth = part.parameters.depth ?? 1;

  const dims =
    view === "top"
      ? { w: width, h: depth }
      : view === "side"
        ? { w: depth, h: height }
        : { w: width, h: height };

  const center = projectPoint(part.position, view);
  return [
    {
      type: "rect",
      origin: { x: center.x - dims.w / 2, y: center.y - dims.h / 2 },
      width: dims.w,
      height: dims.h,
    },
  ];
}

function spherePrimitives(part: PartModel, view: DrawingView): DrawingPrimitive[] {
  const radius = part.parameters.radius ?? 0.8;
  return [{ type: "circle", center: projectPoint(part.position, view), radius }];
}

function cylinderPrimitives(part: PartModel, view: DrawingView): DrawingPrimitive[] {
  const radius = part.parameters.radius ?? 0.5;
  const height = part.parameters.height ?? 1.2;
  const center = projectPoint(part.position, view);

  if (view === "top") {
    return [{ type: "circle", center, radius }];
  }

  if (view === "isometric") {
    return [
      { type: "rect", origin: { x: center.x - radius, y: center.y - height / 2 }, width: radius * 2, height },
      { type: "circle", center: { x: center.x, y: center.y - height / 2 }, radius },
      { type: "circle", center: { x: center.x, y: center.y + height / 2 }, radius },
    ];
  }

  return [
    { type: "rect", origin: { x: center.x - radius, y: center.y - height / 2 }, width: radius * 2, height },
  ];
}

function primitivesForPart(part: PartModel, view: DrawingView): DrawingPrimitive[] {
  if (part.type === "cube") return cubePrimitives(part, view);
  if (part.type === "sphere") return spherePrimitives(part, view);
  return cylinderPrimitives(part, view);
}

function renderPrimitivesSvg(primitives: DrawingPrimitive[], scale = 70, offset = 160) {
  return primitives
    .map((shape) => {
      if (shape.type === "line") {
        const x1 = shape.start.x * scale + offset;
        const y1 = -shape.start.y * scale + offset;
        const x2 = shape.end.x * scale + offset;
        const y2 = -shape.end.y * scale + offset;
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#13204a" stroke-width="2"/>`;
      }

      if (shape.type === "rect") {
        const x = shape.origin.x * scale + offset;
        const y = -shape.origin.y * scale + offset - shape.height * scale;
        const width = shape.width * scale;
        const height = shape.height * scale;
        return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="none" stroke="#13204a" stroke-width="2"/>`;
      }

      const cx = shape.center.x * scale + offset;
      const cy = -shape.center.y * scale + offset;
      const r = shape.radius * scale;
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#13204a" stroke-width="2"/>`;
    })
    .join("");
}

export function buildSvgForView(parts: PartModel[], view: DrawingView) {
  const primitives = parts.flatMap((part) => primitivesForPart(part, view));
  const body = renderPrimitivesSvg(primitives);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
  <rect x="0" y="0" width="320" height="320" fill="#f8fafc"/>
  <text x="16" y="24" fill="#1e293b" font-size="16" font-family="Verdana, sans-serif">${view.toUpperCase()} VIEW</text>
  ${body}
</svg>`;
}

export function buildAllViews(parts: PartModel[]) {
  return VIEW_ORDER.map((view) => ({
    view,
    svg: buildSvgForView(parts, view),
  }));
}

export function exportDrawingsPdf(parts: PartModel[]) {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = 595;
  const pageHeight = 842;
  const scale = 55;
  const offsetX = 130;
  const offsetY = 220;

  VIEW_ORDER.forEach((view, index) => {
    if (index > 0) pdf.addPage();
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(18);
    pdf.text(`${view.toUpperCase()} VIEW`, 40, 50);
    pdf.setDrawColor(19, 32, 74);
    pdf.setLineWidth(1.3);
    pdf.rect(30, 70, pageWidth - 60, pageHeight - 120);

    const primitives = parts.flatMap((part) => primitivesForPart(part, view));
    for (const shape of primitives) {
      if (shape.type === "line") {
        const x1 = shape.start.x * scale + offsetX;
        const y1 = -shape.start.y * scale + offsetY;
        const x2 = shape.end.x * scale + offsetX;
        const y2 = -shape.end.y * scale + offsetY;
        pdf.line(x1, y1, x2, y2);
      } else if (shape.type === "rect") {
        const x = shape.origin.x * scale + offsetX;
        const y = -shape.origin.y * scale + offsetY - shape.height * scale;
        pdf.rect(x, y, shape.width * scale, shape.height * scale);
      } else {
        const cx = shape.center.x * scale + offsetX;
        const cy = -shape.center.y * scale + offsetY;
        pdf.circle(cx, cy, shape.radius * scale);
      }
    }
  });

  pdf.save("technical-drawings.pdf");
}
