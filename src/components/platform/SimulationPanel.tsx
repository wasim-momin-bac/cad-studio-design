"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { SimulationType } from "@/types/platform";

const simulationTypes: SimulationType[] = ["structural", "thermal", "modal", "motion"];

export function SimulationPanel() {
  const [simulationType, setSimulationType] = useState<SimulationType>("structural");

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900">Simulation Panel</h3>
      <p className="mt-1 text-xs text-slate-500">Run FEA and motion analysis using worker-backed solvers.</p>
      <Select className="mt-3" value={simulationType} onChange={(event) => setSimulationType(event.target.value as SimulationType)}>
        {simulationTypes.map((type) => (
          <option key={type} value={type}>
            {type}
          </option>
        ))}
      </Select>
      <div className="mt-3 flex gap-2">
        <Button className="h-8 px-3 text-xs">Run Simulation</Button>
        <Button className="h-8 px-3 text-xs" variant="outline">
          Open Workspace
        </Button>
      </div>
    </section>
  );
}
