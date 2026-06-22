# SafetyIntel — Frontend (Next.js 14 + TypeScript + Tailwind)

Control-room dashboard for AI-Powered Industrial Safety Intelligence.
Connects to the FastAPI backend at http://localhost:8000.

## Run
    npm install
    npm run dev
Open http://localhost:3000  (keep the FastAPI backend running too)

## Data flow
- /permits      → active permits from PostgreSQL
- /ws/sensors   → LIVE WebSocket: real sensor fusion + Gemini risk verdict, every 4s
                  (the backend persists every reading + alert to PostgreSQL)
- If the socket is down, the dashboard falls back to an on-device simulation so it still demos.

## What it shows
- Plant heatmap: 8 zones, live risk score, CRITICAL zones pulse red
- Live telemetry chart: CO / H2S / Temperature
- Risk intelligence: on-device compound engine + live Gemini reasoning (overall risk, summary, compound risks, interventions)
- Active permits-to-work: from PostgreSQL; flags overlaps with live gas hazards

## The thesis (demo money-shot)
A gas hazard alone = warning. An active Hot Work permit alone = routine.
The two together in the same zone = the fatal chain (Visakhapatnam, Jan 2025).
SafetyIntel scores the COMBINATION — watch the Gas Compressor Room (Z3) where
PTW-2026-001 (Hot Work) is active: when gas climbs it goes COMPOUND CRITICAL.

## Deploy (optional)
Set NEXT_PUBLIC_API_URL to your public backend URL (see .env.local.example).
The frontend auto-derives the ws:// or wss:// URL from it.
