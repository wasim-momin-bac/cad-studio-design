import { BufferGeometry } from "three";

export type DrawingViewName = "front" | "top" | "side" | "isometric";
export type ScaleRatio = "1:1" | "1:2" | "1:5" | "1:10";

export interface Point2D {
  x: number;
  y: number;
}

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface ProjectedView {
  view: DrawingViewName;
  points: Point2D[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

export interface GeometryLike {
  attributes: {
    position: {
      array: ArrayLike<number>;
      count?: number;
      itemSize?: number;
    };
  };
}

function geometryToVertices(geometry: GeometryLike): Point3D[] {
  const array = geometry.attributes.position.array;
  const points: Point3D[] = [];
  for (let i = 0; i < array.length; i += 3) {
    points.push({
      x: Number(array[i]),
      y: Number(array[i + 1]),
      z: Number(array[i + 2]),
    });
  }
  return points;
}

export function getVerticesFromGeometry(geometry: GeometryLike | BufferGeometry): Point3D[] {
  if (geometry instanceof BufferGeometry) {
    return geometryToVertices({
      attributes: {
        position: {
          array: geometry.attributes.position.array,
          count: geometry.attributes.position.count,
          itemSize: geometry.attributes.position.itemSize,
        },
      },
    });
  }
  return geometryToVertices(geometry);
}

function projectPointTo2D(point: Point3D, view: DrawingViewName): Point2D {
  if (view === "front") return { x: point.x, y: point.y };
  if (view === "top") return { x: point.x, y: point.z };
  if (view === "side") return { x: point.z, y: point.y };

  const angle = Math.PI / 6;
  return {
    x: (point.x - point.z) * Math.cos(angle),
    y: point.y + (point.x + point.z) * Math.sin(angle) * 0.5,
  };
}

function boundsFromPoints(points: Point2D[]) {
  const minX = Math.min(...points.map((point) => point.x));
  const maxX = Math.max(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxY = Math.max(...points.map((point) => point.y));
  return { minX, minY, maxX, maxY };
}

function projectView(geometry: GeometryLike | BufferGeometry, view: DrawingViewName): ProjectedView {
  const vertices = getVerticesFromGeometry(geometry);
  const points = vertices.map((vertex) => projectPointTo2D(vertex, view));
  return {
    view,
    points,
    bounds: boundsFromPoints(points),
  };
}

export function projectFrontView(geometry: GeometryLike | BufferGeometry) {
  return projectView(geometry, "front");
}

export function projectTopView(geometry: GeometryLike | BufferGeometry) {
  return projectView(geometry, "top");
}

export function projectSideView(geometry: GeometryLike | BufferGeometry) {
  return projectView(geometry, "side");
}

export function projectIsometricView(geometry: GeometryLike | BufferGeometry) {
  return projectView(geometry, "isometric");
}

export function scaleFactorFromRatio(scale: ScaleRatio) {
  if (scale === "1:1") return 1;
  if (scale === "1:2") return 0.5;
  if (scale === "1:5") return 0.2;
  return 0.1;
}
