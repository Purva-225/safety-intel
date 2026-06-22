"use client";
import type { ZoneRisk } from "@/lib/simulator";

const tone: Record<string, { ring: string; dot: string; label: string }> = {
  SAFE: { ring: "border-line", dot: "bg-safe", label: "text-safe" },
  ELEVATED: { ring: "border-warn/40", dot: "bg-warn", label: "text-warn" },
  CRITICAL: { ring: "border-crit/60", dot: "bg-crit", label: "text-crit" },
};

export default function PlantHeatmap({
  risks,
  onSelect,
  selectedId,
}: {
  risks: ZoneRisk[];
  onSelect: (id: string) => void;
  selectedId: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide">Plant zones</h2>
        <span className="font-mono text-[11px] text-muted">
          multi-sensor fusion
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {risks.map((r) => {
          const t = tone[r.level];
          const isCrit = r.level === "CRITICAL";
          const selected = r.zone_id === selectedId;
          return (
            <button
              key={r.zone_id}
              onClick={() => onSelect(r.zone_id)}
              className={`relative overflow-hidden rounded-lg border bg-panel2 p-3 text-left transition
                ${t.ring} ${selected ? "ring-1 ring-violet" : ""}
                ${isCrit ? "animate-pulseRing shadow-critglow" : "hover:border-violet/40"}`}
            >
              {isCrit && (
                <span className="pointer-events-none absolute inset-x-0 top-0 h-8 animate-scan bg-gradient-to-b from-crit/20 to-transparent" />
              )}
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-muted">
                  {r.zone_id}
                </span>
                <span className={`h-2.5 w-2.5 rounded-full ${t.dot}`} />
              </div>
              <div className="mt-1 truncate text-xs font-medium text-ink">
                {r.zone_name}
              </div>
              <div className="mt-2 flex items-end justify-between">
                <span className={`font-mono text-lg font-semibold ${t.label}`}>
                  {r.score}
                </span>
                {r.compound && (
                  <span className="rounded bg-crit/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-crit">
                    compound
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
