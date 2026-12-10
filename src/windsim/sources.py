"""Explicit data-source policy. Dataset mode never contacts an upstream provider."""
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from datetime import datetime, timezone
from time import monotonic
from typing import Literal

from src.windsim import live_data as live

DataMode = Literal["dataset", "live"]
_cache: dict[tuple[str, str], tuple[float, dict]] = {}


def weather(cfg, mode: DataMode):
    if mode == "dataset":
        return {
            "source": "Saved illustrative summer scenario", "source_mode": "dataset",
            "measurement_kind": "illustrative", "fetched_at_utc": None, "stale": True,
            "current": {"time": "2025-07-01T16:00:00+02:00", "wind_speed_m_s": 4.0,
                        "wind_direction_deg": 170.0, "temperature_c": 36.0, "cloud_cover_pct": 15.0},
        }
    result = live.fetch_live_weather(cfg)
    if result.get("source_mode") != "live":
        raise ValueError("Weather provider unavailable. Retry or select Saved datasets.")
    return result


def air_stations(mode: DataMode):
    if mode == "dataset":
        return {"source": "Existing illustrative station fixtures", "source_mode": "dataset",
                "measurement_kind": "illustrative", "units": "µg/m³", "fetched_at_utc": None,
                "stations": [{**s, "source": "Illustrative fixture", "timestamp": None, "timestamps": {}}
                             for s in deepcopy(live.FALLBACK_STATIONS)]}
    result = live.fetch_luchtmeetnet_rotterdam()
    if not result.get("stations"):
        raise ValueError("Chemical measurements unavailable. Retry or select Saved datasets.")
    return result


def context(cfg, mode: DataMode, refresh: bool = False):
    key = (cfg.id, mode)
    if not refresh and key in _cache and monotonic() - _cache[key][0] < 300:
        return deepcopy(_cache[key][1])
    errors = []
    results = {}
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs = {"weather": pool.submit(weather, cfg, mode), "air_stations": pool.submit(air_stations, mode)}
        for name, job in jobs.items():
            try:
                results[name] = job.result()
            except ValueError as exc:
                results[name] = None
                errors.append(str(exc))
    available = sum(value is not None for value in results.values())
    status = "ready" if available == 2 else "partial" if available else "unavailable"
    if mode == "live" and available == 2:
        readings = results["air_stations"]
        if (readings.get("available_readings", 0) < readings.get("expected_readings", 0)
                or any(s.get(field) is None for s in readings["stations"]
                       for field in ("no2_ug_m3", "pm25_ug_m3", "pm10_ug_m3"))):
            status = "partial"
            errors.append("Some chemical readings are missing; unavailable values are shown as empty.")
    body = {"mode": mode, "district": cfg.id, "status": status,
            "retrieved_at_utc": datetime.now(timezone.utc).isoformat(), "errors": errors, **results}
    if available:
        _cache[key] = (monotonic(), deepcopy(body))
    return body


def buildings(cfg, mode: DataMode):
    if mode == "dataset":
        return live._synthetic_district_buildings(cfg)
    result = live.fetch_buildings(cfg)
    if any(str(f.get("properties", {}).get("id", "")).startswith("SYNTH-") for f in result.get("features", [])):
        raise ValueError("Live building geometry unavailable. Select Saved datasets to use illustrative geometry.")
    return result


def receptors(cfg, mode: DataMode):
    if mode == "live":
        rows = live.load_sensitive_receptors(cfg)
        if any(r.get("source") == "District fallback receptor" for r in rows):
            raise ValueError("Live sensitive-receptor data unavailable. Select Saved datasets.")
        return rows
    # Existing fixture locations, with explicit provenance rather than an upstream request.
    return [
        {"id": f"SAVED-{cfg.id}-school", "kind": "school", "lon": cfg.center_lon + .0018,
         "lat": cfg.center_lat + .0012, "source": "Illustrative district fixture"},
        {"id": f"SAVED-{cfg.id}-care", "kind": "healthcare", "lon": cfg.center_lon - .0014,
         "lat": cfg.center_lat + .0015, "source": "Illustrative district fixture"},
        {"id": f"SAVED-{cfg.id}-homes", "kind": "residential", "lon": cfg.center_lon + .0022,
         "lat": cfg.center_lat - .0011, "source": "Illustrative district fixture"},
    ]


def provenance(cfg, mode):
    return {"mode": mode, "geometry_kind": "saved 3DBAG" if mode == "dataset" and cfg.id == "afrikaanderwijk"
            else "illustrative" if mode == "dataset" else "3DBAG API / saved Afrikaanderwijk 3DBAG",
            "emissions_kind": "illustrative district emission profiles", "results_kind": "modelled screening"}
