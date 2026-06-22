import random
import time

ZONES = [
    {"id": "Z1", "name": "Coke Oven Battery A",  "x": 120, "y": 150, "type": "high_risk"},
    {"id": "Z2", "name": "Blast Furnace #2",      "x": 320, "y": 180, "type": "high_risk"},
    {"id": "Z3", "name": "Gas Compressor Room",   "x": 500, "y": 250, "type": "critical"},
    {"id": "Z4", "name": "Control Room",           "x": 680, "y": 130, "type": "safe"},
    {"id": "Z5", "name": "Maintenance Bay",        "x": 200, "y": 380, "type": "medium_risk"},
    {"id": "Z6", "name": "Chemical Storage",       "x": 420, "y": 420, "type": "high_risk"},
    {"id": "Z7", "name": "Shift Office",           "x": 750, "y": 380, "type": "safe"},
    {"id": "Z8", "name": "Loading Dock",           "x": 600, "y": 480, "type": "medium_risk"},
]

def _simulate_zone(zone):
    t = zone["type"]
    if t == "critical":
        co, h2s, temp, pres = random.uniform(30, 95), random.uniform(10, 40), random.uniform(55, 90), random.uniform(1.3, 1.8)
    elif t == "high_risk":
        co, h2s, temp, pres = random.uniform(5, 45), random.uniform(2, 18), random.uniform(40, 70), random.uniform(1.1, 1.5)
    elif t == "medium_risk":
        co, h2s, temp, pres = random.uniform(0, 20), random.uniform(0, 8), random.uniform(28, 50), random.uniform(1.0, 1.2)
    else:
        co, h2s, temp, pres = random.uniform(0, 8), random.uniform(0, 2), random.uniform(22, 35), random.uniform(0.98, 1.05)

    score = 0
    if co > 50:    score += 40
    elif co > 25:  score += 20
    if h2s > 20:   score += 35
    elif h2s > 10: score += 15
    if temp > 70:  score += 15
    if pres > 1.5: score += 10

    level = "CRITICAL" if score >= 60 else "HIGH" if score >= 30 else "MEDIUM" if score >= 15 else "LOW"

    return {
        "zone_id":       zone["id"],
        "zone_name":     zone["name"],
        "x":             zone["x"],
        "y":             zone["y"],
        "timestamp":     int(time.time()),
        "gas_co_ppm":    round(co, 1),
        "gas_h2s_ppm":   round(h2s, 1),
        "temperature_c": round(temp, 1),
        "pressure_bar":  round(pres, 3),
        "risk_score":    score,
        "risk_level":    level,
    }

def generate_sensor_data():
    return [_simulate_zone(z) for z in ZONES]

def get_initial_zones():
    return ZONES