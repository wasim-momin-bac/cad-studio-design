import { ToolpathViewer } from "@/components/platform/ToolpathViewer";

export default function CamPage() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6">
      <h1 className="text-2xl font-semibold text-slate-900">CAM Workspace</h1>
      <p className="text-sm text-slate-600">Milling, turning, and additive toolpath generation.</p>
      <ToolpathViewer />
    </main>
  );
}
