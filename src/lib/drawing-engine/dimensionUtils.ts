import type { Point2D } from "@/lib/drawing-engine/projection";

export interface DimensionInput {
  start: Point2D;
  end: Point2D;
  offset: number;
  text?: string;
}

function length(start: Point2D, end: Point2D) {
  return Math.hypot(end.x - start.x, end.y - start.y);
}

function unitNormal(start: Point2D, end: Point2D) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: -dy / len, y: dx / len };
}

export function buildDimensionElements(input: DimensionInput) {
  const normal = unitNormal(input.start, input.end);
  const s = { x: input.start.x + normal.x * input.offset, y: input.start.y + normal.y * input.offset };
  const e = { x: input.end.x + normal.x * input.offset, y: input.end.y + normal.y * input.offset };
  const label = input.text ?? length(input.start, input.end).toFixed(2);
  const mid = { x: (s.x + e.x) / 2, y: (s.y + e.y) / 2 };

  const arrow = 6;
  const ux = (e.x - s.x) / (Math.hypot(e.x - s.x, e.y - s.y) || 1);
  const uy = (e.y - s.y) / (Math.hypot(e.x - s.x, e.y - s.y) || 1);

  const a1 = `${s.x},${s.y} ${s.x + ux * arrow - uy * (arrow * 0.5)},${s.y + uy * arrow + ux * (arrow * 0.5)} ${s.x + ux * arrow + uy * (arrow * 0.5)},${s.y + uy * arrow - ux * (arrow * 0.5)}`;
  const a2 = `${e.x},${e.y} ${e.x - ux * arrow - uy * (arrow * 0.5)},${e.y - uy * arrow + ux * (arrow * 0.5)} ${e.x - ux * arrow + uy * (arrow * 0.5)},${e.y - uy * arrow - ux * (arrow * 0.5)}`;

  return {
    extensionLine1: { x1: input.start.x, y1: input.start.y, x2: s.x, y2: s.y },
    extensionLine2: { x1: input.end.x, y1: input.end.y, x2: e.x, y2: e.y },
    dimensionLine: { x1: s.x, y1: s.y, x2: e.x, y2: e.y },
    arrowHead1: a1,
    arrowHead2: a2,
    label: { text: label, x: mid.x, y: mid.y - 4 },
  };
}
