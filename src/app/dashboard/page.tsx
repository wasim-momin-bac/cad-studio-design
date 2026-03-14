import Link from "next/link";

export default function DashboardPage() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6">
      <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
      <p className="text-sm text-slate-600">Projects, tasks, milestones, activity logs, and workspace snapshots.</p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[
          { title: "Projects", href: "/projects" },
          { title: "Editor", href: "/editor" },
          { title: "Simulation Workspace", href: "/simulation" },
        ].map((card) => (
          <Link key={card.href} href={card.href} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:bg-slate-50">
            {card.title}
          </Link>
        ))}
      </div>
    </main>
  );
}
