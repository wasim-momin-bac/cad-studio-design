"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import type { DrawingViewName, ScaleRatio } from "@/lib/drawing-engine/projection";

type DrawingResponse = {
  modelId: string;
  views: Record<DrawingViewName, string>;
  metadata: {
    modelName: string;
    scale: ScaleRatio;
    generatedAt: string;
  };
};

const viewOrder: DrawingViewName[] = ["front", "top", "side", "isometric"];
const scales: ScaleRatio[] = ["1:1", "1:2", "1:5", "1:10"];

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function DrawingViewer({ modelId }: { modelId: string }) {
  const [scale, setScale] = useState<ScaleRatio>("1:2");
  const [data, setData] = useState<DrawingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/drawings/${modelId}?scale=${scale}`);
        if (!response.ok) throw new Error("Failed to generate drawings");
        const json = (await response.json()) as DrawingResponse;
        if (!cancelled) setData(json);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [modelId, scale]);

  const drawingViews = useMemo(() => (data ? viewOrder.map((view) => ({ view, svg: data.views[view] })) : []), [data]);

  async function exportSvg() {
    const response = await fetch(`/api/drawings/${modelId}/export?format=svg&scale=${scale}`);
    if (!response.ok) return;
    const text = await response.text();
    downloadBlob(new Blob([text], { type: "image/svg+xml" }), `${modelId}-front.svg`);
  }

  async function exportPdf() {
    const response = await fetch(`/api/drawings/${modelId}/export?format=pdf&scale=${scale}`);
    if (!response.ok) return;
    const bytes = await response.arrayBuffer();
    downloadBlob(new Blob([bytes], { type: "application/pdf" }), `${modelId}-drawing.pdf`);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1400px] flex-col gap-4 px-4 py-6 md:px-6">
      <section className="rounded-xl border border-sky-200 bg-gradient-to-r from-slate-900 via-slate-800 to-cyan-900 p-5 text-slate-100">
        <h1 className="text-2xl font-semibold">Technical Drawings</h1>
        <p className="mt-1 text-sm text-slate-300">Model ID: {modelId}</p>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto]">
        <Card>
          <CardHeader>
            <CardTitle>Drawing Controls</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={scale} onChange={(event) => setScale(event.target.value as ScaleRatio)} className="w-24">
                {scales.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
              <Button variant="outline" onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))}>
                Zoom -
              </Button>
              <Button variant="outline" onClick={() => setZoom((z) => Math.min(3, z + 0.1))}>
                Zoom +
              </Button>
              <Button variant="outline" onClick={() => setPan((pos) => ({ ...pos, x: pos.x - 16 }))}>
                Pan Left
              </Button>
              <Button variant="outline" onClick={() => setPan((pos) => ({ ...pos, x: pos.x + 16 }))}>
                Pan Right
              </Button>
              <Button variant="outline" onClick={() => setPan((pos) => ({ ...pos, y: pos.y - 16 }))}>
                Pan Up
              </Button>
              <Button variant="outline" onClick={() => setPan((pos) => ({ ...pos, y: pos.y + 16 }))}>
                Pan Down
              </Button>
              <Button onClick={exportSvg}>Export SVG</Button>
              <Button variant="secondary" onClick={exportPdf}>
                Export PDF
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Model Info</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-700">Model: {data?.metadata.modelName ?? "-"}</p>
            <p className="text-sm text-slate-700">Scale: {scale}</p>
            <p className="text-sm text-slate-700">Generated: {data?.metadata.generatedAt?.slice(0, 19).replace("T", " ") ?? "-"}</p>
          </CardContent>
        </Card>
      </section>

      {loading ? <p className="text-sm text-slate-600">Generating drawings...</p> : null}
      {error ? <p className="text-sm text-rose-700">{error}</p> : null}

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {drawingViews.map((item) => (
          <Card key={item.view}>
            <CardHeader>
              <CardTitle>{item.view.toUpperCase()} View</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
                <div
                  className="origin-top-left transition-transform"
                  style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
                  dangerouslySetInnerHTML={{ __html: item.svg }}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </section>
    </main>
  );
}
