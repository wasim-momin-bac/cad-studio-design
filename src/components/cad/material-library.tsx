"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { authorizedFetch } from "@/lib/api/client";
import { useCadStore } from "@/store/cad-store";
import type { Material } from "@/types/cad";

export function MaterialLibrary() {
  const { materials, setMaterials } = useCadStore();
  const [error, setError] = useState<string>("");

  useEffect(() => {
    const load = async () => {
      try {
        const response = await authorizedFetch("/api/materials");
        if (!response.ok) return;
        const data = (await response.json()) as { materials: Material[] };
        if (data.materials?.length) {
          setMaterials(data.materials);
        }
      } catch {
        setError("Using local seed materials. Login or Supabase API may be unavailable.");
      }
    };

    void load();
  }, [setMaterials]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Material Library</CardTitle>
      </CardHeader>
      <CardContent>
        {error ? <p className="text-xs text-amber-700">{error}</p> : null}
        <div className="max-h-60 overflow-auto rounded-md border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-100 text-slate-700">
              <tr>
                <th className="px-2 py-2">Name</th>
                <th className="px-2 py-2">Density</th>
                <th className="px-2 py-2">E</th>
                <th className="px-2 py-2">Yield</th>
                <th className="px-2 py-2">k</th>
                <th className="px-2 py-2">$/kg</th>
              </tr>
            </thead>
            <tbody>
              {materials.map((material) => (
                <tr key={material.id} className="border-t border-slate-200">
                  <td className="px-2 py-2 font-medium text-slate-900">{material.name}</td>
                  <td className="px-2 py-2">{material.density}</td>
                  <td className="px-2 py-2">{material.youngModulus}</td>
                  <td className="px-2 py-2">{material.yieldStrength}</td>
                  <td className="px-2 py-2">{material.thermalConductivity}</td>
                  <td className="px-2 py-2">{material.costPerKg.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
