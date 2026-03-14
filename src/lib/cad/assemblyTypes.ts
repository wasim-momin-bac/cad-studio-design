import type * as THREE from "three";

export type Axis = "x" | "y" | "z";
export type ConstraintType = "mate" | "align" | "distance" | "revolute" | "slider";
export type PartLibraryType = "shaft" | "bearing" | "block";

export interface Part {
  id: string;
  name: string;
  mesh: THREE.Mesh | null;
  position: [number, number, number];
  rotation: [number, number, number];
  mass: number;
  libraryType: PartLibraryType;
  parentPartId?: string;
}

export interface Constraint {
  id: string;
  type: ConstraintType;
  partA: string;
  partB: string;
  axis?: Axis;
  distance?: number;
}

export interface Assembly {
  id: string;
  name: string;
  parts: Part[];
  constraints: Constraint[];
}

export interface PartTemplate {
  name: string;
  libraryType: PartLibraryType;
  mass: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
}
