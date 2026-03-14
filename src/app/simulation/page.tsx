import { SimulationPanel } from "@/components/platform/SimulationPanel";

export default function SimulationPage() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6">
      <h1 className="text-2xl font-semibold text-slate-900">Simulation Workspace</h1>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {["FEA", "Thermal", "Motion"].map((tab) => (
          <div key={tab} className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">
            {tab}
          </div>
        ))}
      </div>
      <SimulationPanel />
    </main>
  );
}
