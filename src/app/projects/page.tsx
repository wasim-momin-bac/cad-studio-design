"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { authorizedFetch } from "@/lib/api/client";

interface ProjectRow {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState("");

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setMessage("");
    try {
      const response = await authorizedFetch("/api/projects");
      const json = (await response.json()) as { projects?: ProjectRow[]; error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to load projects.");
      setProjects(json.projects ?? []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  async function createProject() {
    const trimmed = name.trim();
    if (!trimmed) {
      setMessage("Project name is required.");
      return;
    }

    setCreating(true);
    setMessage("");
    try {
      const response = await authorizedFetch("/api/projects", {
        method: "POST",
        body: JSON.stringify({
          name: trimmed,
          description: description.trim(),
        }),
      });
      const json = (await response.json()) as { project?: ProjectRow; error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to create project.");
      setName("");
      setDescription("");
      await loadProjects();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to create project.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h1 className="text-2xl font-semibold text-slate-900">Projects</h1>
        <p className="mt-1 text-sm text-slate-600">Create and manage engineering projects in your workspace.</p>
        <div className="mt-3 grid gap-2 md:grid-cols-[1fr_2fr_auto]">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Project name"
            className="h-10 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-slate-500"
          />
          <input
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Description"
            className="h-10 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-slate-500"
          />
          <button
            type="button"
            onClick={createProject}
            disabled={creating}
            className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-60"
          >
            {creating ? "Creating..." : "New Project"}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {loading ? <p className="text-sm text-slate-600">Loading projects...</p> : null}
        {!loading && projects.length === 0 ? <p className="text-sm text-slate-600">No projects found.</p> : null}
        {projects.map((project) => (
          <Link key={project.id} href={`/project/${project.id}`} className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="font-semibold text-slate-900">{project.name}</h2>
            <p className="text-sm text-slate-600">{project.description || "No description"}</p>
          </Link>
        ))}
      </div>

      {message ? <p className="text-sm text-slate-700">{message}</p> : null}
    </main>
  );
}
