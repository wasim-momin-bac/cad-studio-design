"use client";

import type { ReactElement } from "react";
import { Button } from "@/components/ui/button";
import { useAssemblyStore } from "@/store/assemblyStore";

interface AssemblyTreeProps {
  onRemovePart: (partId: string) => Promise<void> | void;
  onRemoveConstraint: (constraintId: string) => Promise<void> | void;
  onPartParentChange: (partId: string, parentPartId?: string) => Promise<void> | void;
}

export function AssemblyTree({ onRemovePart, onRemoveConstraint, onPartParentChange }: AssemblyTreeProps) {
  const {
    assembly,
    selectedPartId,
    selectedConstraintId,
    selectPart,
    selectConstraint,
  } = useAssemblyStore();

  const childrenByParent = new Map<string, typeof assembly.parts>();
  for (const part of assembly.parts) {
    const parentId = part.parentPartId ?? "__root__";
    const list = childrenByParent.get(parentId) ?? [];
    list.push(part);
    childrenByParent.set(parentId, list);
  }

  function renderParts(parentId: string | undefined, level = 0): ReactElement[] {
    const key = parentId ?? "__root__";
    const parts = childrenByParent.get(key) ?? [];
    return parts.flatMap((part) => {
      const node = (
        <div
          key={part.id}
          className={`space-y-1 rounded-md border px-2 py-1.5 ${
            part.id === selectedPartId ? "border-sky-300 bg-sky-50" : "border-slate-200 bg-white"
          }`}
          style={{ marginLeft: `${level * 12}px` }}
        >
          <div className="flex items-center justify-between gap-2">
            <button type="button" className="truncate text-left text-sm text-slate-700" onClick={() => selectPart(part.id)}>
              {part.name}
            </button>
            <Button className="h-7 px-2 text-xs" variant="outline" onClick={() => onRemovePart(part.id)}>
              Remove
            </Button>
          </div>
          <select
            value={part.parentPartId ?? ""}
            onChange={(event) => onPartParentChange(part.id, event.target.value || undefined)}
            className="h-7 w-full rounded border border-slate-300 bg-white px-2 text-[11px]"
          >
            <option value="">Root</option>
            {assembly.parts
              .filter((candidate) => candidate.id !== part.id)
              .map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.name}
                </option>
              ))}
          </select>
        </div>
      );
      return [node, ...renderParts(part.id, level + 1)];
    });
  }

  return (
    <aside className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Assembly Tree</h2>

      <div className="mt-3 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Parts</p>
        {assembly.parts.length === 0 ? (
          <p className="text-sm text-slate-500">No parts inserted.</p>
        ) : (
          renderParts(undefined)
        )}
      </div>

      <div className="mt-4 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Constraints</p>
        {assembly.constraints.length === 0 ? (
          <p className="text-sm text-slate-500">No constraints.</p>
        ) : (
          assembly.constraints.map((constraint) => (
            <div
              key={constraint.id}
              className={`space-y-1 rounded-md border px-2 py-2 ${
                constraint.id === selectedConstraintId ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-white"
              }`}
            >
              <button
                type="button"
                className="w-full truncate text-left text-sm font-medium text-slate-700"
                onClick={() => selectConstraint(constraint.id)}
              >
                {constraint.type.toUpperCase()}
              </button>
              <p className="text-xs text-slate-500">
                {assembly.parts.find((p) => p.id === constraint.partA)?.name ?? "Unknown"} {" <-> "}{" "}
                {assembly.parts.find((p) => p.id === constraint.partB)?.name ?? "Unknown"}
              </p>
              <Button className="h-7 w-full text-xs" variant="outline" onClick={() => onRemoveConstraint(constraint.id)}>
                Remove
              </Button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
