export interface CostInput {
  materialCostPerKg: number;
  massKg: number;
  machiningMinutes: number;
  setupCost: number;
  processMultiplier: number;
}

export function estimateManufacturingCost(input: CostInput) {
  const material = input.materialCostPerKg * input.massKg;
  const machining = (input.machiningMinutes / 60) * 45 * input.processMultiplier;
  const total = material + machining + input.setupCost;
  return {
    material,
    machining,
    setup: input.setupCost,
    total,
  };
}
