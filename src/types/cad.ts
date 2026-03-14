export type PrimitiveType = "cube" | "sphere" | "cylinder";
export type ConstraintType = "mate" | "align" | "revolute";
export type DrawingView = "front" | "top" | "side" | "isometric";

export interface Vector3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface PrimitiveParameters {
  width?: number;
  height?: number;
  depth?: number;
  radius?: number;
}

export interface PartModel {
  id: string;
  name: string;
  type: PrimitiveType;
  parameters: PrimitiveParameters;
  materialId?: string;
  position: Vector3Tuple;
  rotation: Vector3Tuple;
}

export interface AssemblyConstraint {
  id: string;
  type: ConstraintType;
  partAId: string;
  partBId: string;
}

export interface Material {
  id: string;
  name: string;
  density: number;
  youngModulus: number;
  yieldStrength: number;
  thermalConductivity: number;
  costPerKg: number;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  description: string;
}
