"use client";
import type { Permit, ZoneRisk } from "@/lib/simulator";

export default function PermitsPanel({
  permits,
  risks,
}: {
  permits: Permit[];
  risks: ZoneRisk[];
}) {
  const riskByZone = new Map(risks.map((r) => [r.zone_id, r]));

  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide">
          Active permits-to-work
        </h2>
        <span className="font-mono text-[11px] text-muted">
          {permits.length} active · PostgreSQL
        </span>
      </div>
      <div className="space-y-2">
        {permits.map((p) => {
          const zr = riskByZone.get(p.zone_id);
          const overlap = zr?.compound;
          return (
            <div
              key={p.permit_id}
              className={`rounded-lg border p-2.5 ${
                overlap ? "border-crit/50 bg-crit/5" : "border-line bg-panel2"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-muted">
                  {p.permit_id}
                </span>
                {overlap && (
                  <span className="rounded bg-crit/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-crit">
                    overlap detected
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-xs font-medium text-ink">
                {p.permit_type}{" "}
                <span className="text-muted">· {p.zone_name}</span>
              </div>
              <div className="mt-0.5 text-[11px] text-muted">
                {p.worker_name} · {p.issued_at}–{p.expires_at}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
