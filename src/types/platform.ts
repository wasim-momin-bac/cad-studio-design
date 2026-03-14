export type AppRole = "admin" | "engineer" | "viewer";
export type Permission = "view" | "comment" | "edit" | "export";
export type SimulationType = "structural" | "thermal" | "modal" | "motion";
export type MachineType = "milling" | "turning" | "printing3d";

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  timeline: Record<string, unknown>;
  createdAt: string;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: AppRole;
  canComment: boolean;
  canExport: boolean;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: "todo" | "in_progress" | "blocked" | "done";
  assigneeId?: string;
  dueDate?: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  description: string;
  dueDate?: string;
}

export interface ModelDefinition {
  id: string;
  projectId: string;
  name: string;
  modelJson: Record<string, unknown>;
  parameters: Record<string, number>;
}

export interface AssemblyDefinition {
  id: string;
  projectId: string;
  name: string;
  assemblyJson: Record<string, unknown>;
}

export interface MaterialRecord {
  id: string;
  name: string;
  density: number;
  tensileStrength: number;
  thermalConductivity: number;
  costPerKg: number;
}

export interface SimulationRecord {
  id: string;
  projectId: string;
  modelId?: string;
  simulationType: SimulationType;
  status: "queued" | "running" | "completed" | "failed";
  inputJson: Record<string, unknown>;
  resultJson: Record<string, unknown>;
}

export interface ToolpathRecord {
  id: string;
  projectId: string;
  modelId?: string;
  machineType: MachineType;
  settings: Record<string, unknown>;
  gcode: string;
}

export interface VersionRecord {
  id: string;
  projectId: string;
  modelId?: string;
  parentVersionId?: string;
  branchName: string;
  snapshot: Record<string, unknown>;
}
