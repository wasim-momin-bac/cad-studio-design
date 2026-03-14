import { AuthForm } from "@/components/platform/AuthForm";

export default function LoginPage() {
  return (
    <main className="px-4 py-12">
      <AuthForm mode="login" />
    </main>
  );
}
