"use client";

import { CADViewer } from "@/components/cad/cad-viewer";
import { ControlsPanel } from "@/components/cad/controls-panel";
import { AssemblyPanel } from "@/components/cad/assembly-panel";
import { TechnicalDrawings } from "@/components/cad/technical-drawings";
import { MaterialLibrary } from "@/components/cad/material-library";

export function ProjectShell() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1400px] flex-col gap-4 px-4 py-6 md:px-6 lg:py-8">
      <section className="rounded-2xl border border-sky-200 bg-gradient-to-r from-slate-900 via-slate-800 to-sky-900 p-5 text-slate-100">
        <p className="text-xs uppercase tracking-[0.22em] text-sky-200">Browser CAD Studio</p>
        <h1 className="mt-2 text-3xl font-semibold leading-tight">Parametric Modeling + Assemblies + Drawings</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">
          Create primitives, attach material properties, add assembly constraints, simulate motion, and export technical drawings.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <CADViewer />
          <TechnicalDrawings />
        </div>
        <div className="space-y-4">
          <ControlsPanel />
          <AssemblyPanel />
          <MaterialLibrary />
        </div>
      </section>
    </main>
  );
}
