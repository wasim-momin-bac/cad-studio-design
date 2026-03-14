"use client";

import { create } from "zustand";
import { createId } from "@/lib/utils";
import { defaultPrimitiveParameters, getDisplayName } from "@/lib/cad/geometry";
import type { AssemblyConstraint, Material, PartModel, PrimitiveParameters, PrimitiveType } from "@/types/cad";

const seedMaterials: Material[] = [
  {
    id: createId(),
    name: "Steel A36",
    density: 7850,
    youngModulus: 200000,
    yieldStrength: 250,
    thermalConductivity: 45,
    costPerKg: 0.85,
  },
  {
    id: createId(),
    name: "Aluminum 6061",
    density: 2700,
    youngModulus: 69000,
    yieldStrength: 276,
    thermalConductivity: 167,
    costPerKg: 2.3,
  },
  {
    id: createId(),
    name: "ABS Plastic",
    density: 1040,
    youngModulus: 2300,
    yieldStrength: 40,
    thermalConductivity: 0.17,
    costPerKg: 1.7,
  },
];

interface CadState {
  parts: PartModel[];
  constraints: AssemblyConstraint[];
  materials: Material[];
  selectedPartId?: string;
  simulationEnabled: boolean;
  addPart: (type: PrimitiveType) => void;
  updatePartParameters: (partId: string, params: PrimitiveParameters) => void;
  updatePartTransform: (partId: string, patch: Partial<Pick<PartModel, "position" | "rotation">>) => void;
  setPartMaterial: (partId: string, materialId: string) => void;
  removePart: (partId: string) => void;
  selectPart: (partId?: string) => void;
  addConstraint: (relation: Omit<AssemblyConstraint, "id">) => void;
  removeConstraint: (constraintId: string) => void;
  setSimulationEnabled: (enabled: boolean) => void;
  setMaterials: (materials: Material[]) => void;
}

export const useCadStore = create<CadState>((set, get) => ({
  parts: [],
  constraints: [],
  materials: seedMaterials,
  simulationEnabled: false,
  addPart: (type) =>
    set((state) => {
      const id = createId();
      const part: PartModel = {
        id,
        name: getDisplayName(type, state.parts.length),
        type,
        parameters: defaultPrimitiveParameters[type],
        position: { x: state.parts.length * 1.5 - 1.5, y: 0.5, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
      };
      return { parts: [...state.parts, part], selectedPartId: id };
    }),
  updatePartParameters: (partId, params) =>
    set((state) => ({
      parts: state.parts.map((part) =>
        part.id === partId ? { ...part, parameters: { ...part.parameters, ...params } } : part,
      ),
    })),
  updatePartTransform: (partId, patch) =>
    set((state) => ({
      parts: state.parts.map((part) => (part.id === partId ? { ...part, ...patch } : part)),
    })),
  setPartMaterial: (partId, materialId) =>
    set((state) => ({
      parts: state.parts.map((part) => (part.id === partId ? { ...part, materialId } : part)),
    })),
  removePart: (partId) =>
    set((state) => ({
      parts: state.parts.filter((part) => part.id !== partId),
      constraints: state.constraints.filter((rel) => rel.partAId !== partId && rel.partBId !== partId),
      selectedPartId: state.selectedPartId === partId ? undefined : state.selectedPartId,
    })),
  selectPart: (partId) => set({ selectedPartId: partId }),
  addConstraint: (relation) =>
    set((state) => {
      const duplicate = state.constraints.some(
        (c) =>
          c.type === relation.type &&
          ((c.partAId === relation.partAId && c.partBId === relation.partBId) ||
            (c.partAId === relation.partBId && c.partBId === relation.partAId)),
      );
      if (duplicate) return state;

      return { constraints: [...state.constraints, { ...relation, id: createId() }] };
    }),
  removeConstraint: (constraintId) =>
    set((state) => ({ constraints: state.constraints.filter((constraint) => constraint.id !== constraintId) })),
  setSimulationEnabled: (enabled) => set({ simulationEnabled: enabled }),
  setMaterials: (materials) => set({ materials: materials.length ? materials : get().materials }),
}));
