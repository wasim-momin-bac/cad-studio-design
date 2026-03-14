"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useCadStore } from "@/store/cad-store";
import type { ConstraintType } from "@/types/cad";

const constraintTypes: ConstraintType[] = ["mate", "align", "revolute"];

export function AssemblyPanel() {
  const { parts, constraints, addConstraint, removeConstraint, simulationEnabled, setSimulationEnabled } = useCadStore();

  const [type, setType] = useState<ConstraintType>("mate");
  const [partAId, setPartAId] = useState("");
  const [partBId, setPartBId] = useState("");

  const canAddConstraint = useMemo(
    () => partAId.length > 0 && partBId.length > 0 && partAId !== partBId,
    [partAId, partBId],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Assembly + Constraints</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <Label>Constraint Type</Label>
          <Select value={type} onChange={(event) => setType(event.target.value as ConstraintType)}>
            {constraintTypes.map((constraintType) => (
              <option key={constraintType} value={constraintType}>
                {constraintType.toUpperCase()}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-2">
            <Label>Part A</Label>
            <Select value={partAId} onChange={(event) => setPartAId(event.target.value)}>
              <option value="">Select</option>
              {parts.map((part) => (
                <option key={part.id} value={part.id}>
                  {part.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Part B</Label>
            <Select value={partBId} onChange={(event) => setPartBId(event.target.value)}>
              <option value="">Select</option>
              {parts.map((part) => (
                <option key={part.id} value={part.id}>
                  {part.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            className="w-full"
            disabled={!canAddConstraint}
            onClick={() => addConstraint({ type, partAId, partBId })}
          >
            Add Constraint
          </Button>
          <Button
            className="w-full"
            variant={simulationEnabled ? "secondary" : "outline"}
            onClick={() => setSimulationEnabled(!simulationEnabled)}
          >
            {simulationEnabled ? "Stop Simulation" : "Run Simulation"}
          </Button>
        </div>

        <div className="space-y-2 rounded-md bg-slate-100 p-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">Active Constraints</h4>
          {constraints.length === 0 ? (
            <p className="text-sm text-slate-500">No constraints configured.</p>
          ) : (
            constraints.map((constraint) => {
              const a = parts.find((part) => part.id === constraint.partAId)?.name ?? "Unknown";
              const b = parts.find((part) => part.id === constraint.partBId)?.name ?? "Unknown";
              return (
                <div key={constraint.id} className="flex items-center justify-between rounded-md bg-white px-2 py-2 text-sm">
                  <span className="truncate text-slate-700">
                    {constraint.type.toUpperCase()}: {a} {" <-> "} {b}
                  </span>
                  <Button variant="outline" className="h-7 px-2 text-xs" onClick={() => removeConstraint(constraint.id)}>
                    Remove
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
