"""Live and cached Rotterdam data fetchers (weather, air stations, industrial emitters, buildings)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
import json
import math
import os
from pathlib import Path
from typing import Any

import httpx

REPO_ROOT = Path(__file__).resolve().parents[2]
AFRIKAANDERWIJK_BUILDINGS = REPO_ROOT / "data" / "windsim" / "afrikaanderwijk-buildings.geojson"

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
LUCHTMEETNET_BASE = "https://api.luchtmeetnet.nl/open_api"
THREE_DBAG_WFS_URL = "https://data.3dbag.nl/api/BAG3D/wfs"
BAG_V2_VOB_URL = "https://api.pdok.nl/kadaster/bag/ogc/v2/collections/verblijfsobject/items"
KNMI_EDR_BASE = "https://api.dataplatform.knmi.nl/edr/v1/collections/10-minute-in-situ-meteorological-observations"


@dataclass(frozen=True)
class DistrictConfig:
    """Study domain definition in WGS84 around a Rotterdam centre."""

    id: str
    name: str
    description: str
    center_lon: float
    center_lat: float
    size_m: int
    dx: float
    dy: float
    dz: float
    nz: int
    background_no2_ug_m3: float
    background_pm25_ug_m3: float
    background_pm10_ug_m3: float


DISTRICTS: dict[str, DistrictConfig] = {
    "waalhaven": DistrictConfig(
        id="waalhaven",
        name="Waalhaven / Maashaven Industrial Belt",
        description="Port-industrial terminals adjacent to Charlois and Tarwewijk residential blocks.",
        center_lon=4.4480,
        center_lat=51.8915,
        size_m=960,
        dx=10.0,
        dy=10.0,
        dz=3.0,
        nz=20,
        background_no2_ug_m3=26.5,
        background_pm25_ug_m3=12.4,
        background_pm10_ug_m3=21.2,
    ),
    "pernis": DistrictConfig(
        id="pernis",
        name="Pernis / Botlek Refinery Edge",
        description="Petrochemical industrial cluster bordering Pernis village and the Nieuwe Maas.",
        center_lon=4.3860,
        center_lat=51.8875,
        size_m=960,
        dx=10.0,
        dy=10.0,
        dz=3.0,
        nz=20,
        background_no2_ug_m3=28.2,
        background_pm25_ug_m3=13.1,
        background_pm10_ug_m3=22.4,
    ),
    "afrikaanderwijk": DistrictConfig(
        id="afrikaanderwijk",
        name="Afrikaanderwijk / Maashaven East",
        description="Dense residential district next to Maashaven port and major urban arterials.",
        center_lon=4.50013,
        center_lat=51.90151,
        size_m=640,
        dx=5.0,
        dy=5.0,
        dz=2.5,
        nz=24,
        background_no2_ug_m3=22.4,
        background_pm25_ug_m3=11.0,
        background_pm10_ug_m3=19.5,
    ),
    "centrum": DistrictConfig(
        id="centrum",
        name="Rotterdam Centrum",
        description="High-rise commercial core with deep street canyons and commuter corridors.",
        center_lon=4.4777,
        center_lat=51.9225,
        size_m=800,
        dx=8.0,
        dy=8.0,
        dz=4.0,
        nz=22,
        background_no2_ug_m3=25.1,
        background_pm25_ug_m3=11.8,
        background_pm10_ug_m3=20.4,
    ),
}


# Representative Rotterdam/Rijnmond industrial & port emission sources (EEA IEPR / Emissieregistratie schema).
# Coordinates sit inside or upwind of the Rotterdam study districts so plume advection and upwind attribution work end-to-end.
ROTTERDAM_EMITTERS: list[dict[str, Any]] = [
    {
        "facility_id": "NL-RTM-IEPR-001",
        "name": "Waalhaven Terminal & Bulk Logistics",
        "sector": "Port & Maritime Logistics",
        "lon": 4.4425,
        "lat": 51.8902,
        "stack_height_m": 18.0,
        "nox_t_yr": 148.0,
        "pm10_t_yr": 24.5,
        "pm25_t_yr": 14.2,
        "so2_t_yr": 19.0,
        "emission_no2_g_s": 4.8,
        "line": [[4.4412, 51.8895], [4.4438, 51.8909]],
    },
    {
        "facility_id": "NL-RTM-IEPR-002",
        "name": "Eemhaven Energy & Cold-Chain Plant",
        "sector": "Energy & Industrial Utilities",
        "lon": 4.4402,
        "lat": 51.8942,
        "stack_height_m": 26.0,
        "nox_t_yr": 215.0,
        "pm10_t_yr": 18.0,
        "pm25_t_yr": 11.5,
        "so2_t_yr": 28.0,
        "emission_no2_g_s": 6.4,
        "line": [[4.4392, 51.8936], [4.4412, 51.8948]],
    },
    {
        "facility_id": "NL-RTM-IEPR-003",
        "name": "Maashaven Grain & Shipping Berth",
        "sector": "Inland Shipping & Bulk Handling",
        "lon": 4.4885,
        "lat": 51.9012,
        "stack_height_m": 14.0,
        "nox_t_yr": 92.0,
        "pm10_t_yr": 31.0,
        "pm25_t_yr": 15.8,
        "so2_t_yr": 11.0,
        "emission_no2_g_s": 3.4,
        "line": [[4.4865, 51.9006], [4.4905, 51.9018]],
    },
    {
        "facility_id": "NL-RTM-IEPR-004",
        "name": "Pernis Petrochemical Processing Complex",
        "sector": "Refining & Chemical Industry",
        "lon": 4.3805,
        "lat": 51.8860,
        "stack_height_m": 34.0,
        "nox_t_yr": 640.0,
        "pm10_t_yr": 52.0,
        "pm25_t_yr": 34.0,
        "so2_t_yr": 195.0,
        "emission_no2_g_s": 11.2,
        "line": [[4.3790, 51.8852], [4.3822, 51.8868]],
    },
    {
        "facility_id": "NL-RTM-IEPR-005",
        "name": "Botlek Industrial Steam & Tank Terminal",
        "sector": "Chemical Storage & Combustion",
        "lon": 4.3845,
        "lat": 51.8902,
        "stack_height_m": 24.0,
        "nox_t_yr": 310.0,
        "pm10_t_yr": 27.5,
        "pm25_t_yr": 18.0,
        "so2_t_yr": 62.0,
        "emission_no2_g_s": 7.6,
        "line": [[4.3834, 51.8896], [4.3856, 51.8908]],
    },
    {
        "facility_id": "NL-RTM-TRAF-006",
        "name": "Maashaven / Paul Krugerstraat Arterial",
        "sector": "Urban Freight & Road Corridor",
        "lon": 4.4995,
        "lat": 51.9011,
        "stack_height_m": 2.0,
        "nox_t_yr": 34.0,
        "pm10_t_yr": 8.4,
        "pm25_t_yr": 4.9,
        "so2_t_yr": 0.4,
        "emission_no2_g_s": 2.1,
        "line": [[4.4964, 51.8988], [4.4989, 51.9002], [4.5027, 51.9023], [4.5042, 51.9034]],
    },
    {
        "facility_id": "NL-RTM-TRAF-007",
        "name": "Schiekade / Weena Inner-City Corridor",
        "sector": "Urban Arterial & Bus Hub",
        "lon": 4.4748,
        "lat": 51.9235,
        "stack_height_m": 2.0,
        "nox_t_yr": 41.0,
        "pm10_t_yr": 9.8,
        "pm25_t_yr": 5.5,
        "so2_t_yr": 0.5,
        "emission_no2_g_s": 2.5,
        "line": [[4.4718, 51.9228], [4.4785, 51.9242]],
    },
]

# Station IDs, names and coordinates checked against Luchtmeetnet station metadata
# on 2026-12-09. Concentrations in this table remain illustrative fixtures.
FALLBACK_STATIONS: list[dict[str, Any]] = [
    {
        "station_id": "NL01485",
        "name": "Rotterdam-Hoogvliet",
        "lon": 4.35524,
        "lat": 51.86742,
        "no2_ug_m3": 24.8,
        "pm25_ug_m3": 11.9,
        "pm10_ug_m3": 20.6,
        "source": "Luchtmeetnet (cached fallback)",
    },
    {
        "station_id": "NL01487",
        "name": "Rotterdam-Pleinweg",
        "lon": 4.48066,
        "lat": 51.89113,
        "no2_ug_m3": 29.4,
        "pm25_ug_m3": 13.6,
        "pm10_ug_m3": 23.1,
        "source": "Luchtmeetnet (cached fallback)",
    },
    {
        "station_id": "NL01488",
        "name": "Rotterdam-Zwartewaalstraat",
        "lon": 4.48759,
        "lat": 51.89361,
        "no2_ug_m3": 26.2,
        "pm25_ug_m3": 12.1,
        "pm10_ug_m3": 21.0,
        "source": "Luchtmeetnet (cached fallback)",
    },
    {
        "station_id": "NL01491",
        "name": "Overschie-A13",
        "lon": 4.4307,
        "lat": 51.93858,
        "no2_ug_m3": 27.6,
        "pm25_ug_m3": 12.8,
        "pm10_ug_m3": 22.7,
        "source": "Luchtmeetnet (cached fallback)",
    },
]


def _synthetic_district_buildings(cfg: DistrictConfig) -> dict[str, Any]:
    """Generate deterministic Rotterdam block footprints when offline/WFS unreachable."""
    if cfg.id == "afrikaanderwijk" and AFRIKAANDERWIJK_BUILDINGS.is_file():
        return json.loads(AFRIKAANDERWIJK_BUILDINGS.read_text(encoding="utf-8"))

    # Deterministic industrial/urban block layout centred on cfg.center_lon / cfg.center_lat.
    import math

    rad = math.pi / 180.0
    m_per_lon = 6378137.0 * math.cos(cfg.center_lat * rad) * rad
    m_per_lat = 6378137.0 * rad

    def to_ll(x_m: float, y_m: float) -> list[float]:
        return [round(cfg.center_lon + x_m / m_per_lon, 7), round(cfg.center_lat + y_m / m_per_lat, 7)]

    features: list[dict[str, Any]] = []
    half = cfg.size_m * 0.42
    step = 110.0
    idx = 0
    y = -half
    while y < half - 50:
        x = -half
        while x < half - 50:
            # Leave central wind corridor open so ventilation patterns remain legible.
            if abs(x) < 45 and abs(y) < 45:
                x += step
                continue
            w = 42.0 if (idx % 3 == 0) else 28.0
            d = 34.0 if (idx % 2 == 0) else 22.0
            if cfg.id == "centrum":
                h = 18.0 + (idx % 5) * 7.5
            elif cfg.id in ("waalhaven", "pernis"):
                h = 11.0 + (idx % 4) * 4.0
            else:
                h = 10.0 + (idx % 4) * 3.0
            ring = [
                to_ll(x, y),
                to_ll(x + w, y),
                to_ll(x + w, y + d),
                to_ll(x, y + d),
                to_ll(x, y),
            ]
            features.append(
                {
                    "type": "Feature",
                    "properties": {"id": f"SYNTH-{cfg.id.upper()}-{idx:03d}", "h": round(h, 1)},
                    "geometry": {"type": "Polygon", "coordinates": [ring]},
                }
            )
            idx += 1
            x += step
        y += step
    return {"type": "FeatureCollection", "name": f"Rotterdam {cfg.name} blocks", "features": features}


def fetch_buildings(cfg: DistrictConfig, timeout_s: float = 6.0) -> dict[str, Any]:
    """Load 3DBAG LoD1.2 footprints for the district, falling back cleanly if offline."""
    if cfg.id == "afrikaanderwijk" and AFRIKAANDERWIJK_BUILDINGS.is_file():
        return json.loads(AFRIKAANDERWIJK_BUILDINGS.read_text(encoding="utf-8"))

    import math

    rad = math.pi / 180.0
    half_lon = (cfg.size_m / 2) / (6378137.0 * math.cos(cfg.center_lat * rad) * rad)
    half_lat = (cfg.size_m / 2) / (6378137.0 * rad)
    bbox = f"{cfg.center_lon - half_lon},{cfg.center_lat - half_lat},{cfg.center_lon + half_lon},{cfg.center_lat + half_lat},EPSG:4326"
    params = {
        "service": "WFS",
        "version": "2.0.0",
        "request": "GetFeature",
        "typeNames": "BAG3D:lod12",
        "outputFormat": "application/json",
        "srsName": "EPSG:4326",
        "bbox": bbox,
        "count": 800,
    }
    try:
        with httpx.Client(timeout=timeout_s) as client:
            resp = client.get(THREE_DBAG_WFS_URL, params=params)
            resp.raise_for_status()
            payload = resp.json()
        features = []
        for feat in payload.get("features", []):
            props = feat.get("properties") or {}
            top = props.get("b3_h_70p")
            base = props.get("b3_h_maaiveld", 0.0)
            if top is None or base is None:
                continue
            h = max(2.5, float(top) - float(base))
            features.append(
                {
                    "type": "Feature",
                    "properties": {"id": props.get("identificatie", feat.get("id", "3DBAG")), "h": round(h, 1)},
                    "geometry": feat["geometry"],
                }
            )
        if features:
            return {"type": "FeatureCollection", "name": f"3DBAG {cfg.name}", "features": features}
    except (httpx.HTTPError, ValueError, KeyError):
        pass
    return _synthetic_district_buildings(cfg)


def fetch_thermal_wind(timeout_s: float = 10.0) -> dict[str, Any]:
    """Sample one forecast hour across a fixed Rotterdam and Rijnmond grid."""
    locations = [(round(4.00 + col * .075, 3), round(51.84 + row * .04, 3))
                 for row in range(4) for col in range(9)]
    params = {
        "latitude": ",".join(str(lat) for _, lat in locations),
        "longitude": ",".join(str(lon) for lon, _ in locations),
        "hourly": "temperature_2m,wind_speed_10m,wind_direction_10m",
        "forecast_hours": 1,
        "timezone": "UTC",
        "wind_speed_unit": "ms",
        "temperature_unit": "celsius",
        "models": "knmi_harmonie_arome_netherlands",
    }
    try:
        with httpx.Client(timeout=timeout_s) as client:
            response = client.get(OPEN_METEO_URL, params=params)
            response.raise_for_status()
            rows = response.json()
        if not isinstance(rows, list) or len(rows) != len(locations):
            raise ValueError("Invalid forecast grid")
        samples = []
        valid_time = None
        for (lon, lat), row in zip(locations, rows):
            hourly = row["hourly"]
            values = [hourly[key][0] for key in ("temperature_2m", "wind_speed_10m", "wind_direction_10m")]
            if any(value is None or not math.isfinite(value) for value in values):
                continue
            sample_time = datetime.fromisoformat(hourly["time"][0]).replace(tzinfo=timezone.utc).isoformat()
            if valid_time is not None and sample_time != valid_time:
                continue
            valid_time = sample_time
            temp, speed, direction = values
            samples.append({"lon": lon, "lat": lat, "temperature_c": temp,
                            "speed_m_s": speed, "direction_deg": direction})
        if not samples:
            raise ValueError("No valid forecast samples")
    except (httpx.HTTPError, ValueError, TypeError, KeyError, IndexError) as exc:
        raise ValueError("Temperature and wind forecast unavailable.") from exc
    return {"source": "Open-Meteo KNMI HARMONIE", "valid_at": valid_time,
            "expected_samples": len(locations), "samples": samples}


def fetch_live_weather(cfg: DistrictConfig, timeout_s: float = 5.0) -> dict[str, Any]:
    """Fetch live +24h Open-Meteo KNMI HARMONIE wind & temperature (plus KNMI EDR if key set)."""
    now_utc = datetime.now(timezone.utc)
    params = {
        "latitude": cfg.center_lat,
        "longitude": cfg.center_lon,
        "hourly": "wind_speed_10m,wind_direction_10m,temperature_2m,cloud_cover",
        "models": "knmi_harmonie_arome_netherlands",
        "forecast_hours": 24,
        "timezone": "UTC",
        "wind_speed_unit": "ms",
    }
    try:
        with httpx.Client(timeout=timeout_s) as client:
            resp = client.get(OPEN_METEO_URL, params=params)
            resp.raise_for_status()
            data = resp.json()
        hourly = data["hourly"]
        times = hourly["time"]
        series = [
            {
                "time": times[i] + "+00:00",
                "label": times[i][-5:],
                "wind_speed_m_s": float(hourly["wind_speed_10m"][i]),
                "wind_direction_deg": float(hourly["wind_direction_10m"][i]),
                "temperature_c": float(hourly["temperature_2m"][i]),
                "cloud_cover_pct": float(hourly["cloud_cover"][i]),
            }
            for i in range(min(24, len(times)))
        ]
        if series:
            current = series[0]
            knmi_edr = _try_knmi_edr(timeout_s)
            return {
                "source": "Open-Meteo KNMI HARMONIE Netherlands (2 km)",
                "source_mode": "live",
                "fetched_at_utc": now_utc.isoformat(),
                "stale": False,
                "current": current,
                "forecast_24h": series,
                "knmi_edr": knmi_edr,
            }
    except (httpx.HTTPError, ValueError, KeyError, TypeError, IndexError):
        pass

    fallback_series = [
        {
            "time": f"2025-07-01T{h:02d}:00",
            "label": f"{h:02d}:00",
            "wind_speed_m_s": round(3.8 + 0.4 * ((h % 6) - 2), 1),
            "wind_direction_deg": (225 + (h - 12) * 5) % 360,
            "temperature_c": round(28.0 + max(0, 8 - abs(h - 16)), 1),
            "cloud_cover_pct": 20.0,
        }
        for h in range(12, 20)
    ]
    return {
        "source": "Illustrative saved weather scenario (not a current observation)",
        "source_mode": "fallback",
        "fetched_at_utc": now_utc.isoformat(),
        "stale": True,
        "current": {
            "time": "2025-07-01T16:00",
            "label": "16:00",
            "wind_speed_m_s": 4.0,
            "wind_direction_deg": 170.0,
            "temperature_c": 36.0,
            "cloud_cover_pct": 15.0,
        },
        "forecast_24h": fallback_series,
        "knmi_edr": {"available": False, "reason": "Offline or KNMI_EDR_API_KEY unset"},
    }


def _try_knmi_edr(timeout_s: float) -> dict[str, Any]:
    api_key = os.getenv("KNMI_EDR_API_KEY")
    if not api_key:
        return {"available": False, "reason": "KNMI_EDR_API_KEY not configured"}
    try:
        with httpx.Client(timeout=timeout_s, headers={"Authorization": api_key}) as client:
            resp = client.get(
                f"{KNMI_EDR_BASE}/locations/0-20000-0-06343",
                params={"parameter-name": "ta,ff,dd"},
            )
            resp.raise_for_status()
            return {"available": True, "station": "0-20000-0-06343 (Geulhaven)", "payload": resp.json()}
    except (httpx.HTTPError, ValueError) as exc:
        return {"available": False, "reason": str(exc)}


def fetch_luchtmeetnet_rotterdam(timeout_s: float = 5.0) -> dict[str, Any]:
    """Fetch measured NO2, PM2.5 and PM10 at known Rijnmond stations.

    Never merge illustrative concentrations into observed rows. Each chemical
    retains its own observation time; missing components remain null.
    """
    from concurrent.futures import ThreadPoolExecutor
    import math

    def read(station, formula):
        try:
            with httpx.Client(timeout=timeout_s, follow_redirects=True) as client:
                resp = client.get(
                    f"{LUCHTMEETNET_BASE}/stations/{station['station_id']}/measurements",
                    params={"formula": formula, "order_by": "timestamp_measured", "order_direction": "desc", "page": 1},
                )
                resp.raise_for_status()
                rows = resp.json().get("data", [])
            for row in rows:
                if row.get("formula", formula) != formula:
                    continue
                if row.get("station_number", station["station_id"]) != station["station_id"]:
                    continue
                value = float(row["value"])
                timestamp = row.get("timestamp_measured")
                if not math.isfinite(value) or value < 0 or not timestamp:
                    continue
                return station, formula, value, timestamp
        except (httpx.HTTPError, ValueError, KeyError, TypeError):
            pass
        return station, formula, None, None

    jobs = [(s, f) for s in FALLBACK_STATIONS for f in ("NO2", "PM25", "PM10")]
    with ThreadPoolExecutor(max_workers=4) as pool:
        readings = list(pool.map(lambda job: read(*job), jobs))
    stations = {}
    fields = {"NO2": "no2_ug_m3", "PM25": "pm25_ug_m3", "PM10": "pm10_ug_m3"}
    for meta, formula, value, timestamp in readings:
        if value is None:
            continue
        sid = meta["station_id"]
        if sid not in stations:
            stations[sid] = {
                "station_id": sid, "name": meta["name"], "lon": meta["lon"], "lat": meta["lat"],
                "no2_ug_m3": None, "pm25_ug_m3": None, "pm10_ug_m3": None,
                "timestamp": None, "timestamps": {}, "source": "Luchtmeetnet Open API",
            }
        item = stations[sid]
        item[fields[formula]] = value
        item["timestamps"][formula] = timestamp
        if formula == "NO2":
            item["timestamp"] = timestamp
    return {
        "source": "Luchtmeetnet Open API (selected Rijnmond stations)",
        "source_mode": "live" if stations else "unavailable",
        "measurement_kind": "observed",
        "units": "µg/m³",
        "fetched_at_utc": datetime.now(timezone.utc).isoformat(),
        "stations": list(stations.values()),
        "expected_readings": len(jobs),
        "available_readings": sum(v is not None for _, _, v, _ in readings),
        "coverage": f"{sum(v is not None for _, _, v, _ in readings)}/{len(jobs)} station/component readings",
    }


def load_sensitive_receptors(cfg: DistrictConfig, timeout_s: float = 5.0) -> list[dict[str, Any]]:
    """Fetch PDOK BAG v2 sensitive uses (schools, healthcare, residential) or build district receptors."""
    import math

    rad = math.pi / 180.0
    half_lon = (cfg.size_m / 2) / (6378137.0 * math.cos(cfg.center_lat * rad) * rad)
    half_lat = (cfg.size_m / 2) / (6378137.0 * rad)
    bbox = f"{cfg.center_lon - half_lon},{cfg.center_lat - half_lat},{cfg.center_lon + half_lon},{cfg.center_lat + half_lat}"
    try:
        with httpx.Client(timeout=timeout_s) as client:
            resp = client.get(BAG_V2_VOB_URL, params={"bbox": bbox, "limit": 80, "f": "json"})
            resp.raise_for_status()
            payload = resp.json()
        receptors: list[dict[str, Any]] = []
        for feat in payload.get("features", []):
            props = feat.get("properties") or {}
            uses = props.get("gebruiksdoel") or []
            if isinstance(uses, str):
                uses = [uses]
            use_str = ",".join(uses).lower()
            if any(k in use_str for k in ("onderwijs", "gezondheidszorg", "woonfunctie")):
                coords = (feat.get("geometry") or {}).get("coordinates") or []
                if len(coords) >= 2:
                    kind = (
                        "school"
                        if "onderwijs" in use_str
                        else "healthcare"
                        if "gezondheidszorg" in use_str
                        else "residential"
                    )
                    receptors.append(
                        {
                            "id": str(props.get("identificatie", feat.get("id", "BAG-VOB"))),
                            "kind": kind,
                            "gebruiksdoel": uses,
                            "lon": float(coords[0]),
                            "lat": float(coords[1]),
                            "source": "PDOK BAG OGC API v2",
                        }
                    )
        if receptors:
            return receptors
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        pass

    # Deterministic sensitive receptors anchored inside the district when offline.
    return [
        {
            "id": f"RECEPTOR-{cfg.id.upper()}-SCHOOL-1",
            "kind": "school",
            "gebruiksdoel": ["onderwijsfunctie"],
            "lon": round(cfg.center_lon + 0.0018, 6),
            "lat": round(cfg.center_lat + 0.0012, 6),
            "source": "District fallback receptor",
        },
        {
            "id": f"RECEPTOR-{cfg.id.upper()}-CARE-1",
            "kind": "healthcare",
            "gebruiksdoel": ["gezondheidszorgfunctie"],
            "lon": round(cfg.center_lon - 0.0014, 6),
            "lat": round(cfg.center_lat + 0.0015, 6),
            "source": "District fallback receptor",
        },
        {
            "id": f"RECEPTOR-{cfg.id.upper()}-RES-1",
            "kind": "residential",
            "gebruiksdoel": ["woonfunctie"],
            "lon": round(cfg.center_lon + 0.0022, 6),
            "lat": round(cfg.center_lat - 0.0011, 6),
            "source": "District fallback receptor",
        },
    ]


def district_emitters(cfg: DistrictConfig) -> list[dict[str, Any]]:
    """Return industrial and arterial emitters inside or near the district (~1.2 km margin)."""
    import math

    rad = math.pi / 180.0
    m_per_lon = 6378137.0 * math.cos(cfg.center_lat * rad) * rad
    m_per_lat = 6378137.0 * rad
    margin_m = max(cfg.size_m * 0.85, 850.0)
    selected = []
    for em in ROTTERDAM_EMITTERS:
        dx_m = (em["lon"] - cfg.center_lon) * m_per_lon
        dy_m = (em["lat"] - cfg.center_lat) * m_per_lat
        if math.hypot(dx_m, dy_m) <= margin_m:
            selected.append(em)
    return selected or ROTTERDAM_EMITTERS[:2]
