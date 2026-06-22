import type { Permit } from "./simulator";

// Backend base URL. Override with NEXT_PUBLIC_API_URL in .env.local for deploy.
export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Permits live in PostgreSQL on the FastAPI backend.
export async function getPermits(): Promise<Permit[]> {
  try {
    const res = await fetch(`${API_BASE}/permits`, { cache: "no-store" });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (e) {
    console.warn("getPermits failed, using fallback:", e);
    return FALLBACK_PERMITS;
  }
}

// WebSocket URL for the live sensor + Gemini stream.
export function wsUrl(): string {
  const base = API_BASE.replace(/^http/, "ws");
  return `${base}/ws/sensors`;
}

// Used only if the backend is unreachable, so the dashboard still demos.
const FALLBACK_PERMITS: Permit[] = [
  {
    permit_id: "PTW-2026-001",
    permit_type: "Hot Work",
    zone_id: "Z3",
    zone_name: "Gas Compressor Room",
    worker_name: "Rajesh Kumar",
    issued_at: "07:30 AM",
    expires_at: "01:30 PM",
    status: "ACTIVE",
    danger_note: "HOT WORK near gas zone — CRITICAL overlap",
  },
  {
    permit_id: "PTW-2026-002",
    permit_type: "Confined Space Entry",
    zone_id: "Z1",
    zone_name: "Coke Oven Battery A",
    worker_name: "Amit Singh",
    issued_at: "08:00 AM",
    expires_at: "12:00 PM",
    status: "ACTIVE",
    danger_note: "Confined space during abnormal process conditions",
  },
  {
    permit_id: "PTW-2026-003",
    permit_type: "Electrical Isolation",
    zone_id: "Z5",
    zone_name: "Maintenance Bay",
    worker_name: "Priya Nair",
    issued_at: "09:15 AM",
    expires_at: "05:15 PM",
    status: "ACTIVE",
    danger_note: null,
  },
  {
    permit_id: "PTW-2026-004",
    permit_type: "Chemical Handling",
    zone_id: "Z6",
    zone_name: "Chemical Storage",
    worker_name: "Suresh Babu",
    issued_at: "10:00 AM",
    expires_at: "02:00 PM",
    status: "ACTIVE",
    danger_note: "Chemical handling during shift changeover",
  },
];
