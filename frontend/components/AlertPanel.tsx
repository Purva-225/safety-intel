"use client";
import type { ZoneRisk, GeminiRisk } from "@/lib/simulator";

// Render an array whose items may be plain strings or objects.
function asLines(items: unknown[] | undefined): string[] {
  if (!Array.isArray(items)) return [];
  return items.map((it) => {
    if (typeof it === "string") return it;
    if (it && typeof it === "object") {
      const o = it as Record<string, unknown>;
      for (const k of ["description", "risk", "detail", "summary", "text", "intervention", "action"]) {
        if (typeof o[k] === "string") return o[k] as string;
      }
      return (
        Object.values(o)
          .filter((v) => typeof v === "string")
          .join(" — ") || JSON.stringify(o)
      );
    }
    return String(it);
  });
}

export default function AlertPanel({
  risks,
  gemini,
  connected,
}: {
  risks: ZoneRisk[];
  gemini: GeminiRisk | null;
  connected: boolean;
}) {
  const ranked = [...risks].sort((a, b) => b.score - a.score);
  const top = ranked.filter((r) => r.level !== "SAFE").slice(0, 4);

  const compoundRisks = asLines(gemini?.compound_risks_detected);
  const interventions = asLines(gemini?.preemptive_interventions);
  const overall = (gemini?.overall_risk as string) || "";

  const overallTone = /crit|sever|high|danger/i.test(overall)
    ? "bg-crit/20 text-crit"
    : /elev|warn|med|moder/i.test(overall)
    ? "bg-warn/20 text-warn"
    : "bg-safe/20 text-safe";

  return (
    <div className="flex h-full flex-col rounded-xl border border-line bg-panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold tracking-wide">
          <span className="h-2 w-2 rounded-full bg-violet shadow-glow" />
          Risk intelligence
        </h2>
        <span
          className={`flex items-center gap-1.5 font-mono text-[10px] ${
            connected ? "text-safe" : "text-muted"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              connected ? "animate-pulse bg-safe" : "bg-muted"
            }`}
          />
          {connected ? "Gemini live" : "on-device"}
        </span>
      </div>

      {/* On-device compound + ranked alerts (always running) */}
      <div className="space-y-2">
        {top.length === 0 && (
          <p className="text-xs text-muted">
            All zones nominal. The engine is watching for hazard combinations.
          </p>
        )}
        {top.map((r) => (
          <div
            key={r.zone_id}
            className={`animate-fadeUp rounded-lg border p-3 ${
              r.level === "CRITICAL"
                ? "border-crit/50 bg-crit/5"
                : "border-warn/40 bg-warn/5"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-muted">
                {r.zone_id} · {r.zone_name}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                  r.level === "CRITICAL"
                    ? "bg-crit/20 text-crit"
                    : "bg-warn/20 text-warn"
                }`}
              >
                {r.level}
              </span>
            </div>
            <ul className="mt-1.5 space-y-1">
              {r.reasons.map((reason, i) => (
                <li key={i} className="text-xs leading-snug text-ink/90">
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Live Gemini verdict from the backend WebSocket */}
      <div className="mt-4 flex-1 border-t border-line pt-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wider text-muted">
            Gemini reasoning
          </span>
          {overall && (
            <span
              className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${overallTone}`}
            >
              {overall}
            </span>
          )}
        </div>

        <div className="max-h-48 space-y-2.5 overflow-y-auto pr-1">
          {!gemini && (
            <p className="font-mono text-[11px] text-muted">
              {connected
                ? "Waiting for the first risk verdict from the stream…"
                : "Backend stream not connected — on-device engine is scoring zones above. Start the FastAPI server to see live Gemini reasoning."}
            </p>
          )}

          {gemini?.safety_summary && (
            <p className="text-xs leading-relaxed text-ink/90">
              {gemini.safety_summary}
            </p>
          )}

          {compoundRisks.length > 0 && (
            <div>
              <div className="text-[10px] uppercase tracking-wider text-crit">
                Compound risks
              </div>
              <ul className="mt-1 space-y-1">
                {compoundRisks.map((c, i) => (
                  <li key={i} className="text-[11px] leading-snug text-ink/80">
                    • {c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {interventions.length > 0 && (
            <div>
              <div className="text-[10px] uppercase tracking-wider text-safe">
                Preemptive interventions
              </div>
              <ul className="mt-1 space-y-1">
                {interventions.map((c, i) => (
                  <li key={i} className="text-[11px] leading-snug text-ink/80">
                    → {c}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
