"use client";

import { create } from "zustand";
import type { AppRole, MaterialRecord, Project, SimulationRecord, ToolpathRecord } from "@/types/platform";

interface PlatformState {
  role: AppRole;
  currentProject?: Project;
  materials: MaterialRecord[];
  simulations: SimulationRecord[];
  toolpaths: ToolpathRecord[];
  setRole: (role: AppRole) => void;
  setCurrentProject: (project?: Project) => void;
  setMaterials: (materials: MaterialRecord[]) => void;
  upsertSimulation: (simulation: SimulationRecord) => void;
  upsertToolpath: (toolpath: ToolpathRecord) => void;
}

export const usePlatformStore = create<PlatformState>((set) => ({
  role: "viewer",
  materials: [],
  simulations: [],
  toolpaths: [],
  setRole: (role) => set({ role }),
  setCurrentProject: (project) => set({ currentProject: project }),
  setMaterials: (materials) => set({ materials }),
  upsertSimulation: (simulation) =>
    set((state) => ({
      simulations: state.simulations.some((s) => s.id === simulation.id)
        ? state.simulations.map((s) => (s.id === simulation.id ? simulation : s))
        : [simulation, ...state.simulations],
    })),
  upsertToolpath: (toolpath) =>
    set((state) => ({
      toolpaths: state.toolpaths.some((t) => t.id === toolpath.id)
        ? state.toolpaths.map((t) => (t.id === toolpath.id ? toolpath : t))
        : [toolpath, ...state.toolpaths],
    })),
}));
