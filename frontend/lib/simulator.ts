// Client-side telemetry simulator + compound-risk engine.
// Drives the live charts and heatmap so the demo is always "alive",
// and cross-references real permits (from the backend) against live
// gas/temperature readings to surface COMPOUND risks — the core thesis.

export type Permit = {
  permit_id: string;
  permit_type: string;
  zone_id: string;
  zone_name: string;
  worker_name: string;
  issued_at: string;
  expires_at: string;
  status: string;
  danger_note: string | null;
};

export type Reading = {
  zone_id: string;
  zone_name: string;
  co: number; // ppm
  h2s: number; // ppm
  temp: number; // °C
  pressure: number; // bar
};

export type RiskLevel = "SAFE" | "ELEVATED" | "CRITICAL";

export type ZoneRisk = {
  zone_id: string;
  zone_name: string;
  level: RiskLevel;
  score: number; // 0–100
  reasons: string[];
  reading: Reading;
  permit?: Permit;
  compound: boolean; // true when 2+ hazards overlap
};

export const ZONES: { id: string; name: string }[] = [
  { id: "Z1", name: "Coke Oven Battery A" },
  { id: "Z2", name: "Blast Furnace" },
  { id: "Z3", name: "Gas Compressor Room" },
  { id: "Z4", name: "Sinter Plant" },
  { id: "Z5", name: "Maintenance Bay" },
  { id: "Z6", name: "Chemical Storage" },
  { id: "Z7", name: "Rolling Mill" },
  { id: "Z8", name: "Central Control" },
];

// Hazard thresholds (illustrative, OSHA-inspired ceilings)
const TH = {
  coWarn: 35,
  coCrit: 100,
  h2sWarn: 10,
  h2sCrit: 20,
  tempWarn: 55,
  tempCrit: 75,
};

type Phase = Record<string, number>;
const phase: Phase = {};
ZONES.forEach((z, i) => (phase[z.id] = i * 0.7));

// Demo escalation: after `spikeAfter` ticks we force a gas spike in Z3
// (which has the active Hot Work permit) to trigger a compound CRITICAL.
let tick = 0;

export function nextReadings(spikeZone = "Z3", spikeAfter = 6): Reading[] {
  tick += 1;
  return ZONES.map((z) => {
    phase[z.id] += 0.35 + Math.random() * 0.1;
    const wave = Math.sin(phase[z.id]);
    let co = 8 + wave * 6 + Math.random() * 5;
    let h2s = 2 + Math.abs(wave) * 3 + Math.random() * 1.5;
    let temp = 32 + wave * 8 + Math.random() * 4;
    const pressure = 1.0 + Math.abs(Math.sin(phase[z.id] * 0.5)) * 0.6;

    // forced demo spike
    if (z.id === spikeZone && tick >= spikeAfter) {
      const ramp = Math.min(1, (tick - spikeAfter) / 4);
      co += 110 * ramp + Math.random() * 8;
      h2s += 22 * ramp;
      temp += 30 * ramp;
    }

    return {
      zone_id: z.id,
      zone_name: z.name,
      co: Math.max(0, +co.toFixed(1)),
      h2s: Math.max(0, +h2s.toFixed(1)),
      temp: +temp.toFixed(1),
      pressure: +pressure.toFixed(2),
    };
  });
}

export function resetSim() {
  tick = 0;
}

export function assessZone(reading: Reading, permit?: Permit): ZoneRisk {
  const reasons: string[] = [];
  let score = 0;

  // --- single-sensor signals ---
  if (reading.co >= TH.coCrit) {
    score += 45;
    reasons.push(`CO at ${reading.co} ppm — well past safe ceiling`);
  } else if (reading.co >= TH.coWarn) {
    score += 20;
    reasons.push(`CO rising (${reading.co} ppm)`);
  }

  if (reading.h2s >= TH.h2sCrit) {
    score += 35;
    reasons.push(`H₂S at ${reading.h2s} ppm — immediately dangerous`);
  } else if (reading.h2s >= TH.h2sWarn) {
    score += 15;
    reasons.push(`H₂S elevated (${reading.h2s} ppm)`);
  }

  if (reading.temp >= TH.tempCrit) {
    score += 20;
    reasons.push(`Temperature ${reading.temp}°C`);
  } else if (reading.temp >= TH.tempWarn) {
    score += 8;
  }

  // --- compound signal: gas hazard + active high-risk permit ---
  const gasHazard = reading.co >= TH.coWarn || reading.h2s >= TH.h2sWarn;
  const hotPermit =
    permit &&
    permit.status === "ACTIVE" &&
    /hot work|confined|chemical/i.test(permit.permit_type);

  let compound = false;
  if (gasHazard && hotPermit) {
    compound = true;
    score += 30;
    reasons.unshift(
      `COMPOUND: live gas hazard overlapping an active "${permit!.permit_type}" permit (${permit!.permit_id}) — exactly the chain that caused fatalities at Visakhapatnam.`
    );
  }

  score = Math.min(100, Math.round(score));
  let level: RiskLevel = "SAFE";
  if (score >= 60) level = "CRITICAL";
  else if (score >= 25) level = "ELEVATED";

  return {
    zone_id: reading.zone_id,
    zone_name: reading.zone_name,
    level,
    score,
    reasons,
    reading,
    permit,
    compound,
  };
}

export function assessAll(readings: Reading[], permits: Permit[]): ZoneRisk[] {
  const byZone = new Map(permits.map((p) => [p.zone_id, p]));
  return readings.map((r) => assessZone(r, byZone.get(r.zone_id)));
}

// --- Backend (WebSocket) interop ---
// The FastAPI /ws/sensors stream sends sensor items with these field names.
export type BackendSensor = {
  zone_id: string;
  zone_name: string;
  gas_co_ppm: number;
  gas_h2s_ppm: number;
  temperature_c: number;
  pressure_bar: number;
  risk_score?: number;
  risk_level?: string;
};

// Gemini risk verdict streamed alongside the sensors.
export type GeminiRisk = {
  overall_risk?: string;
  safety_summary?: string;
  compound_risks_detected?: unknown[];
  preemptive_interventions?: unknown[];
  [k: string]: unknown;
};

export type WsFrame = {
  sensors?: BackendSensor[];
  risk?: GeminiRisk;
  permits?: unknown[];
};

// Convert backend sensor fields into our Reading shape.
export function normalizeSensors(sensors: BackendSensor[]): Reading[] {
  return sensors.map((s) => ({
    zone_id: s.zone_id,
    zone_name: s.zone_name,
    co: +(+s.gas_co_ppm).toFixed(1),
    h2s: +(+s.gas_h2s_ppm).toFixed(1),
    temp: +(+s.temperature_c).toFixed(1),
    pressure: +(+s.pressure_bar).toFixed(2),
  }));
}
