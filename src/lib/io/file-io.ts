export type ImportFormat = "step" | "iges" | "stl" | "dwg";
export type ExportFormat = "stl" | "step" | "obj" | "dxf";

export interface ImportedModel {
  format: ImportFormat;
  name: string;
  payload: ArrayBuffer;
}

export async function importModel(file: File): Promise<ImportedModel> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const format = (["step", "iges", "stl", "dwg"].includes(ext) ? ext : "stl") as ImportFormat;
  return {
    format,
    name: file.name,
    payload: await file.arrayBuffer(),
  };
}

export function exportModel(format: ExportFormat, content: string) {
  return new Blob([content], { type: "application/octet-stream" });
}
