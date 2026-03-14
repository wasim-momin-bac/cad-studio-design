"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { buildAllViews, exportDrawingsPdf } from "@/lib/cad/drawings";
import { useCadStore } from "@/store/cad-store";

export function TechnicalDrawings() {
  const parts = useCadStore((state) => state.parts);
  const views = useMemo(() => buildAllViews(parts), [parts]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>2D Technical Drawings</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {views.map((item) => (
            <div key={item.view} className="overflow-hidden rounded-md border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-3 py-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">{item.view}</span>
                <a
                  href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(item.svg)}`}
                  download={`${item.view}-view.svg`}
                  className="text-xs font-medium text-slate-700 hover:text-slate-900"
                >
                  Export SVG
                </a>
              </div>
              <div className="h-56 w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: item.svg }} />
            </div>
          ))}
        </div>

        <Button className="w-full" onClick={() => exportDrawingsPdf(parts)} disabled={parts.length === 0}>
          Export Multi-View PDF
        </Button>
      </CardContent>
    </Card>
  );
}
