"use client";

import { Select } from "@/components/ui/select";
import { usePlatformStore } from "@/store/platform-store";

export function MaterialSelector() {
  const { materials } = usePlatformStore();

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900">Material Selector</h3>
      <p className="mt-1 text-xs text-slate-500">Density, thermal, tensile, and cost data from cloud library.</p>
      <Select className="mt-3">
        <option value="">Select material</option>
        {materials.map((material) => (
          <option key={material.id} value={material.id}>
            {material.name}
          </option>
        ))}
      </Select>
    </section>
  );
}
