import { buildAnnotationText, buildLeaderLine, type Annotation } from "@/lib/drawing-engine/annotationUtils";
import { buildDimensionElements } from "@/lib/drawing-engine/dimensionUtils";
import {
  projectFrontView,
  projectIsometricView,
  projectSideView,
  projectTopView,
  scaleFactorFromRatio,
  type DrawingViewName,
  type GeometryLike,
  type ProjectedView,
  type ScaleRatio,
} from "@/lib/drawing-engine/projection";
import type { BufferGeometry } from "three";

export interface TitleBlockData {
  modelName: string;
  drawingTitle: string;
  author: string;
  date: string;
  revision: string;
  scale: ScaleRatio;
}

interface SvgRenderOptions {
  width?: number;
  height?: number;
  scale?: ScaleRatio;
  annotations?: Annotation[];
  titleBlock: TitleBlockData;
}

function toViewPath(view: ProjectedView, width: number, height: number, scale: ScaleRatio) {
  const margin = 40;
  const drawingWidth = width - margin * 2;
  const drawingHeight = height - margin * 2 - 82;
  const modelWidth = Math.max(1e-6, view.bounds.maxX - view.bounds.minX);
  const modelHeight = Math.max(1e-6, view.bounds.maxY - view.bounds.minY);

  const viewScale = Math.min(drawingWidth / modelWidth, drawingHeight / modelHeight) * scaleFactorFromRatio(scale);
  const centerX = width / 2;
  const centerY = (height - 80) / 2;

  const transformed = view.points.map((point) => ({
    x: (point.x - (view.bounds.minX + view.bounds.maxX) / 2) * viewScale + centerX,
    y: centerY - (point.y - (view.bounds.minY + view.bounds.maxY) / 2) * viewScale,
  }));

  const hullPath = transformed.map((point, idx) => `${idx === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(" ");
  const closed = `${hullPath} Z`;

  const minX = Math.min(...transformed.map((point) => point.x));
  const maxX = Math.max(...transformed.map((point) => point.x));
  const minY = Math.min(...transformed.map((point) => point.y));
  const maxY = Math.max(...transformed.map((point) => point.y));

  return {
    path: closed,
    transformed,
    bounds: { minX, maxX, minY, maxY },
  };
}

function titleBlockSvg(width: number, height: number, titleBlock: TitleBlockData) {
  const y = height - 72;
  return `
    <g>
      <rect x="0" y="${y}" width="${width}" height="72" fill="#f8fafc" stroke="#334155" stroke-width="1" />
      <line x1="${width * 0.45}" y1="${y}" x2="${width * 0.45}" y2="${height}" stroke="#334155" stroke-width="1" />
      <line x1="${width * 0.72}" y1="${y}" x2="${width * 0.72}" y2="${height}" stroke="#334155" stroke-width="1" />
      <line x1="${width * 0.86}" y1="${y}" x2="${width * 0.86}" y2="${height}" stroke="#334155" stroke-width="1" />
      <line x1="${width * 0.45}" y1="${y + 36}" x2="${width}" y2="${y + 36}" stroke="#334155" stroke-width="1" />
      <text x="12" y="${y + 22}" font-size="13" font-weight="700" fill="#0f172a">${titleBlock.drawingTitle}</text>
      <text x="12" y="${y + 48}" font-size="12" fill="#334155">Model: ${titleBlock.modelName}</text>
      <text x="${width * 0.46}" y="${y + 22}" font-size="11" fill="#334155">Author: ${titleBlock.author}</text>
      <text x="${width * 0.46}" y="${y + 52}" font-size="11" fill="#334155">Date: ${titleBlock.date}</text>
      <text x="${width * 0.73}" y="${y + 22}" font-size="11" fill="#334155">Rev: ${titleBlock.revision}</text>
      <text x="${width * 0.73}" y="${y + 52}" font-size="11" fill="#334155">Scale: ${titleBlock.scale}</text>
      <text x="${width * 0.87}" y="${y + 22}" font-size="11" fill="#334155">Sheet</text>
      <text x="${width * 0.87}" y="${y + 52}" font-size="13" font-weight="700" fill="#0f172a">1 / 1</text>
    </g>
  `;
}

function renderSingleViewSvg(view: ProjectedView, viewName: DrawingViewName, options: SvgRenderOptions) {
  const width = options.width ?? 540;
  const height = options.height ?? 420;
  const scale = options.scale ?? "1:2";
  const viewShape = toViewPath(view, width, height, scale);

  const widthDim = buildDimensionElements({
    start: { x: viewShape.bounds.minX, y: viewShape.bounds.maxY },
    end: { x: viewShape.bounds.maxX, y: viewShape.bounds.maxY },
    offset: 24,
    text: `W ${(viewShape.bounds.maxX - viewShape.bounds.minX).toFixed(1)}`,
  });

  const heightDim = buildDimensionElements({
    start: { x: viewShape.bounds.maxX, y: viewShape.bounds.maxY },
    end: { x: viewShape.bounds.maxX, y: viewShape.bounds.minY },
    offset: 24,
    text: `H ${(viewShape.bounds.maxY - viewShape.bounds.minY).toFixed(1)}`,
  });

  const annotations = options.annotations ?? [];
  const annotationSvg = annotations
    .map((annotation) => {
      const leader = buildLeaderLine(annotation);
      const label = buildAnnotationText(annotation);
      return `
        <line x1="${leader.x1}" y1="${leader.y1}" x2="${leader.x2}" y2="${leader.y2}" stroke="#0f172a" stroke-dasharray="4 3" />
        <circle cx="${annotation.target.x}" cy="${annotation.target.y}" r="2.5" fill="#f97316" />
        <text x="${label.x}" y="${label.y}" font-size="11" fill="#1e293b">${label.text}</text>
      `;
    })
    .join("");

  const dimToSvg = (dimension: ReturnType<typeof buildDimensionElements>) => `
    <line x1="${dimension.extensionLine1.x1}" y1="${dimension.extensionLine1.y1}" x2="${dimension.extensionLine1.x2}" y2="${dimension.extensionLine1.y2}" stroke="#475569" stroke-width="1" />
    <line x1="${dimension.extensionLine2.x1}" y1="${dimension.extensionLine2.y1}" x2="${dimension.extensionLine2.x2}" y2="${dimension.extensionLine2.y2}" stroke="#475569" stroke-width="1" />
    <line x1="${dimension.dimensionLine.x1}" y1="${dimension.dimensionLine.y1}" x2="${dimension.dimensionLine.x2}" y2="${dimension.dimensionLine.y2}" stroke="#0f172a" stroke-width="1.2" />
    <polygon points="${dimension.arrowHead1}" fill="#0f172a" />
    <polygon points="${dimension.arrowHead2}" fill="#0f172a" />
    <text x="${dimension.label.x}" y="${dimension.label.y}" font-size="10" fill="#0f172a">${dimension.label.text}</text>
  `;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <pattern id="grid-${viewName}" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="${width}" height="${height}" fill="#ffffff" />
    <rect width="${width}" height="${height - 72}" fill="url(#grid-${viewName})" />
    <text x="16" y="24" font-size="14" font-weight="700" fill="#0f172a">${viewName.toUpperCase()} VIEW</text>
    <path d="${viewShape.path}" fill="none" stroke="#0f172a" stroke-width="1.5" />
    ${dimToSvg(widthDim)}
    ${dimToSvg(heightDim)}
    ${annotationSvg}
    ${titleBlockSvg(width, height, options.titleBlock)}
  </svg>`;
}

export function renderAllViewsSvg(
  geometry: GeometryLike | BufferGeometry,
  options: SvgRenderOptions,
): Record<DrawingViewName, string> {
  return {
    front: renderSingleViewSvg(projectFrontView(geometry), "front", options),
    top: renderSingleViewSvg(projectTopView(geometry), "top", options),
    side: renderSingleViewSvg(projectSideView(geometry), "side", options),
    isometric: renderSingleViewSvg(projectIsometricView(geometry), "isometric", options),
  };
}
