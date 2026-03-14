"use client";

import { useMemo } from "react";
import { generateGCode } from "@/lib/cam/toolpathEngine";

export function ToolpathViewer() {
  const sampleGcode = useMemo(
    () =>
      generateGCode({
        machineType: "milling",
        feedRate: 900,
        spindleRpm: 12000,
        depth: 2,
        path2d: [
          [0, 0],
          [20, 0],
          [20, 20],
          [0, 20],
          [0, 0],
        ],
      }),
    [],
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900">Toolpath Viewer</h3>
      <p className="mt-1 text-xs text-slate-500">CNC output (milling, turning, 3D printing).</p>
      <pre className="mt-3 max-h-40 overflow-auto rounded-md bg-slate-950 p-3 text-[11px] text-green-300">{sampleGcode}</pre>
    </section>
  );
}
