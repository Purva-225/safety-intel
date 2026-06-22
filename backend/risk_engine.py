import httpx
import json
import os
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
# New "AQ." auth keys must go in the x-goog-api-key header, NOT as ?key=...
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent"


async def analyze_compound_risk(sensors: list, permits: list) -> dict:
    danger_zones = [s for s in sensors if s["risk_level"] in ("HIGH", "CRITICAL")]
    danger_zone_ids = {z["zone_id"] for z in danger_zones}
    risky_permits = [p for p in permits if p["zone_id"] in danger_zone_ids]

    sensor_summary = "\n".join([
        f"- {s['zone_name']}: CO={s['gas_co_ppm']}ppm, H2S={s['gas_h2s_ppm']}ppm, "
        f"Temp={s['temperature_c']}C, Pressure={s['pressure_bar']}bar -> {s['risk_level']}"
        for s in danger_zones
    ]) or "No high-risk zones currently active."

    permit_summary = "\n".join([
        f"- {p['permit_id']} [{p['permit_type']}] in {p['zone_name']} by {p['worker_name']} until {p['expires_at']}"
        for p in risky_permits
    ]) or "No active permits in danger zones."

    prompt = f"""You are an Industrial Safety AI for a steel plant in India. Analyze these real-time sensor readings and active work permits to detect COMPOUND RISKS - dangerous combinations that no single sensor would flag alone. This is life-critical analysis.

SENSOR READINGS (High/Critical zones only):
{sensor_summary}

ACTIVE PERMITS IN THESE ZONES:
{permit_summary}

Respond ONLY with a valid JSON object - no markdown, no backticks, no explanation outside the JSON:
{{
  "overall_risk": "CRITICAL|HIGH|MEDIUM|LOW",
  "compound_risks_detected": [
    {{
      "title": "short risk name",
      "zone": "zone name",
      "description": "1-2 sentence explanation of why this combination is dangerous",
      "immediate_action": "specific action to take RIGHT NOW"
    }}
  ],
  "safety_summary": "2-3 sentence overall plant safety status for the shift supervisor",
  "preemptive_interventions": ["action 1", "action 2", "action 3"]
}}"""

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                GEMINI_URL,
                headers={
                    "Content-Type": "application/json",
                    "x-goog-api-key": GEMINI_API_KEY,
                },
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {
                        "temperature": 0.2,
                        "maxOutputTokens": 1024,
                    },
                },
            )
            if resp.status_code != 200:
                print(f"Gemini HTTP {resp.status_code}: {resp.text[:300]}")
            resp.raise_for_status()
            data = resp.json()
            raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
            clean = raw_text.strip().replace("```json", "").replace("```", "").strip()
            return json.loads(clean)

    except Exception as e:
        print(f"Gemini API error: {e}")
        return {
            "overall_risk": "HIGH" if danger_zones else "MEDIUM",
            "compound_risks_detected": [
                {
                    "title": "Multi-Sensor Compound Risk",
                    "zone": danger_zones[0]["zone_name"] if danger_zones else "Multiple Zones",
                    "description": "Elevated gas levels detected alongside active work permits. This combination exceeds single-sensor threshold logic.",
                    "immediate_action": "Suspend all hot work permits and evacuate non-essential workers from affected zones immediately.",
                }
            ] if danger_zones else [],
            "safety_summary": f"AI engine temporarily unavailable. {len(danger_zones)} high-risk zones flagged. Manual supervisor review required urgently.",
            "preemptive_interventions": [
                "Manually verify all permit-to-work statuses",
                "Cross-check gas detector calibration logs",
                "Alert shift supervisor and initiate manual safety sweep",
            ],
        }