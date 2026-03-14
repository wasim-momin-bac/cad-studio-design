"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { ConstraintType, PartLibraryType } from "@/lib/cad/assemblyTypes";
import { useAssemblyStore } from "@/store/assemblyStore";

const partOptions: PartLibraryType[] = ["shaft", "bearing", "block"];
const constraintOptions: ConstraintType[] = ["mate", "align", "distance", "revolute", "slider"];

interface AssemblyToolbarProps {
  projectOptions: Array<{ id: string; name: string }>;
  assemblyOptions: Array<{ id: string; name: string }>;
  selectedProjectId: string;
  selectedAssemblyId: string;
  simulationRunning: boolean;
  collisionCount: number;
  activeUsers: number;
  onProjectChange: (projectId: string) => void;
  onAssemblyChange: (assemblyId: string) => void;
  onCreateAssembly: () => void;
  onAddPart: (libraryType: PartLibraryType, parentPartId?: string) => Promise<void> | void;
  onAddConstraint: (input: { type: ConstraintType; partA: string; partB: string; axis?: "x" | "y" | "z"; distance?: number }) => Promise<void> | void;
  onSimulationToggle: (running: boolean) => void;
}

export function AssemblyToolbar({
  projectOptions,
  assemblyOptions,
  selectedProjectId,
  selectedAssemblyId,
  simulationRunning,
  collisionCount,
  activeUsers,
  onProjectChange,
  onAssemblyChange,
  onCreateAssembly,
  onAddPart,
  onAddConstraint,
  onSimulationToggle,
}: AssemblyToolbarProps) {
  const { assembly, selectedPartId } = useAssemblyStore();
  const [partType, setPartType] = useState<PartLibraryType>("block");
  const [constraintType, setConstraintType] = useState<ConstraintType>("revolute");
  const [partA, setPartA] = useState("");
  const [partB, setPartB] = useState("");

  const canAddConstraint = useMemo(() => partA.length > 0 && partB.length > 0 && partA !== partB, [partA, partB]);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm">
      <div className="flex items-center gap-2">
        <Select value={selectedProjectId} onChange={(event) => onProjectChange(event.target.value)} className="w-44">
          {projectOptions.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </Select>
        <Select value={selectedAssemblyId} onChange={(event) => onAssemblyChange(event.target.value)} className="w-44">
          {assemblyOptions.map((assemblyOption) => (
            <option key={assemblyOption.id} value={assemblyOption.id}>
              {assemblyOption.name}
            </option>
          ))}
        </Select>
        <Button variant="outline" onClick={onCreateAssembly}>
          New Assembly
        </Button>
      </div>

      <div className="h-8 w-px bg-slate-200" />

      <div className="flex items-center gap-2">
        <Select value={partType} onChange={(event) => setPartType(event.target.value as PartLibraryType)} className="w-32">
          {partOptions.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
        <Button onClick={() => onAddPart(partType, selectedPartId)}>Insert Part</Button>
      </div>

      <div className="h-8 w-px bg-slate-200" />

      <div className="flex items-center gap-2">
        <Select
          value={constraintType}
          onChange={(event) => setConstraintType(event.target.value as ConstraintType)}
          className="w-32"
        >
          {constraintOptions.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
        <Select value={partA} onChange={(event) => setPartA(event.target.value)} className="w-40">
          <option value="">Part A</option>
          {assembly.parts.map((part) => (
            <option key={part.id} value={part.id}>
              {part.name}
            </option>
          ))}
        </Select>
        <Select value={partB} onChange={(event) => setPartB(event.target.value)} className="w-40">
          <option value="">Part B</option>
          {assembly.parts.map((part) => (
            <option key={part.id} value={part.id}>
              {part.name}
            </option>
          ))}
        </Select>
        <Button
          variant="outline"
          disabled={!canAddConstraint}
          onClick={() =>
            onAddConstraint({
              type: constraintType,
              partA,
              partB,
              axis: "z",
              distance: 1,
            })
          }
        >
          Add Constraint
        </Button>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <span className="rounded border border-sky-300 bg-sky-50 px-2 py-1 text-xs text-sky-700">{activeUsers} collaborators</span>
        <span className={`rounded border px-2 py-1 text-xs ${collisionCount > 0 ? "border-amber-300 bg-amber-50 text-amber-700" : "border-emerald-300 bg-emerald-50 text-emerald-700"}`}>
          {collisionCount > 0 ? `${collisionCount} collisions` : "No collisions"}
        </span>
        <Button variant={simulationRunning ? "secondary" : "default"} onClick={() => onSimulationToggle(!simulationRunning)}>
          {simulationRunning ? "Stop Simulation" : "Run Simulation"}
        </Button>
      </div>
    </div>
  );
}
