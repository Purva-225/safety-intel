from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Text, Boolean
from sqlalchemy.orm import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://safetyuser:safetypass@localhost:5432/safetyintel")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# --- MODELS ---

class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id            = Column(Integer, primary_key=True, index=True)
    zone_id       = Column(String(10), index=True)
    zone_name     = Column(String(100))
    gas_co_ppm    = Column(Float)
    gas_h2s_ppm   = Column(Float)
    temperature_c = Column(Float)
    pressure_bar  = Column(Float)
    risk_score    = Column(Integer)
    risk_level    = Column(String(20))
    recorded_at   = Column(DateTime, default=datetime.utcnow)


class ActivePermit(Base):
    __tablename__ = "active_permits"

    id          = Column(Integer, primary_key=True, index=True)
    permit_id   = Column(String(30), unique=True, index=True)
    permit_type = Column(String(50))
    zone_id     = Column(String(10))
    zone_name   = Column(String(100))
    worker_name = Column(String(100))
    issued_at   = Column(String(20))
    expires_at  = Column(String(20))
    status      = Column(String(20), default="ACTIVE")
    danger_note = Column(Text, nullable=True)


class RiskAlert(Base):
    __tablename__ = "risk_alerts"

    id                  = Column(Integer, primary_key=True, index=True)
    overall_risk        = Column(String(20))
    compound_risks_json = Column(Text)   # JSON string
    safety_summary      = Column(Text)
    interventions_json  = Column(Text)   # JSON string
    created_at          = Column(DateTime, default=datetime.utcnow)
    acknowledged        = Column(Boolean, default=False)


class IncidentLog(Base):
    __tablename__ = "incident_log"

    id          = Column(Integer, primary_key=True, index=True)
    zone_id     = Column(String(10))
    zone_name   = Column(String(100))
    description = Column(Text)
    severity    = Column(String(20))
    logged_at   = Column(DateTime, default=datetime.utcnow)
    resolved    = Column(Boolean, default=False)


def init_db():
    """Create all tables and seed permit data"""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Seed permits if empty
    if db.query(ActivePermit).count() == 0:
        permits = [
            ActivePermit(
                permit_id="PTW-2026-001", permit_type="Hot Work",
                zone_id="Z3", zone_name="Gas Compressor Room",
                worker_name="Rajesh Kumar", issued_at="07:30 AM",
                expires_at="01:30 PM", status="ACTIVE",
                danger_note="HOT WORK near gas zone — CRITICAL overlap"
            ),
            ActivePermit(
                permit_id="PTW-2026-002", permit_type="Confined Space Entry",
                zone_id="Z1", zone_name="Coke Oven Battery A",
                worker_name="Amit Singh", issued_at="08:00 AM",
                expires_at="12:00 PM", status="ACTIVE",
                danger_note="Confined space during abnormal process conditions"
            ),
            ActivePermit(
                permit_id="PTW-2026-003", permit_type="Electrical Isolation",
                zone_id="Z5", zone_name="Maintenance Bay",
                worker_name="Priya Nair", issued_at="09:15 AM",
                expires_at="05:15 PM", status="ACTIVE",
                danger_note=None
            ),
            ActivePermit(
                permit_id="PTW-2026-004", permit_type="Chemical Handling",
                zone_id="Z6", zone_name="Chemical Storage",
                worker_name="Suresh Babu", issued_at="10:00 AM",
                expires_at="02:00 PM", status="ACTIVE",
                danger_note="Chemical handling during shift changeover"
            ),
        ]
        db.add_all(permits)
        db.commit()
        print("✅ Database seeded with permit data")

    db.close()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()