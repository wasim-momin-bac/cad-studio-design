"use client";

import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useAssemblyStore } from "@/store/assemblyStore";
import type { Axis, ConstraintType } from "@/lib/cad/assemblyTypes";

const constraintTypes: ConstraintType[] = ["mate", "align", "distance", "revolute", "slider"];
const axes: Axis[] = ["x", "y", "z"];

interface ConstraintEditorProps {
  onConstraintChange: (constraintId: string, patch: Partial<{ type: ConstraintType; axis: Axis; distance: number }>) => Promise<void> | void;
}

export function ConstraintEditor({ onConstraintChange }: ConstraintEditorProps) {
  const { assembly, selectedConstraintId } = useAssemblyStore();

  const selectedConstraint = assembly.constraints.find((c) => c.id === selectedConstraintId);

  if (!selectedConstraint) {
    return (
      <aside className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Constraint Editor</h2>
        <p className="mt-2 text-sm text-slate-500">Select a constraint to edit properties.</p>
      </aside>
    );
  }

  return (
    <aside className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Constraint Editor</h2>

      <div className="mt-3 space-y-3">
        <div className="space-y-1">
          <Label>Type</Label>
          <Select
            value={selectedConstraint.type}
            onChange={(event) => onConstraintChange(selectedConstraint.id, { type: event.target.value as ConstraintType })}
          >
            {constraintTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Axis</Label>
          <Select
            value={selectedConstraint.axis ?? "z"}
            onChange={(event) => onConstraintChange(selectedConstraint.id, { axis: event.target.value as Axis })}
          >
            {axes.map((axis) => (
              <option key={axis} value={axis}>
                {axis.toUpperCase()}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Distance</Label>
          <Input
            type="number"
            step="0.1"
            value={selectedConstraint.distance ?? 1}
            onChange={(event) => onConstraintChange(selectedConstraint.id, { distance: Number(event.target.value) || 0 })}
          />
        </div>
      </div>
    </aside>
  );
}
