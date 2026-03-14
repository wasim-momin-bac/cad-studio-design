import { createId } from "@/lib/utils";
import type { Assembly, Constraint, Part, PartTemplate, PartLibraryType } from "@/lib/cad/assemblyTypes";

const partLibrary: Record<PartLibraryType, Omit<PartTemplate, "position" | "rotation">> = {
  shaft: { name: "Shaft", libraryType: "shaft", mass: 1.5 },
  bearing: { name: "Bearing", libraryType: "bearing", mass: 0.8 },
  block: { name: "Block", libraryType: "block", mass: 2.5 },
};

export function createPartFromTemplate(template: PartTemplate): Part {
  return {
    id: createId(),
    name: template.name,
    mesh: null,
    libraryType: template.libraryType,
    mass: template.mass,
    position: template.position ?? [0, 0, 0],
    rotation: template.rotation ?? [0, 0, 0],
    parentPartId: undefined,
  };
}

export function createPartFromLibrary(libraryType: PartLibraryType, index: number): Part {
  const template = partLibrary[libraryType];
  return createPartFromTemplate({
    ...template,
    name: `${template.name} ${index + 1}`,
    position: [index * 1.5 - 1.5, 0, 0],
    rotation: [0, 0, 0],
  });
}

export function createConstraint(constraint: Omit<Constraint, "id">): Constraint {
  return { ...constraint, id: createId() };
}

export function createEmptyAssembly(name = "New Assembly"): Assembly {
  return {
    id: createId(),
    name,
    parts: [],
    constraints: [],
  };
}

export function createShaftBearingDemo(): Assembly {
  const shaft = createPartFromTemplate({
    name: "Shaft",
    libraryType: "shaft",
    mass: 1.5,
    position: [0, 0, 0],
  });
  const bearing = createPartFromTemplate({
    name: "Bearing",
    libraryType: "bearing",
    mass: 0,
    position: [0, 0, 0],
  });

  const revolute = createConstraint({
    type: "revolute",
    partA: shaft.id,
    partB: bearing.id,
    axis: "z",
  });

  return {
    id: createId(),
    name: "Shaft + Bearing Demo",
    parts: [shaft, bearing],
    constraints: [revolute],
  };
}
