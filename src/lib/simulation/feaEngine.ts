import type { SimulationType } from "@/types/platform";

export interface FeaJobInput {
  simulationType: SimulationType;
  meshQuality: "coarse" | "medium" | "fine";
  boundaryConditions: Array<{ nodeSet: string; type: "fixed" | "roller"; value?: number }>;
  loads: Array<{ nodeSet: string; direction: "x" | "y" | "z"; magnitude: number }>;
}

export interface FeaJobResult {
  maxDisplacement: number;
  maxStress: number;
  maxTemperature?: number;
  modeFrequencies?: number[];
}

export function runFeaPlaceholder(input: FeaJobInput): FeaJobResult {
  const loadTotal = input.loads.reduce((acc, curr) => acc + Math.abs(curr.magnitude), 0);
  const factor = input.meshQuality === "fine" ? 0.9 : input.meshQuality === "medium" ? 1 : 1.15;
  const base = loadTotal === 0 ? 1 : loadTotal;

  if (input.simulationType === "thermal") {
    return {
      maxDisplacement: 0.02 * factor,
      maxStress: 24 * factor,
      maxTemperature: 120 + base * 0.02,
    };
  }

  if (input.simulationType === "modal") {
    return {
      maxDisplacement: 0,
      maxStress: 0,
      modeFrequencies: [180, 260, 435].map((v) => Number((v / factor).toFixed(2))),
    };
  }

  return {
    maxDisplacement: Number((base * 0.00035 * factor).toFixed(6)),
    maxStress: Number((base * 0.12 * factor).toFixed(2)),
  };
}
