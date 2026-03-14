"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useCadStore } from "@/store/cad-store";
import type { PrimitiveType } from "@/types/cad";

const primitiveTypes: PrimitiveType[] = ["cube", "sphere", "cylinder"];

function numericValue(value: string, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function ControlsPanel() {
  const { parts, selectedPartId, addPart, updatePartParameters, setPartMaterial, removePart, materials } = useCadStore();
  const selectedPart = useMemo(() => parts.find((part) => part.id === selectedPartId), [parts, selectedPartId]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Parametric Modeling</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-2">
          {primitiveTypes.map((type) => (
            <Button key={type} variant="outline" onClick={() => addPart(type)}>
              Add {type}
            </Button>
          ))}
        </div>

        {selectedPart ? (
          <div className="space-y-3">
            <div className="rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-800">{selectedPart.name}</div>
            {selectedPart.type === "cube" && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label>Width</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={selectedPart.parameters.width ?? 1}
                    onChange={(event) =>
                      updatePartParameters(selectedPart.id, {
                        width: numericValue(event.target.value, 1),
                      })
                    }
                  />
                </div>
                <div>
                  <Label>Height</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={selectedPart.parameters.height ?? 1}
                    onChange={(event) =>
                      updatePartParameters(selectedPart.id, {
                        height: numericValue(event.target.value, 1),
                      })
                    }
                  />
                </div>
                <div>
                  <Label>Depth</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={selectedPart.parameters.depth ?? 1}
                    onChange={(event) =>
                      updatePartParameters(selectedPart.id, {
                        depth: numericValue(event.target.value, 1),
                      })
                    }
                  />
                </div>
              </div>
            )}

            {(selectedPart.type === "sphere" || selectedPart.type === "cylinder") && (
              <div>
                <Label>Radius</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={selectedPart.parameters.radius ?? 0.5}
                  onChange={(event) =>
                    updatePartParameters(selectedPart.id, {
                      radius: Math.max(0.1, numericValue(event.target.value, 0.5)),
                    })
                  }
                />
              </div>
            )}

            {selectedPart.type === "cylinder" && (
              <div>
                <Label>Height</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={selectedPart.parameters.height ?? 1.2}
                  onChange={(event) =>
                    updatePartParameters(selectedPart.id, {
                      height: Math.max(0.1, numericValue(event.target.value, 1.2)),
                    })
                  }
                />
              </div>
            )}

            <div>
              <Label>Material</Label>
              <Select
                value={selectedPart.materialId ?? ""}
                onChange={(event) => setPartMaterial(selectedPart.id, event.target.value)}
              >
                <option value="">Unassigned</option>
                {materials.map((material) => (
                  <option key={material.id} value={material.id}>
                    {material.name}
                  </option>
                ))}
              </Select>
            </div>

            <Button variant="danger" className="w-full" onClick={() => removePart(selectedPart.id)}>
              Delete Selected Part
            </Button>
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-slate-300 p-4 text-sm text-slate-500">
            Select a part in the 3D viewport to edit dimensions.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
