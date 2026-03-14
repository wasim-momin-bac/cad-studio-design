import type { PartModel, PrimitiveParameters, PrimitiveType } from "@/types/cad";

export const defaultPrimitiveParameters: Record<PrimitiveType, PrimitiveParameters> = {
  cube: { width: 1, height: 1, depth: 1 },
  sphere: { radius: 0.8 },
  cylinder: { radius: 0.5, height: 1.2 },
};

export function getDisplayName(type: PrimitiveType, index: number) {
  return `${type.slice(0, 1).toUpperCase()}${type.slice(1)} ${index + 1}`;
}

export function getPartMass(part: PartModel, density = 7850) {
  const p = part.parameters;

  if (part.type === "cube") {
    const width = p.width ?? 1;
    const height = p.height ?? 1;
    const depth = p.depth ?? 1;
    return width * height * depth * density * 0.001;
  }

  if (part.type === "sphere") {
    const radius = p.radius ?? 1;
    return ((4 / 3) * Math.PI * radius ** 3 * density * 0.001) / 2;
  }

  const radius = p.radius ?? 1;
  const height = p.height ?? 1;
  return Math.PI * radius ** 2 * height * density * 0.001;
}
