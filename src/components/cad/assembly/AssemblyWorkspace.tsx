"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AssemblyToolbar } from "@/components/cad/assembly/AssemblyToolbar";
import { AssemblyTree } from "@/components/cad/assembly/AssemblyTree";
import { ConstraintEditor } from "@/components/cad/assembly/ConstraintEditor";
import { authorizedFetch } from "@/lib/api/client";
import { createEmptyAssembly } from "@/lib/cad/assemblyEngine";
import { detectPartCollisions } from "@/lib/cad/collision";
import type { Assembly, Axis, Constraint, ConstraintType, Part, PartLibraryType } from "@/lib/cad/assemblyTypes";
import { createRealtimeChannel } from "@/lib/realtime/supabase";
import { supabaseClient } from "@/lib/supabase/client";
import { useAssemblyStore } from "@/store/assemblyStore";

const AssemblyScene = dynamic(
  () => import("@/components/cad/assembly/AssemblyScene").then((mod) => mod.AssemblyScene),
  {
    ssr: false,
    loading: () => <div className="h-[68vh] min-h-[420px] w-full rounded-xl border border-slate-200 bg-slate-100 shadow-sm" />,
  },
);

interface ProjectRow {
  id: string;
  name: string;
}

interface AssemblyRow {
  id: string;
  project_id: string;
  name: string;
  assembly_json: Record<string, unknown> | null;
}

interface ConstraintRow {
  id: string;
  constraint_type: ConstraintType;
  part_a: string;
  part_b: string;
  axis: Axis | null;
  distance: number | null;
}

function parseParts(value: unknown): Part[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Part => Boolean(item) && typeof item === "object" && "id" in item)
    .map((item) => ({
      ...item,
      mesh: null,
    }));
}

function mapConstraintRow(row: ConstraintRow): Constraint {
  return {
    id: row.id,
    type: row.constraint_type,
    partA: row.part_a,
    partB: row.part_b,
    axis: row.axis ?? undefined,
    distance: row.distance ?? undefined,
  };
}

function toAssemblyPayload(assembly: Assembly) {
  return {
    name: assembly.name,
    parts: assembly.parts.map((part) => ({
      id: part.id,
      name: part.name,
      position: part.position,
      rotation: part.rotation,
      mass: part.mass,
      libraryType: part.libraryType,
      parentPartId: part.parentPartId ?? null,
    })),
    constraints: assembly.constraints.map((constraint) => ({
      id: constraint.id,
      type: constraint.type,
      partA: constraint.partA,
      partB: constraint.partB,
      axis: constraint.axis ?? null,
      distance: constraint.distance ?? null,
    })),
  };
}

export function AssemblyWorkspace() {
  const {
    assembly,
    simulationRunning,
    setSimulationRunning,
    hydrateAssembly,
    replaceAssemblyFromRemote,
    setConstraints,
    addPart,
    removePart,
    setPartParent,
    addConstraint,
    updateConstraint,
    removeConstraint,
  } = useAssemblyStore();

  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [assemblies, setAssemblies] = useState<AssemblyRow[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedAssemblyId, setSelectedAssemblyId] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [activeUsers, setActiveUsers] = useState(1);
  const savingTimerRef = useRef<number | null>(null);
  const skipNextAutosaveRef = useRef(false);

  const collisionCount = useMemo(() => detectPartCollisions(assembly.parts).length, [assembly.parts]);

  const loadConstraints = useCallback(
    async (assemblyId: string) => {
      const response = await authorizedFetch(`/api/constraints?assemblyId=${assemblyId}`);
      const json = (await response.json()) as { constraints?: ConstraintRow[]; error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to load constraints.");
      setConstraints((json.constraints ?? []).map(mapConstraintRow));
    },
    [setConstraints],
  );

  const loadAssemblies = useCallback(
    async (projectId: string) => {
      const response = await authorizedFetch(`/api/assemblies?projectId=${projectId}`);
      const json = (await response.json()) as { assemblies?: AssemblyRow[]; error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to load assemblies.");

      const rows = json.assemblies ?? [];
      setAssemblies(rows);

      let selected = rows[0];
      if (!selected) {
        const created = createEmptyAssembly("Main Assembly");
        const createResponse = await authorizedFetch("/api/assemblies", {
          method: "POST",
          body: JSON.stringify({
            projectId,
            name: created.name,
            assemblyJson: toAssemblyPayload(created),
          }),
        });
        const createJson = (await createResponse.json()) as { assembly?: AssemblyRow; error?: string };
        if (!createResponse.ok || !createJson.assembly) throw new Error(createJson.error ?? "Failed to create assembly.");
        selected = createJson.assembly;
        setAssemblies([selected]);
      }

      setSelectedAssemblyId(selected.id);
      const parsed: Assembly = {
        id: selected.id,
        name: selected.name,
        parts: parseParts(selected.assembly_json?.parts),
        constraints: [],
      };
      hydrateAssembly(parsed, { projectId, assemblyId: selected.id });
      await loadConstraints(selected.id);
    },
    [hydrateAssembly, loadConstraints],
  );

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setMessage("");
      try {
        const response = await authorizedFetch("/api/projects");
        const json = (await response.json()) as { projects?: ProjectRow[]; error?: string };
        if (!response.ok) throw new Error(json.error ?? "Failed to load projects.");

        const rows = json.projects ?? [];
        setProjects(rows);
        if (rows.length === 0) {
          setMessage("No projects found. Create a project first.");
          return;
        }

        const first = rows[0];
        setSelectedProjectId(first.id);
        await loadAssemblies(first.id);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Failed to load assembly workspace.");
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, [loadAssemblies]);

  useEffect(() => {
    if (!selectedAssemblyId || !selectedProjectId) return;
    if (skipNextAutosaveRef.current) {
      skipNextAutosaveRef.current = false;
      return;
    }
    if (savingTimerRef.current) window.clearTimeout(savingTimerRef.current);
    savingTimerRef.current = window.setTimeout(() => {
      void (async () => {
        try {
          await authorizedFetch("/api/assemblies", {
            method: "PATCH",
            body: JSON.stringify({
              assemblyId: selectedAssemblyId,
              name: assembly.name,
              assemblyJson: toAssemblyPayload(assembly),
            }),
          });
        } catch {
          // non-blocking autosave
        }
      })();
    }, 450);

    return () => {
      if (savingTimerRef.current) window.clearTimeout(savingTimerRef.current);
    };
  }, [assembly, selectedAssemblyId, selectedProjectId]);

  useEffect(() => {
    if (!selectedAssemblyId) return;
    const channel = createRealtimeChannel(`assembly-sync:${selectedAssemblyId}`);
    if (!channel) return;

    channel.on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "assemblies",
        filter: `id=eq.${selectedAssemblyId}`,
      },
      (payload) => {
        const row = payload.new as AssemblyRow;
        const nextParts = parseParts(row.assembly_json?.parts);
        skipNextAutosaveRef.current = true;
        replaceAssemblyFromRemote({ name: row.name, parts: nextParts });
      },
    );

    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "constraints",
        filter: `assembly_id=eq.${selectedAssemblyId}`,
      },
      (payload) => {
        if (payload.eventType === "INSERT") {
          const row = payload.new as ConstraintRow;
          addConstraint({
            id: row.id,
            type: row.constraint_type,
            partA: row.part_a,
            partB: row.part_b,
            axis: row.axis ?? undefined,
            distance: row.distance ?? undefined,
          });
          return;
        }
        if (payload.eventType === "UPDATE") {
          const row = payload.new as ConstraintRow;
          updateConstraint(row.id, {
            type: row.constraint_type,
            partA: row.part_a,
            partB: row.part_b,
            axis: row.axis ?? undefined,
            distance: row.distance ?? undefined,
          });
          return;
        }
        if (payload.eventType === "DELETE") {
          const row = payload.old as { id: string };
          removeConstraint(row.id);
        }
      },
    );

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const count = Object.keys(state).length;
        setActiveUsers(Math.max(count, 1));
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
  }, [addConstraint, removeConstraint, replaceAssemblyFromRemote, selectedAssemblyId, updateConstraint]);

  async function handleCreateAssembly() {
    if (!selectedProjectId) return;
    const response = await authorizedFetch("/api/assemblies", {
      method: "POST",
      body: JSON.stringify({
        projectId: selectedProjectId,
        name: `Assembly ${assemblies.length + 1}`,
        assemblyJson: toAssemblyPayload(createEmptyAssembly(`Assembly ${assemblies.length + 1}`)),
      }),
    });
    const json = (await response.json()) as { assembly?: AssemblyRow; error?: string };
    if (!response.ok || !json.assembly) {
      setMessage(json.error ?? "Failed to create assembly.");
      return;
    }
    setAssemblies((prev) => [json.assembly!, ...prev]);
    setSelectedAssemblyId(json.assembly.id);
    hydrateAssembly({ id: json.assembly.id, name: json.assembly.name, parts: [], constraints: [] }, { projectId: selectedProjectId, assemblyId: json.assembly.id });
    setConstraints([]);
  }

  async function handleAssemblyChange(assemblyId: string) {
    setSelectedAssemblyId(assemblyId);
    const selected = assemblies.find((item) => item.id === assemblyId);
    if (!selected) return;
    hydrateAssembly(
      {
        id: selected.id,
        name: selected.name,
        parts: parseParts(selected.assembly_json?.parts),
        constraints: [],
      },
      { projectId: selectedProjectId, assemblyId: selected.id },
    );
    await loadConstraints(selected.id);
  }

  async function handleAddPart(libraryType: PartLibraryType, parentPartId?: string) {
    addPart(libraryType, { parentPartId });
  }

  async function handleRemovePart(partId: string) {
    removePart(partId);
  }

  async function handlePartParentChange(partId: string, parentPartId?: string) {
    setPartParent(partId, parentPartId);
  }

  async function handleAddConstraint(input: { type: ConstraintType; partA: string; partB: string; axis?: Axis; distance?: number }) {
    if (!selectedAssemblyId) return;
    const response = await authorizedFetch("/api/constraints", {
      method: "POST",
      body: JSON.stringify({
        assemblyId: selectedAssemblyId,
        constraintType: input.type,
        partA: input.partA,
        partB: input.partB,
        axis: input.axis,
        distance: input.distance,
      }),
    });
    const json = (await response.json()) as { constraint?: ConstraintRow; error?: string };
    if (!response.ok || !json.constraint) {
      setMessage(json.error ?? "Failed to add constraint.");
      return;
    }
    addConstraint({
      id: json.constraint.id,
      type: json.constraint.constraint_type,
      partA: json.constraint.part_a,
      partB: json.constraint.part_b,
      axis: json.constraint.axis ?? undefined,
      distance: json.constraint.distance ?? undefined,
    });
  }

  async function handleConstraintChange(constraintId: string, patch: Partial<{ type: ConstraintType; axis: Axis; distance: number }>) {
    updateConstraint(constraintId, patch);
    const response = await authorizedFetch("/api/constraints", {
      method: "PATCH",
      body: JSON.stringify({
        constraintId,
        constraintType: patch.type,
        axis: patch.axis,
        distance: patch.distance,
      }),
    });
    if (!response.ok) {
      const json = (await response.json().catch(() => null)) as { error?: string } | null;
      setMessage(json?.error ?? "Failed to update constraint.");
    }
  }

  async function handleRemoveConstraint(constraintId: string) {
    removeConstraint(constraintId);
    const response = await authorizedFetch(`/api/constraints?constraintId=${constraintId}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      const json = (await response.json().catch(() => null)) as { error?: string } | null;
      setMessage(json?.error ?? "Failed to delete constraint.");
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1600px] flex-col gap-4 px-4 py-5">
      <section className="rounded-xl border border-slate-200 bg-gradient-to-r from-slate-900 to-slate-700 p-4 text-white shadow-sm">
        <p className="text-xs uppercase tracking-[0.22em] text-slate-200">Assembly Design Module</p>
        <h1 className="mt-1 text-2xl font-semibold">Mechanical Assemblies with Constraints + Physics</h1>
        <p className="mt-2 text-sm text-slate-200">
          Insert parts, define mates/revolute/slider joints, simulate motion, and detect collisions.
        </p>
      </section>

      <AssemblyToolbar
        projectOptions={projects}
        assemblyOptions={assemblies.map((item) => ({ id: item.id, name: item.name }))}
        selectedProjectId={selectedProjectId}
        selectedAssemblyId={selectedAssemblyId}
        simulationRunning={simulationRunning}
        collisionCount={collisionCount}
        activeUsers={activeUsers}
        onProjectChange={async (projectId) => {
          setSelectedProjectId(projectId);
          await loadAssemblies(projectId);
        }}
        onAssemblyChange={handleAssemblyChange}
        onCreateAssembly={handleCreateAssembly}
        onAddPart={handleAddPart}
        onAddConstraint={handleAddConstraint}
        onSimulationToggle={setSimulationRunning}
      />

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[320px_1fr_300px]">
        <AssemblyTree onRemovePart={handleRemovePart} onRemoveConstraint={handleRemoveConstraint} onPartParentChange={handlePartParentChange} />
        <AssemblyScene />
        <ConstraintEditor onConstraintChange={handleConstraintChange} />
      </section>

      {loading ? <p className="text-sm text-slate-600">Loading assembly workspace...</p> : null}
      {message ? <p className="text-sm text-slate-700">{message}</p> : null}
    </main>
  );
}
