"""FastAPI backend serving live-weather 3D windsim-grid binaries and Rotterdam decision checkers."""

from __future__ import annotations

from functools import lru_cache
from time import time
from src.windsim import sources
from src.windsim.sources import DataMode
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
import numpy as np
from pydantic import BaseModel, Field

from src.windsim.checkers import (
    check_compliance,
    check_factory_siting,
    compute_exposure_advisory,
)
from src.windsim.convert_to_windsim import VARIABLES
from src.windsim.live_data import (
    DISTRICTS,
    DistrictConfig,
    district_emitters,
    fetch_thermal_wind,
)
from src.windsim.solver import (
    SimulationGrid,
    build_windsim_manifest,
    encode_variable,
    grid_origin,
    rasterize_buildings,
    solve_wind_and_plume,
)

COMPASS_CASES = [
    {"id": f"d{deg:03d}", "direction_deg": deg, "reference_speed": 5.0, "reference_height": 10.0}
    for deg in range(0, 360, 45)
]

app = FastAPI(
    title="Rotterdam Wind, Industrial Pollution, and Exposure Triage API",
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class SitingRequest(BaseModel):
    mode: DataMode = "dataset"
    district: str = Field(default="waalhaven", description="Rotterdam district preset ID")
    lon: float | None = Field(default=None, description="Proposed factory longitude (WGS84)")
    lat: float | None = Field(default=None, description="Proposed factory latitude (WGS84)")
    polygon: dict[str, Any] | None = Field(default=None, description="Optional GeoJSON Polygon/Feature")
    building_height_m: float = Field(default=15.0, ge=2.0, le=150.0)
    emission_class: str = Field(default="medium", pattern="^(low|medium|high)$")
    direction_deg: float = Field(default=225.0, ge=0.0, lt=360.0)
    speed_m_s: float = Field(default=5.0, ge=0.5, le=30.0)
    standard: str = Field(default="eu_2030", pattern="^(dutch|eu_2030)$")


def _get_district(district_id: str) -> DistrictConfig:
    if district_id not in DISTRICTS:
        raise HTTPException(status_code=404, detail=f"Unknown district '{district_id}'. Valid: {list(DISTRICTS)}")
    return DISTRICTS[district_id]


@lru_cache(maxsize=16)
def _cached_district_geometry(district_id: str, mode: DataMode = "dataset") -> tuple[dict[str, Any], np.ndarray, list[dict[str, Any]], list[dict[str, Any]]]:
    cfg = _get_district(district_id)
    try:
        buildings = sources.buildings(cfg, mode)
        receptors = sources.receptors(cfg, mode) if mode == "dataset" else []
    except ValueError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    origin_lon, origin_lat = grid_origin(cfg)
    nx = int(round(cfg.size_m / cfg.dx))
    ny = int(round(cfg.size_m / cfg.dy))
    mask = rasterize_buildings(buildings, origin_lon, origin_lat, nx, ny, cfg.nz, cfg.dx, cfg.dy, cfg.dz)
    emitters = district_emitters(cfg)
    return buildings, mask, emitters, receptors


@lru_cache(maxsize=64)
def _cached_sim(district_id: str, direction_deg: float, speed_m_s: float, ambient_temp_c: float, mode: DataMode = "dataset") -> SimulationGrid:
    cfg = _get_district(district_id)
    buildings, mask, emitters, _ = _cached_district_geometry(district_id, mode)
    return solve_wind_and_plume(
        cfg=cfg,
        buildings=buildings,
        emitters=emitters,
        direction_deg=direction_deg,
        speed_m_s=speed_m_s,
        ambient_temp_c=ambient_temp_c,
        mask=mask,
    )


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {"status": "ok", "districts": list(DISTRICTS.keys())}


@app.get("/api/districts")
def list_districts() -> list[dict[str, Any]]:
    return [
        {
            "id": cfg.id,
            "name": cfg.name,
            "description": cfg.description,
            "center": [cfg.center_lon, cfg.center_lat],
            "size_m": cfg.size_m,
            "background_no2_ug_m3": cfg.background_no2_ug_m3,
        }
        for cfg in DISTRICTS.values()
    ]


@app.get("/api/data/context")
def data_context(district: str = "waalhaven", mode: DataMode = "dataset", refresh: bool = False):
    return sources.context(_get_district(district), mode, refresh)


@app.get("/api/weather/live")
def live_weather(district: str = "waalhaven", mode: DataMode = "live"):
    return sources.context(_get_district(district), mode)


@lru_cache(maxsize=2)
def _thermal_wind_for_period(cache_period: int):
    return fetch_thermal_wind()


@app.get("/api/weather/thermal-wind")
def thermal_wind():
    try:
        return _thermal_wind_for_period(int(time()) // 300)
    except ValueError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.get("/api/compliance/alerts")
def compliance_alerts(
    district: str = Query(default="waalhaven"),
    mode: DataMode = "dataset",
    direction_deg: float = Query(default=225.0, ge=0.0, lt=360.0),
    speed_m_s: float = Query(default=5.0, ge=0.5, le=30.0),
    ambient_temp_c: float = Query(default=28.0),
    standard: str = Query(default="eu_2030", pattern="^(dutch|eu_2030)$"),
) -> dict[str, Any]:
    sim = _cached_sim(district, round(direction_deg, 1), round(speed_m_s, 1), round(ambient_temp_c, 1), mode)
    try:
        stations = sources.context(_get_district(district), mode)["air_stations"]
        if stations is None:
            raise ValueError("Chemical measurements unavailable. Select Saved datasets or retry the live source.")
    except ValueError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {**check_compliance(sim, stations, standard=standard), "data_source": sources.provenance(_get_district(district), mode)}


@app.post("/api/siting/check")
def siting_check(req: SitingRequest) -> dict[str, Any]:
    _, _, _, receptors = _cached_district_geometry(req.district, req.mode)
    sim = _cached_sim(req.district, round(req.direction_deg, 1), round(req.speed_m_s, 1), 28.0, req.mode)
    try:
        if req.mode == "live":
            try:
                receptors = sources.receptors(_get_district(req.district), "live")
            except ValueError as exc:
                raise HTTPException(status_code=503, detail=str(exc)) from exc
        result = check_factory_siting(
            sim=sim,
            receptors=receptors,
            lon=req.lon,
            lat=req.lat,
            polygon_geojson=req.polygon,
            building_height_m=req.building_height_m,
            emission_class=req.emission_class,
            standard=req.standard,
        )
        return {**result, "data_source": sources.provenance(_get_district(req.district), req.mode)}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/exposure/advisory")
def exposure_advisory(
    district: str = Query(default="waalhaven"),
    mode: DataMode = "dataset",
    direction_deg: float = Query(default=225.0, ge=0.0, lt=360.0),
    speed_m_s: float = Query(default=5.0, ge=0.5, le=30.0),
    ambient_temp_c: float = Query(default=28.0),
    group: str = Query(default="pregnant", pattern="^(general|pregnant|respiratory)$"),
) -> dict[str, Any]:
    sim = _cached_sim(district, round(direction_deg, 1), round(speed_m_s, 1), round(ambient_temp_c, 1), mode)
    try:
        stations = sources.context(_get_district(district), mode)["air_stations"]
        if stations is None:
            raise ValueError("Chemical measurements unavailable. Select Saved datasets or retry the live source.")
    except ValueError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {**compute_exposure_advisory(sim, stations, group=group), "data_source": sources.provenance(_get_district(district), mode)}


# ── windsim-grid v1 dynamic endpoints (consumed directly by WindMap.svelte / format.js) ─────


@app.get("/api/windsim/{district}/manifest.json")
def windsim_manifest(district: str, mode: DataMode = "dataset") -> JSONResponse:
    cfg = _get_district(district)
    _, _, emitters, _ = _cached_district_geometry(district, mode)
    times = [
        {"t": 0, "label": "12:00"},
        {"t": 7200, "label": "14:00"},
        {"t": 14400, "label": "16:00"},
        {"t": 21600, "label": "18:00"},
    ]
    manifest = build_windsim_manifest(cfg, emitters, COMPASS_CASES, times, synthetic=False)
    manifest["data_source"] = sources.provenance(cfg, mode)
    return JSONResponse(manifest)


@app.get("/api/windsim/{district}/mask.bin")
def windsim_mask(district: str, mode: DataMode = "dataset") -> Response:
    _, mask, _, _ = _cached_district_geometry(district, mode)
    return Response(content=np.ascontiguousarray(mask, dtype=np.uint8).tobytes(), media_type="application/octet-stream")


@app.get("/api/windsim/{district}/buildings.geojson")
def windsim_buildings(district: str, mode: DataMode = "dataset") -> JSONResponse:
    buildings, _, _, _ = _cached_district_geometry(district, mode)
    return JSONResponse(buildings)


@app.get("/api/windsim/{district}/{case_id}/{filename}")
def windsim_variable(district: str, case_id: str, filename: str, mode: DataMode = "dataset") -> Response:
    if not filename.endswith(".bin") or "_" not in filename:
        raise HTTPException(status_code=404, detail="Invalid binary asset name.")
    var_name, step_part = filename[:-4].split("_", 1)
    if var_name not in VARIABLES:
        raise HTTPException(status_code=404, detail=f"Unknown variable '{var_name}'.")
    case = next((c for c in COMPASS_CASES if c["id"] == case_id), None)
    if case is None:
        raise HTTPException(status_code=404, detail=f"Unknown case '{case_id}'.")

    try:
        t_idx = int(step_part)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="Invalid time index.") from exc

    # Diurnal temperature curve across the 4 steps (12:00, 14:00, 16:00, 18:00).
    temp_by_step = {0: 27.5, 1: 30.0, 2: 32.5, 3: 29.0}
    ambient_temp = temp_by_step.get(t_idx, 28.0)
    sim = _cached_sim(district, float(case["direction_deg"]), float(case["reference_speed"]), ambient_temp, mode)
    return Response(content=encode_variable(sim, var_name), media_type="application/octet-stream")


# Path-based mode keeps every relative binary/building URL in the chosen source namespace.
@app.get("/api/windsim-data/{mode}/{district}/manifest.json")
def mode_manifest(mode: DataMode, district: str):
    return windsim_manifest(district, mode)

@app.get("/api/windsim-data/{mode}/{district}/mask.bin")
def mode_mask(mode: DataMode, district: str):
    return windsim_mask(district, mode)

@app.get("/api/windsim-data/{mode}/{district}/buildings.geojson")
def mode_buildings(mode: DataMode, district: str):
    return windsim_buildings(district, mode)

@app.get("/api/windsim-data/{mode}/{district}/{case_id}/{filename}")
def mode_variable(mode: DataMode, district: str, case_id: str, filename: str):
    return windsim_variable(district, case_id, filename, mode)
