"use client";

interface TimelineEntry {
  id: string;
  action: string;
  time: string;
}

export function TimelineHistory({ entries }: { entries: TimelineEntry[] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900">Timeline History</h3>
      <p className="mt-1 text-xs text-slate-500">Design history, rollback, and branch tracking.</p>
      <div className="mt-3 space-y-2">
        {entries.length === 0 ? <p className="text-xs text-slate-500">No timeline events.</p> : null}
        {entries.map((entry) => (
          <div key={entry.id} className="rounded-md border border-slate-200 px-2 py-1 text-xs">
            <p className="font-medium text-slate-700">{entry.action}</p>
            <p className="text-slate-500">{entry.time}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
