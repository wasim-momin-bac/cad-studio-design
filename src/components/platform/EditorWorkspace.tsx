"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SketchEditor } from "@/components/platform/SketchEditor";
import { ConstraintPanel } from "@/components/platform/ConstraintPanel";
import { MaterialSelector } from "@/components/platform/MaterialSelector";
import { SimulationPanel } from "@/components/platform/SimulationPanel";
import { ToolpathViewer } from "@/components/platform/ToolpathViewer";
import { TimelineHistory } from "@/components/platform/TimelineHistory";
import { authorizedFetch } from "@/lib/api/client";
import { createId } from "@/lib/utils";
import { createRealtimeChannel } from "@/lib/realtime/supabase";
import { supabaseClient } from "@/lib/supabase/client";
import {
  createDemoParametricModel,
  derivePreviewSpec,
  rebuildModelWithParameters,
  type FeatureNode,
  type ParametricModel,
  type SketchEntity,
} from "@/lib/cad/parametricEngine";

const ModelViewer = dynamic(
  () => import("@/components/platform/ModelViewer").then((mod) => mod.ModelViewer),
  {
    ssr: false,
    loading: () => <div className="h-[52vh] min-h-[360px] rounded-xl border border-slate-200 bg-slate-100 shadow-sm" />,
  },
);

const nav = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/projects", label: "Projects" },
  { href: "/editor", label: "Editor" },
  { href: "/assembly", label: "Assembly" },
  { href: "/simulation", label: "Simulation" },
  { href: "/cam", label: "CAM" },
  { href: "/settings", label: "Settings" },
];

interface ProjectRow {
  id: string;
  name: string;
}

interface ModelRow {
  id: string;
  project_id: string;
  name: string;
  model_json: Record<string, unknown>;
  parameters: Record<string, number>;
  updated_at: string;
}

interface TimelineEntry {
  id: string;
  action: string;
  time: string;
}

function toParametricModel(model: ModelRow): ParametricModel {
  const json = model.model_json ?? {};
  return {
    id: model.id,
    name: typeof json.name === "string" ? json.name : model.name,
    parameters: model.parameters ?? {},
    sketches: Array.isArray(json.sketches) ? (json.sketches as SketchEntity[]) : [],
    features: Array.isArray(json.features) ? (json.features as FeatureNode[]) : [],
  };
}

export function EditorWorkspace() {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [models, setModels] = useState<ModelRow[]>([]);
  const [selectedModelId, setSelectedModelId] = useState("");
  const [model, setModel] = useState<ParametricModel | null>(null);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [activeCollaborators, setActiveCollaborators] = useState(1);
  const remoteAppliedRef = useRef(false);

  const previewSpec = useMemo(() => (model ? derivePreviewSpec(model) : derivePreviewSpec(createDemoParametricModel())), [model]);

  const loadModels = useCallback(async (projectId: string) => {
    const modelRes = await authorizedFetch(`/api/models?projectId=${projectId}`);
    const modelsJson = (await modelRes.json()) as { models?: ModelRow[]; error?: string };
    if (!modelRes.ok) throw new Error(modelsJson.error ?? "Failed to load models.");

    const rows = modelsJson.models ?? [];
    setModels(rows);

    if (rows.length > 0) {
      const selected = rows[0];
      setSelectedModelId(selected.id);
      setModel(toParametricModel(selected));
      setTimeline([
        {
          id: createId(),
          action: "Loaded model from Supabase",
          time: new Date(selected.updated_at).toLocaleString(),
        },
      ]);
      return;
    }

    const demo = createDemoParametricModel();
    const createRes = await authorizedFetch("/api/models", {
      method: "POST",
      body: JSON.stringify({
        projectId,
        name: demo.name,
        modelJson: {
          name: demo.name,
          sketches: demo.sketches,
          features: demo.features,
        },
        parameters: demo.parameters,
      }),
    });
    const createJson = (await createRes.json()) as { model?: ModelRow; error?: string };
    if (!createRes.ok || !createJson.model) throw new Error(createJson.error ?? "Failed to bootstrap model.");
    setModels([createJson.model]);
    setSelectedModelId(createJson.model.id);
    setModel(toParametricModel(createJson.model));
    setTimeline([
      {
        id: createId(),
        action: "Created initial parametric model",
        time: new Date().toLocaleString(),
      },
    ]);
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setMessage("");
      try {
        const projectRes = await authorizedFetch("/api/projects");
        const projectJson = (await projectRes.json()) as { projects?: ProjectRow[]; error?: string };
        if (!projectRes.ok) throw new Error(projectJson.error ?? "Failed to load projects.");
        const rows = projectJson.projects ?? [];
        setProjects(rows);

        if (rows.length === 0) {
          setMessage("Create a project first in Projects page to start parametric modeling.");
          return;
        }

        const first = rows[0];
        setSelectedProjectId(first.id);
        await loadModels(first.id);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Failed to load editor workspace.");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [loadModels]);

  useEffect(() => {
    if (!selectedModelId) return;
    const channel = createRealtimeChannel(`models:${selectedModelId}`);
    if (!channel) return;

    channel.on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "models",
        filter: `id=eq.${selectedModelId}`,
      },
      (payload) => {
        const next = payload.new as ModelRow;
        const nextModel = toParametricModel(next);
        remoteAppliedRef.current = true;
        setModel(nextModel);
        setTimeline((prev) => [{ id: createId(), action: "Remote model update synced", time: new Date().toLocaleTimeString() }, ...prev].slice(0, 25));
      },
    );

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const count = Object.keys(state).length;
        setActiveCollaborators(Math.max(count, 1));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          const { data } = supabaseClient ? await supabaseClient.auth.getUser() : { data: { user: null } };
          const userId = data?.user?.id ?? `guest-${Math.random().toString(36).slice(2, 8)}`;
          await channel.track({
            userId,
            onlineAt: new Date().toISOString(),
          });
        }
      });

    return () => {
      void channel.unsubscribe();
    };
  }, [selectedModelId]);

  const updateParam = useCallback((key: "length" | "width" | "radius" | "angle", value: number) => {
    setModel((prev) => {
      if (!prev) return prev;
      const next = rebuildModelWithParameters(prev, { [key]: value });
      return next;
    });
    setTimeline((prev) => [{ id: createId(), action: `Parameter ${key} changed to ${value}`, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 25));
  }, []);

  const addFeature = useCallback((type: FeatureNode["type"]) => {
    setModel((prev) => {
      if (!prev) return prev;
      const nextFeature: FeatureNode = {
        id: createId(),
        type,
        inputRefs: prev.sketches.length > 0 ? [prev.sketches[0].id] : [],
        params: type === "extrude" ? { depth: "width / 3" } : {},
      };
      return { ...prev, features: [...prev.features, nextFeature] };
    });
    setTimeline((prev) => [{ id: createId(), action: `Feature added: ${type}`, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 25));
  }, []);

  const addLine = useCallback(() => {
    setModel((prev) => {
      if (!prev) return prev;
      const length = Number(prev.parameters.length ?? 100);
      const nextSketch: SketchEntity = {
        id: createId(),
        type: "line",
        points: [
          [0, 0],
          [length, 0],
        ],
      };
      return { ...prev, sketches: [...prev.sketches, nextSketch] };
    });
    setTimeline((prev) => [{ id: createId(), action: "Sketch line added", time: new Date().toLocaleTimeString() }, ...prev].slice(0, 25));
  }, []);

  const addCircle = useCallback(() => {
    setModel((prev) => {
      if (!prev) return prev;
      const radius = Number(prev.parameters.radius ?? 6);
      const nextSketch: SketchEntity = {
        id: createId(),
        type: "circle",
        points: [
          [0, 0],
          [radius, 0],
        ],
      };
      return { ...prev, sketches: [...prev.sketches, nextSketch] };
    });
    setTimeline((prev) => [{ id: createId(), action: "Sketch circle added", time: new Date().toLocaleTimeString() }, ...prev].slice(0, 25));
  }, []);

  const saveModel = useCallback(async () => {
    if (!model || !selectedModelId) return;
    setSaving(true);
    setMessage("");
    try {
      const response = await authorizedFetch("/api/models", {
        method: "PATCH",
        body: JSON.stringify({
          modelId: selectedModelId,
          name: model.name,
          modelJson: {
            name: model.name,
            sketches: model.sketches,
            features: model.features,
          },
          parameters: model.parameters,
        }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to save model.");
      setTimeline((prev) => [{ id: createId(), action: "Model saved to Supabase", time: new Date().toLocaleTimeString() }, ...prev].slice(0, 25));
      setMessage("Model saved.");
      remoteAppliedRef.current = false;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to save model.");
    } finally {
      setSaving(false);
    }
  }, [model, selectedModelId]);

  const featureTypes: FeatureNode["type"][] = ["extrude", "revolve", "loft", "fillet", "chamfer", "boolean"];

  return (
    <main className="mx-auto w-full max-w-[1700px] space-y-4 px-4 py-5">
      <header className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg font-semibold text-slate-900">Cloud CAD Platform</h1>
          <div className="ml-auto flex flex-wrap gap-2 text-xs">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="rounded border border-slate-300 px-2 py-1 hover:bg-slate-100">
                {item.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-4">
          <label className="text-xs text-slate-700">
            Project
            <select
              className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2"
              value={selectedProjectId}
              onChange={async (event) => {
                const projectId = event.target.value;
                setSelectedProjectId(projectId);
                setSelectedModelId("");
                setModel(null);
                try {
                  await loadModels(projectId);
                } catch (error) {
                  setMessage(error instanceof Error ? error.message : "Failed to load models.");
                }
              }}
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-slate-700">
            Model
            <select
              className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2"
              value={selectedModelId}
              onChange={(event) => {
                const id = event.target.value;
                setSelectedModelId(id);
                const selected = models.find((item) => item.id === id);
                if (selected) setModel(toParametricModel(selected));
              }}
            >
              {models.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={saveModel} disabled={saving || !model} className="mt-5 h-9 rounded-md bg-slate-900 px-3 text-xs text-white disabled:opacity-60">
            {saving ? "Saving..." : "Save Model"}
          </button>
          <div className="mt-5 flex items-center gap-2 text-xs">
            <span className="rounded border border-sky-300 bg-sky-50 px-2 py-1 text-sky-700">{activeCollaborators} collaborators</span>
            {message ? <p className="text-slate-600">{message}</p> : null}
          </div>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <ModelViewer spec={previewSpec} features={model?.features ?? []} />
          <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900">Parametric Controls</h3>
            <p className="mt-1 text-xs text-slate-500">Updating parameters rebuilds the model immediately.</p>
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              {(["length", "width", "radius", "angle"] as const).map((key) => (
                <label key={key} className="text-xs text-slate-700">
                  {key}
                  <input
                    type="number"
                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2"
                    value={Number(model?.parameters[key] ?? 0)}
                    onChange={(event) => updateParam(key, Number(event.target.value))}
                    disabled={!model}
                  />
                </label>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {featureTypes.map((type) => (
                <button key={type} type="button" onClick={() => addFeature(type)} className="rounded border border-slate-300 px-2 py-1 text-xs">
                  + {type}
                </button>
              ))}
            </div>
          </section>
          <SketchEditor sketches={model?.sketches ?? []} onAddLine={addLine} onAddCircle={addCircle} />
        </div>
        <div className="space-y-4">
          <ConstraintPanel />
          <MaterialSelector />
          <SimulationPanel />
          <ToolpathViewer />
          <TimelineHistory entries={timeline} />
        </div>
      </section>
      {loading ? <p className="text-sm text-slate-500">Loading workspace...</p> : null}
    </main>
  );
}
