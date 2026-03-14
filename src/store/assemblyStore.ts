"use client";

import { create } from "zustand";
import { createConstraint, createPartFromLibrary, createShaftBearingDemo } from "@/lib/cad/assemblyEngine";
import type { Assembly, Constraint, Part, PartLibraryType } from "@/lib/cad/assemblyTypes";

interface AddConstraintInput {
  id?: string;
  type: Constraint["type"];
  partA: string;
  partB: string;
  axis?: Constraint["axis"];
  distance?: number;
}

interface AssemblyState {
  assembly: Assembly;
  projectId?: string;
  assemblyId?: string;
  selectedPartId?: string;
  selectedConstraintId?: string;
  simulationRunning: boolean;
  hydrateAssembly: (assembly: Assembly, context?: { projectId?: string; assemblyId?: string }) => void;
  replaceAssemblyFromRemote: (payload: { name: string; parts: Part[] }) => void;
  setAssemblyContext: (projectId?: string, assemblyId?: string) => void;
  setAssemblyName: (name: string) => void;
  addPart: (libraryType: PartLibraryType, options?: { parentPartId?: string }) => void;
  removePart: (partId: string) => void;
  setPartParent: (partId: string, parentPartId?: string) => void;
  addConstraint: (input: AddConstraintInput) => void;
  setConstraints: (constraints: Constraint[]) => void;
  upsertConstraint: (constraint: Constraint) => void;
  removeConstraint: (constraintId: string) => void;
  updateConstraint: (constraintId: string, patch: Partial<Omit<Constraint, "id">>) => void;
  updatePartTransform: (partId: string, position: Part["position"], rotation: Part["rotation"]) => void;
  setPartMesh: (partId: string, mesh: Part["mesh"]) => void;
  selectPart: (partId?: string) => void;
  selectConstraint: (constraintId?: string) => void;
  setSimulationRunning: (running: boolean) => void;
  loadShaftBearingDemo: () => void;
}

const seedAssembly = createShaftBearingDemo();

function sameVec3(a: [number, number, number], b: [number, number, number]) {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

export const useAssemblyStore = create<AssemblyState>((set, get) => ({
  assembly: seedAssembly,
  projectId: undefined,
  assemblyId: undefined,
  selectedPartId: seedAssembly.parts[0]?.id,
  selectedConstraintId: seedAssembly.constraints[0]?.id,
  simulationRunning: false,

  hydrateAssembly: (assembly, context) =>
    set({
      assembly,
      projectId: context?.projectId,
      assemblyId: context?.assemblyId ?? assembly.id,
      selectedPartId: assembly.parts[0]?.id,
      selectedConstraintId: assembly.constraints[0]?.id,
      simulationRunning: false,
    }),
  replaceAssemblyFromRemote: ({ name, parts }) =>
    set((state) => ({
      assembly: {
        ...state.assembly,
        name,
        parts: parts.map((part) => ({ ...part, mesh: null })),
      },
    })),
  setAssemblyContext: (projectId, assemblyId) => set({ projectId, assemblyId }),
  setAssemblyName: (name) =>
    set((state) => ({
      assembly: {
        ...state.assembly,
        name,
      },
    })),

  addPart: (libraryType, options) =>
    set((state) => {
      const part = createPartFromLibrary(libraryType, state.assembly.parts.length);
      part.parentPartId = options?.parentPartId;
      return {
        assembly: { ...state.assembly, parts: [...state.assembly.parts, part] },
        selectedPartId: part.id,
      };
    }),

  removePart: (partId) =>
    set((state) => ({
      assembly: {
        ...state.assembly,
        parts: state.assembly.parts
          .filter((part) => part.id !== partId)
          .map((part) => (part.parentPartId === partId ? { ...part, parentPartId: undefined } : part)),
        constraints: state.assembly.constraints.filter((c) => c.partA !== partId && c.partB !== partId),
      },
      selectedPartId: state.selectedPartId === partId ? undefined : state.selectedPartId,
    })),
  setPartParent: (partId, parentPartId) =>
    set((state) => ({
      assembly: {
        ...state.assembly,
        parts: state.assembly.parts.map((part) => (part.id === partId ? { ...part, parentPartId } : part)),
      },
    })),

  addConstraint: (input) =>
    set((state) => {
      if (input.partA === input.partB) return state;
      const exists = state.assembly.constraints.some(
        (c) =>
          c.type === input.type &&
          ((c.partA === input.partA && c.partB === input.partB) || (c.partA === input.partB && c.partB === input.partA)),
      );
      if (exists) return state;
      const constraint: Constraint = input.id
        ? {
            id: input.id,
            type: input.type,
            partA: input.partA,
            partB: input.partB,
            axis: input.axis,
            distance: input.distance,
          }
        : createConstraint(input);
      return {
        assembly: {
          ...state.assembly,
          constraints: [...state.assembly.constraints, constraint],
        },
        selectedConstraintId: constraint.id,
      };
    }),
  setConstraints: (constraints) =>
    set((state) => ({
      assembly: {
        ...state.assembly,
        constraints,
      },
      selectedConstraintId: constraints[0]?.id,
    })),
  upsertConstraint: (constraint) =>
    set((state) => ({
      assembly: {
        ...state.assembly,
        constraints: state.assembly.constraints.some((c) => c.id === constraint.id)
          ? state.assembly.constraints.map((c) => (c.id === constraint.id ? constraint : c))
          : [...state.assembly.constraints, constraint],
      },
      selectedConstraintId: constraint.id,
    })),

  removeConstraint: (constraintId) =>
    set((state) => ({
      assembly: {
        ...state.assembly,
        constraints: state.assembly.constraints.filter((constraint) => constraint.id !== constraintId),
      },
      selectedConstraintId: state.selectedConstraintId === constraintId ? undefined : state.selectedConstraintId,
    })),

  updateConstraint: (constraintId, patch) =>
    set((state) => ({
      assembly: {
        ...state.assembly,
        constraints: state.assembly.constraints.map((constraint) =>
          constraint.id === constraintId ? { ...constraint, ...patch } : constraint,
        ),
      },
    })),

  updatePartTransform: (partId, position, rotation) =>
    set((state) => {
      let changed = false;
      const parts = state.assembly.parts.map((part) => {
        if (part.id !== partId) return part;
        if (sameVec3(part.position, position) && sameVec3(part.rotation, rotation)) {
          return part;
        }
        changed = true;
        return { ...part, position, rotation };
      });

      if (!changed) return state;
      return {
        assembly: {
          ...state.assembly,
          parts,
        },
      };
    }),

  setPartMesh: (partId, mesh) =>
    set((state) => ({
      assembly: {
        ...state.assembly,
        parts: state.assembly.parts.map((part) => (part.id === partId ? { ...part, mesh } : part)),
      },
    })),

  selectPart: (partId) => set({ selectedPartId: partId }),
  selectConstraint: (constraintId) => set({ selectedConstraintId: constraintId }),
  setSimulationRunning: (running) => set({ simulationRunning: running }),
  loadShaftBearingDemo: () => {
    const demo = createShaftBearingDemo();
    set({
      assembly: demo,
      assemblyId: demo.id,
      selectedPartId: demo.parts[0]?.id,
      selectedConstraintId: demo.constraints[0]?.id,
      simulationRunning: false,
    });
    const meshReset = get().assembly.parts.length === 0;
    if (meshReset) {
      // no-op: retained to keep a single state transition pattern with the scene rebuilder.
    }
  },
}));
