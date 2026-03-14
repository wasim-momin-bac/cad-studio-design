"use client";

import { Button } from "@/components/ui/button";
import type { SketchEntity } from "@/lib/cad/parametricEngine";

interface SketchEditorProps {
  sketches: SketchEntity[];
  onAddLine: () => void;
  onAddCircle: () => void;
}

export function SketchEditor({ sketches, onAddLine, onAddCircle }: SketchEditorProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900">Sketch Editor</h3>
      <p className="mt-1 text-xs text-slate-500">2D profile authoring for extrude/revolve/loft features.</p>
      <div className="mt-3 space-y-2 rounded-md bg-slate-50 p-2 text-xs">
        {sketches.length === 0 ? <p className="text-slate-500">No sketch entities.</p> : null}
        {sketches.map((entity) => (
          <div key={entity.id} className="rounded border border-slate-200 bg-white px-2 py-1">
            {entity.type.toUpperCase()} ({entity.points.length} pts)
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <Button className="h-8 px-3 text-xs" onClick={onAddLine}>
          Add Line
        </Button>
        <Button className="h-8 px-3 text-xs" onClick={onAddCircle} variant="outline">
          Add Circle
        </Button>
      </div>
    </section>
  );
}
