from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from datetime import datetime
import asyncio
import json

from database import init_db, get_db, SensorReading, ActivePermit, RiskAlert, IncidentLog
from sensor_sim import generate_sensor_data, get_initial_zones
from risk_engine import analyze_compound_risk

app = FastAPI(title="SafetyIntel API — ET AI Hackathon 2026")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    init_db()
    print("✅ SafetyIntel API started. DB initialized.")


# --- REST ENDPOINTS ---

@app.get("/")
def root():
    return {"status": "SafetyIntel running", "version": "1.0.0"}


@app.get("/zones")
def zones():
    return get_initial_zones()


@app.get("/permits")
def get_permits(db: Session = Depends(get_db)):
    permits = db.query(ActivePermit).filter(ActivePermit.status == "ACTIVE").all()
    return [
        {
            "permit_id":   p.permit_id,
            "permit_type": p.permit_type,
            "zone_id":     p.zone_id,
            "zone_name":   p.zone_name,
            "worker_name": p.worker_name,
            "issued_at":   p.issued_at,
            "expires_at":  p.expires_at,
            "status":      p.status,
            "danger_note": p.danger_note,
        }
        for p in permits
    ]


@app.get("/alerts/history")
def alert_history(limit: int = 20, db: Session = Depends(get_db)):
    alerts = db.query(RiskAlert).order_by(RiskAlert.created_at.desc()).limit(limit).all()
    return [
        {
            "id":             a.id,
            "overall_risk":   a.overall_risk,
            "safety_summary": a.safety_summary,
            "created_at":     a.created_at.isoformat(),
            "acknowledged":   a.acknowledged,
            "compound_risks": json.loads(a.compound_risks_json),
            "interventions":  json.loads(a.interventions_json),
        }
        for a in alerts
    ]


@app.get("/sensors/history")
def sensor_history(zone_id: str = None, limit: int = 50, db: Session = Depends(get_db)):
    q = db.query(SensorReading).order_by(SensorReading.recorded_at.desc())
    if zone_id:
        q = q.filter(SensorReading.zone_id == zone_id)
    readings = q.limit(limit).all()
    return [
        {
            "zone_id":       r.zone_id,
            "zone_name":     r.zone_name,
            "gas_co_ppm":    r.gas_co_ppm,
            "gas_h2s_ppm":   r.gas_h2s_ppm,
            "temperature_c": r.temperature_c,
            "pressure_bar":  r.pressure_bar,
            "risk_level":    r.risk_level,
            "recorded_at":   r.recorded_at.isoformat(),
        }
        for r in readings
    ]


@app.post("/alerts/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(RiskAlert).filter(RiskAlert.id == alert_id).first()
    if alert:
        alert.acknowledged = True
        db.commit()
        return {"status": "acknowledged"}
    return {"status": "not found"}


@app.get("/incidents")
def get_incidents(db: Session = Depends(get_db)):
    logs = db.query(IncidentLog).order_by(IncidentLog.logged_at.desc()).limit(30).all()
    return [
        {
            "id":          l.id,
            "zone_id":     l.zone_id,
            "zone_name":   l.zone_name,
            "description": l.description,
            "severity":    l.severity,
            "logged_at":   l.logged_at.isoformat(),
            "resolved":    l.resolved,
        }
        for l in logs
    ]


# --- WEBSOCKET (Live Streaming) ---

@app.websocket("/ws/sensors")
async def websocket_sensors(websocket: WebSocket):
    await websocket.accept()
    db = next(get_db())
    try:
        while True:
            # Generate sensor data
            sensors = generate_sensor_data()

            # Save to PostgreSQL
            for s in sensors:
                db.add(SensorReading(
                    zone_id=s["zone_id"],
                    zone_name=s["zone_name"],
                    gas_co_ppm=s["gas_co_ppm"],
                    gas_h2s_ppm=s["gas_h2s_ppm"],
                    temperature_c=s["temperature_c"],
                    pressure_bar=s["pressure_bar"],
                    risk_score=s["risk_score"],
                    risk_level=s["risk_level"],
                    recorded_at=datetime.utcnow(),
                ))
            db.commit()

            # Get permits from DB
            permits_raw = db.query(ActivePermit).filter(ActivePermit.status == "ACTIVE").all()
            permits = [
                {
                    "permit_id": p.permit_id, "permit_type": p.permit_type,
                    "zone_id": p.zone_id, "zone_name": p.zone_name,
                    "worker_name": p.worker_name, "expires_at": p.expires_at,
                }
                for p in permits_raw
            ]

            # Run Gemini compound risk analysis
            risk = await analyze_compound_risk(sensors, permits)

            # Save alert to PostgreSQL
            alert = RiskAlert(
                overall_risk=risk.get("overall_risk", "UNKNOWN"),
                compound_risks_json=json.dumps(risk.get("compound_risks_detected", [])),
                safety_summary=risk.get("safety_summary", ""),
                interventions_json=json.dumps(risk.get("preemptive_interventions", [])),
            )
            db.add(alert)
            db.commit()

            # Stream to frontend
            await websocket.send_text(json.dumps({
                "sensors": sensors,
                "risk":    risk,
                "permits": permits,
            }))

            await asyncio.sleep(4)

    except WebSocketDisconnect:
        print("Client disconnected")
    except Exception as e:
        print(f"WebSocket error: {e}")
    finally:
        db.close()