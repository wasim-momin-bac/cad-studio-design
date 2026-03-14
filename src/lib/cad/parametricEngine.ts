export type FeatureType = "sketch" | "extrude" | "revolve" | "loft" | "fillet" | "chamfer" | "boolean";

export interface SketchEntity {
  id: string;
  type: "line" | "arc" | "circle";
  points: Array<[number, number]>;
}

export interface FeatureNode {
  id: string;
  type: FeatureType;
  inputRefs: string[];
  params: Record<string, number | string | boolean>;
}

export interface ParametricModel {
  id: string;
  name: string;
  parameters: Record<string, number>;
  sketches: SketchEntity[];
  features: FeatureNode[];
}

export interface ModelPreviewSpec {
  length: number;
  width: number;
  radius: number;
  angle: number;
  depth: number;
}

export function evaluateParameterExpression(value: string, context: Record<string, number>) {
  const normalized = value.replace(/[^\d+\-*/(). a-zA-Z_]/g, "").trim();
  const keys = Object.keys(context);
  const vals = Object.values(context);
  // eslint-disable-next-line no-new-func
  const fn = new Function(...keys, `return (${normalized});`) as (...args: number[]) => number;
  return Number(fn(...vals));
}

export function rebuildModelWithParameters(model: ParametricModel, params: Record<string, number>): ParametricModel {
  const merged = { ...model.parameters, ...params };
  const nextFeatures = model.features.map((feature) => {
    const nextParams: Record<string, number | string | boolean> = {};
    for (const [key, val] of Object.entries(feature.params)) {
      if (typeof val === "string" && /[+\-*/()a-zA-Z]/.test(val)) {
        try {
          nextParams[key] = evaluateParameterExpression(val, merged);
        } catch {
          nextParams[key] = val;
        }
      } else {
        nextParams[key] = val;
      }
    }
    return { ...feature, params: nextParams };
  });

  return {
    ...model,
    parameters: merged,
    features: nextFeatures,
  };
}

export function createDemoParametricModel(): ParametricModel {
  return {
    id: "demo-model",
    name: "Bracket",
    parameters: {
      length: 120,
      width: 60,
      radius: 6,
      angle: 45,
    },
    sketches: [
      {
        id: "sk-1",
        type: "line",
        points: [
          [0, 0],
          [120, 0],
        ],
      },
    ],
    features: [
      {
        id: "ft-1",
        type: "extrude",
        inputRefs: ["sk-1"],
        params: {
          depth: "width / 3",
        },
      },
    ],
  };
}

export function derivePreviewSpec(model: ParametricModel): ModelPreviewSpec {
  const length = Number(model.parameters.length ?? 120);
  const width = Number(model.parameters.width ?? 60);
  const radius = Number(model.parameters.radius ?? 6);
  const angle = Number(model.parameters.angle ?? 45);

  const extrudeFeature = model.features.find((feature) => feature.type === "extrude");
  const depthValue = extrudeFeature?.params.depth;
  const depth = typeof depthValue === "number" ? depthValue : Number(width / 3);

  return {
    length,
    width,
    radius,
    angle,
    depth: Number.isFinite(depth) ? depth : Number(width / 3),
  };
}
