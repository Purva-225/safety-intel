"use client";
import type { ZoneRisk } from "@/lib/simulator";

export default function StatCards({ risks }: { risks: ZoneRisk[] }) {
  const critical = risks.filter((r) => r.level === "CRITICAL").length;
  const elevated = risks.filter((r) => r.level === "ELEVATED").length;
  const compound = risks.filter((r) => r.compound).length;
  const monitored = risks.length;

  const cards = [
    { label: "Zones monitored", value: monitored, tone: "text-ink" },
    { label: "Elevated", value: elevated, tone: "text-warn" },
    { label: "Critical", value: critical, tone: "text-crit" },
    {
      label: "Compound risks",
      value: compound,
      tone: compound > 0 ? "text-crit" : "text-safe",
      hint: "Two hazards overlapping",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map((c) => (
        <div
          key={c.label}
          className="rounded-xl border border-line bg-panel px-4 py-3"
        >
          <div className="text-[11px] uppercase tracking-wider text-muted">
            {c.label}
          </div>
          <div className={`mt-1 font-mono text-3xl font-semibold ${c.tone}`}>
            {c.value}
          </div>
          {c.hint && (
            <div className="mt-0.5 text-[10px] text-muted">{c.hint}</div>
          )}
        </div>
      ))}
    </div>
  );
}
