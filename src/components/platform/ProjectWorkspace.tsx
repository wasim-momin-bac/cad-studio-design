"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { authorizedFetch } from "@/lib/api/client";
import { createRealtimeChannel } from "@/lib/realtime/supabase";
import { supabaseClient } from "@/lib/supabase/client";

interface ProjectRow {
  id: string;
  name: string;
  description: string;
}

interface TaskRow {
  id: string;
  title: string;
  description: string;
  status: string;
}

interface MilestoneRow {
  id: string;
  title: string;
  description: string;
  due_date: string | null;
}

interface CommentRow {
  id: string;
  body: string;
  created_at: string;
}

interface ActivityLogRow {
  id: string;
  event_type: string;
  created_at: string;
}

export function ProjectWorkspace({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<ProjectRow | null>(null);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [milestones, setMilestones] = useState<MilestoneRow[]>([]);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRow[]>([]);
  const [taskTitle, setTaskTitle] = useState("");
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [activeCollaborators, setActiveCollaborators] = useState(1);

  const activityLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    [],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setMessage("");
    try {
      const [projectRes, taskRes, milestoneRes, commentRes, logRes] = await Promise.all([
        authorizedFetch("/api/projects"),
        authorizedFetch(`/api/tasks?projectId=${projectId}`),
        authorizedFetch(`/api/milestones?projectId=${projectId}`),
        authorizedFetch(`/api/comments?projectId=${projectId}`),
        authorizedFetch(`/api/activity-logs?projectId=${projectId}`),
      ]);

      const projectsJson = (await projectRes.json()) as { projects?: ProjectRow[]; error?: string };
      if (!projectRes.ok) throw new Error(projectsJson.error ?? "Failed to load project.");
      const selectedProject = (projectsJson.projects ?? []).find((item) => item.id === projectId) ?? null;
      setProject(selectedProject);

      const tasksJson = (await taskRes.json()) as { tasks?: TaskRow[]; error?: string };
      if (!taskRes.ok) throw new Error(tasksJson.error ?? "Failed to load tasks.");
      setTasks(tasksJson.tasks ?? []);

      const milestonesJson = (await milestoneRes.json()) as { milestones?: MilestoneRow[]; error?: string };
      if (!milestoneRes.ok) throw new Error(milestonesJson.error ?? "Failed to load milestones.");
      setMilestones(milestonesJson.milestones ?? []);

      const commentsJson = (await commentRes.json()) as { comments?: CommentRow[]; error?: string };
      if (!commentRes.ok) throw new Error(commentsJson.error ?? "Failed to load comments.");
      setComments(commentsJson.comments ?? []);

      const logsJson = (await logRes.json()) as { activityLogs?: ActivityLogRow[]; error?: string };
      if (!logRes.ok) throw new Error(logsJson.error ?? "Failed to load activity logs.");
      setActivityLogs(logsJson.activityLogs ?? []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to load project workspace.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const channel = createRealtimeChannel(`project-sync:${projectId}`);
    if (!channel) return;

    const reload = () => void loadAll();
    for (const table of ["tasks", "milestones", "comments", "activity_logs"] as const) {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
          filter: `project_id=eq.${projectId}`,
        },
        reload,
      );
    }

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        setActiveCollaborators(Math.max(Object.keys(state).length, 1));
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
  }, [loadAll, projectId]);

  async function createTask() {
    const title = taskTitle.trim();
    if (!title) return;
    setMessage("");
    try {
      const response = await authorizedFetch("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ projectId, title }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to create task.");
      setTaskTitle("");
      await loadAll();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to create task.");
    }
  }

  async function createMilestone() {
    const title = milestoneTitle.trim();
    if (!title) return;
    setMessage("");
    try {
      const response = await authorizedFetch("/api/milestones", {
        method: "POST",
        body: JSON.stringify({ projectId, title }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to create milestone.");
      setMilestoneTitle("");
      await loadAll();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to create milestone.");
    }
  }

  async function createComment() {
    const body = commentBody.trim();
    if (!body) return;
    setMessage("");
    try {
      const response = await authorizedFetch("/api/comments", {
        method: "POST",
        body: JSON.stringify({ projectId, body }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to create comment.");
      setCommentBody("");
      await loadAll();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to create comment.");
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6">
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h1 className="text-2xl font-semibold text-slate-900">{project?.name ?? `Project ${projectId}`}</h1>
        <p className="mt-1 text-sm text-slate-600">{project?.description || "Timeline, tasks, milestones, members, and design reviews."}</p>
        <p className="mt-2 inline-flex rounded border border-sky-300 bg-sky-50 px-2 py-1 text-xs text-sky-700">{activeCollaborators} collaborators online</p>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-slate-900">Tasks</h2>
          <div className="mt-3 flex gap-2">
            <input
              value={taskTitle}
              onChange={(event) => setTaskTitle(event.target.value)}
              placeholder="Task title"
              className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
            />
            <button type="button" onClick={createTask} className="rounded-md border border-slate-300 px-3 text-sm">
              Add
            </button>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            {tasks.map((task) => (
              <li key={task.id} className="rounded border border-slate-200 p-2">
                <div className="font-medium">{task.title}</div>
                <div className="text-xs text-slate-500">{task.status}</div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-slate-900">Milestones</h2>
          <div className="mt-3 flex gap-2">
            <input
              value={milestoneTitle}
              onChange={(event) => setMilestoneTitle(event.target.value)}
              placeholder="Milestone title"
              className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
            />
            <button type="button" onClick={createMilestone} className="rounded-md border border-slate-300 px-3 text-sm">
              Add
            </button>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            {milestones.map((milestone) => (
              <li key={milestone.id} className="rounded border border-slate-200 p-2">
                <div className="font-medium">{milestone.title}</div>
                <div className="text-xs text-slate-500">{milestone.due_date ?? "No due date"}</div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-slate-900">Comments</h2>
          <div className="mt-3 flex gap-2">
            <input
              value={commentBody}
              onChange={(event) => setCommentBody(event.target.value)}
              placeholder="Write a comment"
              className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm"
            />
            <button type="button" onClick={createComment} className="rounded-md border border-slate-300 px-3 text-sm">
              Add
            </button>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            {comments.map((comment) => (
              <li key={comment.id} className="rounded border border-slate-200 p-2">
                {comment.body}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">Activity Log</h2>
        <ul className="mt-3 space-y-2 text-sm text-slate-700">
          {activityLogs.map((log) => (
            <li key={log.id} className="rounded border border-slate-200 p-2">
              <span className="font-medium">{log.event_type}</span>
              <span className="ml-2 text-xs text-slate-500">{activityLabel.format(new Date(log.created_at))}</span>
            </li>
          ))}
        </ul>
        {!loading && activityLogs.length === 0 ? <p className="mt-3 text-sm text-slate-500">No recent events.</p> : null}
      </section>

      {message ? <p className="text-sm text-slate-700">{message}</p> : null}
      {loading ? <p className="text-sm text-slate-600">Loading project workspace...</p> : null}
    </main>
  );
}
