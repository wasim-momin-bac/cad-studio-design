"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authorizedFetch } from "@/lib/api/client";
import { supabaseClient } from "@/lib/supabase/client";
import type { AppRole, Permission } from "@/types/platform";

interface ProfilePayload {
  id: string;
  email: string | null;
  fullName: string;
}

interface ProjectPermissionRow {
  projectId: string;
  projectName: string;
  role: AppRole;
  permissions: Permission[];
}

interface AdminProjectMember {
  userId: string;
  role: AppRole;
  canComment: boolean;
  canExport: boolean;
  isOwner: boolean;
  email: string | null;
  fullName: string | null;
}

interface AdminProjectMembersGroup {
  projectId: string;
  projectName: string;
  members: AdminProjectMember[];
}

type OAuthProvider = "google" | "github";

interface OAuthIdentity {
  provider: string;
}

const missingSupabaseEnvMessage =
  "Supabase env vars are missing or invalid. Set NEXT_PUBLIC_SUPABASE_URL (http/https) and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.";

export function SettingsPanel() {
  const [profile, setProfile] = useState<ProfilePayload | null>(null);
  const [fullNameDraft, setFullNameDraft] = useState("");
  const [permissions, setPermissions] = useState<ProjectPermissionRow[]>([]);
  const [adminProjects, setAdminProjects] = useState<AdminProjectMembersGroup[]>([]);
  const [memberRoleDraft, setMemberRoleDraft] = useState<Record<string, AppRole>>({});
  const [identities, setIdentities] = useState<OAuthIdentity[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingRoleKey, setSavingRoleKey] = useState<string | null>(null);
  const [oauthBusy, setOauthBusy] = useState<OAuthProvider | null>(null);
  const [message, setMessage] = useState<string>("");

  const connectedProviders = useMemo(() => new Set(identities.map((identity) => identity.provider)), [identities]);

  const loadAll = useCallback(async () => {
    if (!supabaseClient) {
      setMessage(missingSupabaseEnvMessage);
      setLoading(false);
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const [profileRes, permissionsRes, membersRes, userRes] = await Promise.all([
        authorizedFetch("/api/settings/profile"),
        authorizedFetch("/api/settings/permissions"),
        authorizedFetch("/api/settings/members"),
        supabaseClient.auth.getUser(),
      ]);

      const profileJson = (await profileRes.json()) as { profile?: ProfilePayload; error?: string };
      if (!profileRes.ok) throw new Error(profileJson.error ?? "Failed to load profile.");

      const permissionsJson = (await permissionsRes.json()) as { permissions?: ProjectPermissionRow[]; error?: string };
      if (!permissionsRes.ok) throw new Error(permissionsJson.error ?? "Failed to load permissions.");

      const membersJson = (await membersRes.json()) as { projects?: AdminProjectMembersGroup[]; error?: string };
      if (!membersRes.ok) throw new Error(membersJson.error ?? "Failed to load project members.");

      const profileData = profileJson.profile ?? { id: "", email: "", fullName: "" };
      setProfile(profileData);
      setFullNameDraft(profileData.fullName ?? "");
      setPermissions(permissionsJson.permissions ?? []);
      const nextAdminProjects = membersJson.projects ?? [];
      setAdminProjects(nextAdminProjects);
      const nextDraft: Record<string, AppRole> = {};
      for (const project of nextAdminProjects) {
        for (const member of project.members) {
          nextDraft[`${project.projectId}:${member.userId}`] = member.role;
        }
      }
      setMemberRoleDraft(nextDraft);

      const userIdentities = (userRes.data.user?.identities ?? []) as OAuthIdentity[];
      setIdentities(userIdentities);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function saveProfile() {
    const trimmed = fullNameDraft.trim();
    if (!trimmed) {
      setMessage("Full name is required.");
      return;
    }
    setSavingProfile(true);
    setMessage("");
    try {
      const res = await authorizedFetch("/api/settings/profile", {
        method: "PATCH",
        body: JSON.stringify({ fullName: trimmed }),
      });
      const json = (await res.json()) as { profile?: ProfilePayload; error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to save profile.");
      setProfile(json.profile ?? null);
      setFullNameDraft(json.profile?.fullName ?? trimmed);
      setMessage("Profile updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to save profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function connectProvider(provider: OAuthProvider) {
    if (!supabaseClient) {
      setMessage(missingSupabaseEnvMessage);
      return;
    }

    setOauthBusy(provider);
    setMessage("");
    try {
      const authApi = supabaseClient.auth as unknown as {
        linkIdentity?: (args: { provider: OAuthProvider; options?: { redirectTo?: string } }) => Promise<{ error: { message: string } | null }>;
      };

      const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/settings` : undefined;
      if (typeof authApi.linkIdentity === "function") {
        const { error } = await authApi.linkIdentity({ provider, options: { redirectTo } });
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabaseClient.auth.signInWithOAuth({ provider, options: { redirectTo } });
        if (error) throw new Error(error.message);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : `Failed to connect ${provider}.`);
      setOauthBusy(null);
    }
  }

  async function saveMemberRole(projectId: string, userId: string) {
    const key = `${projectId}:${userId}`;
    const nextRole = memberRoleDraft[key];
    if (!nextRole) return;

    setSavingRoleKey(key);
    setMessage("");
    try {
      const res = await authorizedFetch("/api/settings/members", {
        method: "PATCH",
        body: JSON.stringify({
          projectId,
          userId,
          role: nextRole,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Failed to update member role.");
      setMessage("Member role updated.");
      await loadAll();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to update member role.");
    } finally {
      setSavingRoleKey(null);
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6">
      <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">Profile</h2>
        <p className="mt-1 text-sm text-slate-600">Manage your account identity used across projects.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="text-slate-700">Full Name</span>
            <Input value={fullNameDraft} onChange={(event) => setFullNameDraft(event.target.value)} disabled={loading || savingProfile} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-slate-700">Email</span>
            <Input value={profile?.email ?? ""} disabled />
          </label>
        </div>
        <div className="mt-3">
          <Button onClick={saveProfile} disabled={loading || savingProfile}>
            {savingProfile ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">OAuth Providers</h2>
        <p className="mt-1 text-sm text-slate-600">Connect external providers for login and SSO flows.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => connectProvider("google")}
            disabled={loading || oauthBusy !== null || connectedProviders.has("google")}
          >
            {connectedProviders.has("google") ? "Google Connected" : oauthBusy === "google" ? "Connecting..." : "Connect Google"}
          </Button>
          <Button
            variant="outline"
            onClick={() => connectProvider("github")}
            disabled={loading || oauthBusy !== null || connectedProviders.has("github")}
          >
            {connectedProviders.has("github") ? "GitHub Connected" : oauthBusy === "github" ? "Connecting..." : "Connect GitHub"}
          </Button>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">Role-Based Permissions</h2>
        <p className="mt-1 text-sm text-slate-600">Your effective project role and granted capabilities.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-medium">Project</th>
                <th className="py-2 pr-3 font-medium">Role</th>
                <th className="py-2 pr-3 font-medium">Permissions</th>
              </tr>
            </thead>
            <tbody>
              {permissions.map((row) => (
                <tr key={row.projectId} className="border-b border-slate-100">
                  <td className="py-2 pr-3 text-slate-800">{row.projectName}</td>
                  <td className="py-2 pr-3">
                    <span className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs uppercase tracking-wide text-slate-700">
                      {row.role}
                    </span>
                  </td>
                  <td className="py-2 pr-3">
                    <div className="flex flex-wrap gap-1">
                      {row.permissions.map((permission) => (
                        <span key={permission} className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                          {permission}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && permissions.length === 0 ? (
            <p className="py-3 text-sm text-slate-500">No project memberships found yet.</p>
          ) : null}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">Project Member Roles (Admin)</h2>
        <p className="mt-1 text-sm text-slate-600">Change project member roles where you have admin access.</p>
        <div className="mt-4 space-y-4">
          {adminProjects.map((project) => (
            <div key={project.projectId} className="rounded-lg border border-slate-200 p-3">
              <h3 className="font-medium text-slate-900">{project.projectName}</h3>
              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">Member</th>
                      <th className="py-2 pr-3 font-medium">Role</th>
                      <th className="py-2 pr-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {project.members.map((member) => {
                      const key = `${project.projectId}:${member.userId}`;
                      return (
                        <tr key={key} className="border-b border-slate-100">
                          <td className="py-2 pr-3 text-slate-800">
                            <div className="font-medium">
                              {member.fullName || member.email || member.userId}
                              {profile?.id === member.userId ? " (You)" : ""}
                              {member.isOwner ? " [Owner]" : ""}
                            </div>
                            <div className="text-xs text-slate-500">{member.email ?? member.userId}</div>
                          </td>
                          <td className="py-2 pr-3">
                            <select
                              value={memberRoleDraft[key] ?? member.role}
                              onChange={(event) =>
                                setMemberRoleDraft((state) => ({
                                  ...state,
                                  [key]: event.target.value as AppRole,
                                }))
                              }
                              className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-slate-500"
                              disabled={loading || savingRoleKey !== null}
                            >
                              <option value="admin">admin</option>
                              <option value="engineer">engineer</option>
                              <option value="viewer">viewer</option>
                            </select>
                          </td>
                          <td className="py-2 pr-3">
                            <Button
                              variant="outline"
                              onClick={() => saveMemberRole(project.projectId, member.userId)}
                              disabled={loading || savingRoleKey !== null || (memberRoleDraft[key] ?? member.role) === member.role}
                            >
                              {savingRoleKey === key ? "Saving..." : "Save"}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          {!loading && adminProjects.length === 0 ? (
            <p className="text-sm text-slate-500">No admin-managed projects found.</p>
          ) : null}
        </div>
      </section>

      {message ? <p className="text-sm text-slate-600">{message}</p> : null}
    </main>
  );
}
