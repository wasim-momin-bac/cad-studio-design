import type { ParametricModel } from "@/lib/cad/parametricEngine";

export function serializeModel(model: ParametricModel) {
  return JSON.stringify(model);
}

export function deserializeModel(payload: string): ParametricModel {
  return JSON.parse(payload) as ParametricModel;
}
