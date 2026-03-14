import type { Point2D } from "@/lib/drawing-engine/projection";

export interface Annotation {
  id: string;
  text: string;
  target: Point2D;
  note: Point2D;
}

export function buildLeaderLine(annotation: Annotation) {
  return {
    x1: annotation.target.x,
    y1: annotation.target.y,
    x2: annotation.note.x,
    y2: annotation.note.y,
  };
}

export function buildAnnotationText(annotation: Annotation) {
  return {
    text: annotation.text,
    x: annotation.note.x + 6,
    y: annotation.note.y - 6,
  };
}
