"use client";

import { useAssemblyStore } from "@/store/assemblyStore";

export function ConstraintPanel() {
  const { assembly } = useAssemblyStore();

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900">Constraint Panel</h3>
      <p className="mt-1 text-xs text-slate-500">Mate, align, distance, revolute, and slider constraints.</p>
      <div className="mt-3 space-y-2">
        {assembly.constraints.length === 0 ? (
          <p className="text-sm text-slate-500">No constraints.</p>
        ) : (
          assembly.constraints.map((constraint) => (
            <div key={constraint.id} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs">
              {constraint.type.toUpperCase()} ({constraint.axis ?? "z"})
            </div>
          ))
        )}
      </div>
    </section>
  );
}
