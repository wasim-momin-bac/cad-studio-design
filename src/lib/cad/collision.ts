import type { Part } from "@/lib/cad/assemblyTypes";

function partRadius(part: Part) {
  if (part.libraryType === "shaft") return 1.1;
  if (part.libraryType === "bearing") return 0.45;
  return 0.85;
}

function distance(a: [number, number, number], b: [number, number, number]) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function detectPartCollisions(parts: Part[]) {
  const collisions: Array<{ partA: string; partB: string }> = [];

  for (let i = 0; i < parts.length; i += 1) {
    for (let j = i + 1; j < parts.length; j += 1) {
      const partA = parts[i];
      const partB = parts[j];
      const minDistance = partRadius(partA) + partRadius(partB);
      if (distance(partA.position, partB.position) < minDistance) {
        collisions.push({ partA: partA.id, partB: partB.id });
      }
    }
  }

  return collisions;
}
