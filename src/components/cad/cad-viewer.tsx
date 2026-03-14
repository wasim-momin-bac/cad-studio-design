"use client";

import { useMemo } from "react";
import { useCadStore } from "@/store/cad-store";
import type { PartModel } from "@/types/cad";

function shapeLabel(part: PartModel) {
  if (part.type === "cube") return `W:${part.parameters.width ?? 1} H:${part.parameters.height ?? 1} D:${part.parameters.depth ?? 1}`;
  if (part.type === "sphere") return `R:${part.parameters.radius ?? 0.8}`;
  return `R:${part.parameters.radius ?? 0.5} H:${part.parameters.height ?? 1.2}`;
}

function isoTransform(part: PartModel) {
  const x = part.position.x * 60;
  const y = part.position.y * 50;
  const z = part.position.z * 40;
  return {
    left: `calc(50% + ${x - z}px)`,
    top: `calc(55% - ${y + z * 0.45}px)`,
  };
}

function shapeStyle(part: PartModel) {
  if (part.type === "cube") {
    const w = (part.parameters.width ?? 1) * 42;
    const h = (part.parameters.height ?? 1) * 42;
    return { width: `${w}px`, height: `${h}px`, borderRadius: "8px" };
  }

  if (part.type === "sphere") {
    const size = (part.parameters.radius ?? 0.8) * 72;
    return { width: `${size}px`, height: `${size}px`, borderRadius: "999px" };
  }

  return {
    width: `${(part.parameters.radius ?? 0.5) * 88}px`,
    height: `${(part.parameters.height ?? 1.2) * 52}px`,
    borderRadius: "999px / 26px",
  };
}

export function CADViewer() {
  const { parts, selectedPartId, selectPart } = useCadStore();

  const sortedParts = useMemo(
    () => [...parts].sort((a, b) => a.position.z - b.position.z || a.position.y - b.position.y),
    [parts],
  );

  return (
    <div className="relative h-[56vh] min-h-[360px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,#bae6fd_0,transparent_30%),radial-gradient(circle_at_90%_10%,#c7d2fe_0,transparent_22%)]" />
      <div className="absolute inset-x-0 bottom-4 mx-auto h-5/12 w-[92%] rounded-[50%] bg-slate-200/70 blur-sm" />
      <div className="absolute inset-0">
        {sortedParts.map((part) => {
          const selected = selectedPartId === part.id;
          return (
            <button
              key={part.id}
              type="button"
              onClick={() => selectPart(part.id)}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-left"
              style={isoTransform(part)}
            >
              <div
                className={`relative border-2 transition ${selected ? "border-amber-500 bg-amber-300/40" : "border-slate-700 bg-slate-800/30"}`}
                style={shapeStyle(part)}
              >
                <div className="absolute inset-0 rounded-[inherit] bg-gradient-to-br from-white/35 via-transparent to-slate-900/20" />
              </div>
              <div className="mt-1 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 shadow">
                {part.name} | {shapeLabel(part)}
              </div>
            </button>
          );
        })}
      </div>
      {parts.length === 0 ? (
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-slate-500">
          No parts yet. Add cube, sphere, or cylinder to start modeling.
        </div>
      ) : null}
    </div>
  );
}
