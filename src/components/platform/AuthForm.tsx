"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseClient } from "@/lib/supabase/client";
import { syncCurrentUserProfile } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AuthFormProps {
  mode: "login" | "signup";
}

const missingSupabaseEnvMessage =
  "Supabase env vars are missing or invalid. Set NEXT_PUBLIC_SUPABASE_URL (http/https) and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.";

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string>("");

  async function handleEmailAuth() {
    if (!supabaseClient) {
      setMessage(missingSupabaseEnvMessage);
      return;
    }

    try {
      if (mode === "signup") {
        const { data, error } = await supabaseClient.auth.signUp({ email, password });
        if (error) {
          setMessage(error.message);
          return;
        }
        if (data.session) {
          await syncCurrentUserProfile();
          router.push("/dashboard");
          return;
        }
        setMessage("Signup started. Check your email.");
        return;
      }

      const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage(error.message);
        return;
      }
      await syncCurrentUserProfile();
      router.push("/dashboard");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication failed.");
    }
  }

  async function handleOAuth(provider: "github" | "google") {
    if (!supabaseClient) {
      setMessage(missingSupabaseEnvMessage);
      return;
    }
    const { error } = await supabaseClient.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: typeof window !== "undefined" ? `${window.location.origin}/dashboard` : undefined,
      },
    });
    if (error) setMessage(error.message);
  }

  return (
    <section className="mx-auto w-full max-w-md rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h1 className="text-xl font-semibold text-slate-900">{mode === "login" ? "Login" : "Create account"}</h1>
      <div className="mt-3 space-y-2">
        <Input placeholder="email@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
        <Input type="password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} />
      </div>
      <div className="mt-3 flex gap-2">
        <Button onClick={handleEmailAuth}>{mode === "login" ? "Login" : "Signup"}</Button>
        <Button variant="outline" onClick={() => handleOAuth("google")}>
          Google
        </Button>
        <Button variant="outline" onClick={() => handleOAuth("github")}>
          GitHub
        </Button>
      </div>
      {message ? <p className="mt-3 text-xs text-slate-600">{message}</p> : null}
    </section>
  );
}
