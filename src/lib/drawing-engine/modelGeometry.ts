import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, SphereGeometry } from "three";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export interface DrawingModelRecord {
  id: string;
  name: string;
  parameters: Record<string, unknown>;
}

function geometryFromParameters(parameters: Record<string, unknown>) {
  const type = String(parameters.type ?? "cube");
  if (type === "sphere") {
    const radius = Number(parameters.radius ?? 1);
    return new SphereGeometry(radius, 48, 32);
  }
  if (type === "cylinder") {
    const radius = Number(parameters.radius ?? 1);
    const height = Number(parameters.height ?? 2);
    return new CylinderGeometry(radius, radius, height, 40);
  }
  const width = Number(parameters.width ?? 1);
  const height = Number(parameters.height ?? 1);
  const depth = Number(parameters.depth ?? 1);
  return new BoxGeometry(width, height, depth);
}

function geometryFromRawPositions(parameters: Record<string, unknown>) {
  const raw = parameters.positionArray;
  if (!Array.isArray(raw)) return null;
  const numeric = raw.map((entry) => Number(entry)).filter((entry) => Number.isFinite(entry));
  if (numeric.length < 9 || numeric.length % 3 !== 0) return null;

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(numeric), 3));
  return geometry;
}

export async function loadModelGeometry(modelId: string) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return {
      model: {
        id: modelId,
        name: `Model ${modelId}`,
        parameters: { type: "cube", width: 2, height: 1.2, depth: 1.4 },
      },
      geometry: new BoxGeometry(2, 1.2, 1.4),
    };
  }

  const { data, error } = await supabase.from("models").select("id,name,parameters").eq("id", modelId).single();
  if (error || !data) {
    return {
      model: {
        id: modelId,
        name: `Model ${modelId}`,
        parameters: { type: "cube", width: 2, height: 1.2, depth: 1.4 },
      },
      geometry: new BoxGeometry(2, 1.2, 1.4),
    };
  }

  const parameters = (data.parameters ?? {}) as Record<string, unknown>;
  const rawGeometry = geometryFromRawPositions(parameters);
  return {
    model: {
      id: data.id,
      name: data.name,
      parameters,
    },
    geometry: rawGeometry ?? geometryFromParameters(parameters),
  };
}
