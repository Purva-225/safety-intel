"use client";
import { useEffect, useRef, useState } from "react";
import {
  ZONES,
  nextReadings,
  assessAll,
  normalizeSensors,
  resetSim,
  type Permit,
  type ZoneRisk,
  type Reading,
  type GeminiRisk,
  type WsFrame,
} from "@/lib/simulator";
import { getPermits, wsUrl } from "@/lib/api";
import StatCards from "@/components/StatCards";
import PlantHeatmap from "@/components/PlantHeatmap";
import SensorChart, { type ChartPoint } from "@/components/SensorChart";
import AlertPanel from "@/components/AlertPanel";
import PermitsPanel from "@/components/PermitsPanel";

const HISTORY = 16;

export default function Dashboard() {
  const [permits, setPermits] = useState<Permit[]>([]);
  const [risks, setRisks] = useState<ZoneRisk[]>([]);
  const [selectedZone, setSelectedZone] = useState("Z3");
  const [series, setSeries] = useState<Record<string, ChartPoint[]>>({});
  const [gemini, setGemini] = useState<GeminiRisk | null>(null);
  const [connected, setConnected] = useState(false);

  const permitsRef = useRef<Permit[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const fallbackRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const connectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Push a fresh batch of readings into chart series.
  const pushSeries = (readings: Reading[]) => {
    const stamp = new Date().toLocaleTimeString("en-GB", {
      minute: "2-digit",
      second: "2-digit",
    });
    setSeries((prev) => {
      const next = { ...prev };
      for (const r of readings) {
        const point: ChartPoint = { t: stamp, co: r.co, h2s: r.h2s, temp: r.temp };
        next[r.zone_id] = [...(prev[r.zone_id] || []), point].slice(-HISTORY);
      }
      return next;
    });
  };

  const applyReadings = (readings: Reading[]) => {
    setRisks(assessAll(readings, permitsRef.current));
    pushSeries(readings);
  };

  // --- client-side fallback simulation ---
  const startFallback = () => {
    if (fallbackRef.current) return;
    resetSim();
    const tickOnce = () => applyReadings(nextReadings("Z3", 6));
    tickOnce();
    fallbackRef.current = setInterval(tickOnce, 2000);
  };
  const stopFallback = () => {
    if (fallbackRef.current) {
      clearInterval(fallbackRef.current);
      fallbackRef.current = null;
    }
  };

  // --- live WebSocket to the FastAPI backend ---
  const connectWs = () => {
    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl());
    } catch {
      startFallback();
      return;
    }
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      stopFallback();
      if (connectTimer.current) clearTimeout(connectTimer.current);
    };

    ws.onmessage = (ev) => {
      try {
        const frame = JSON.parse(ev.data) as WsFrame;
        if (Array.isArray(frame.sensors) && frame.sensors.length) {
          applyReadings(normalizeSensors(frame.sensors));
        }
        if (frame.risk) setGemini(frame.risk);
      } catch {
        /* ignore malformed frame */
      }
    };

    ws.onerror = () => {
      setConnected(false);
      startFallback();
    };

    ws.onclose = () => {
      setConnected(false);
      startFallback();
    };
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const p = await getPermits();
      if (cancelled) return;
      permitsRef.current = p;
      setPermits(p);
      connectWs();
      // If the socket hasn't connected within 5s, show simulated data anyway.
      connectTimer.current = setTimeout(() => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
          startFallback();
        }
      }, 5000);
    })();

    return () => {
      cancelled = true;
      stopFallback();
      if (connectTimer.current) clearTimeout(connectTimer.current);
      wsRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = risks.find((r) => r.zone_id === selectedZone);
  const selectedName =
    selected?.zone_name ||
    ZONES.find((z) => z.id === selectedZone)?.name ||
    selectedZone;

  return (
    <main className="min-h-screen grid-bg">
      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* Header */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-violet/50 bg-violetdim/40 shadow-glow">
              <span className="font-mono text-sm font-bold text-violet">SI</span>
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">SafetyIntel</h1>
              <p className="text-[11px] text-muted">
                Zero-Harm Operations · compound risk detection
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-line bg-panel px-3 py-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                connected ? "animate-pulse bg-safe" : "bg-warn"
              }`}
            />
            <span className="font-mono text-[11px] text-muted">
              {connected
                ? "live stream · /ws/sensors"
                : "stream offline · demo data"}
            </span>
          </div>
        </header>

        {/* KPI row */}
        <StatCards risks={risks} />

        {/* Main grid */}
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <PlantHeatmap
              risks={risks}
              onSelect={setSelectedZone}
              selectedId={selectedZone}
            />
            <SensorChart
              zoneId={selectedZone}
              zoneName={selectedName}
              data={series[selectedZone] || []}
            />
          </div>

          <div className="space-y-4">
            <AlertPanel risks={risks} gemini={gemini} connected={connected} />
          </div>
        </div>

        <div className="mt-4">
          <PermitsPanel permits={permits} risks={risks} />
        </div>

        <footer className="mt-6 text-center text-[11px] text-muted">
          Multi-sensor fusion + permit-to-work correlation · prototype for
          AI-Powered Industrial Safety Intelligence
        </footer>
      </div>
    </main>
  );
}
