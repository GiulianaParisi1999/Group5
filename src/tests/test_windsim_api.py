"""Tests for the 3D wind/plume solver, compliance/siting/exposure checkers, and FastAPI endpoints."""

from __future__ import annotations

import json
import numpy as np
from fastapi.testclient import TestClient

from src.api.app import app
from src.windsim.checkers import check_compliance, check_factory_siting, compute_exposure_advisory
from src.windsim.live_data import DISTRICTS, district_emitters, load_sensitive_receptors
from src.windsim.solver import local_to_lonlat, solve_wind_and_plume


def _tiny_box_buildings(cfg) -> dict:
    lon0, lat0 = cfg.center_lon - 0.0004, cfg.center_lat - 0.0003
    lon1, lat1 = cfg.center_lon + 0.0004, cfg.center_lat + 0.0003
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "properties": {"id": "TEST-BLDG-1", "h": 18.0},
                "geometry": {
                    "type": "Polygon",
                    "coordinates": [[[lon0, lat0], [lon1, lat0], [lon1, lat1], [lon0, lat1], [lon0, lat0]]],
                },
            }
        ],
    }


def test_3d_wind_solver_mass_conservation_and_solid_zero():
    cfg = DISTRICTS["waalhaven"]
    buildings = _tiny_box_buildings(cfg)
    emitters = district_emitters(cfg)
    sim = solve_wind_and_plume(cfg, buildings, emitters, direction_deg=225.0, speed_m_s=5.0)

    solid = sim.mask > 0
    assert np.any(solid)
    assert np.allclose(sim.u[solid], 0.0)
    assert np.allclose(sim.v[solid], 0.0)
    assert np.allclose(sim.w[solid], 0.0)
    assert sim.divergence_rms < 0.05
    # Windward updraft produces nonzero vertical velocity w around the obstacle.
    assert float(np.max(np.abs(sim.w))) > 0.05


def test_plume_shifts_with_wind_direction():
    cfg = DISTRICTS["waalhaven"]
    buildings = {"type": "FeatureCollection", "features": []}
    emitter = [
        {
            "facility_id": "TEST-EM-1",
            "name": "Test Stack",
            "sector": "Industry",
            "lon": cfg.center_lon,
            "lat": cfg.center_lat,
            "stack_height_m": 12.0,
            "nox_t_yr": 200.0,
            "emission_no2_g_s": 8.0,
        }
    ]
    sim_sw = solve_wind_and_plume(cfg, buildings, emitter, direction_deg=225.0, speed_m_s=4.0)
    sim_ne = solve_wind_and_plume(cfg, buildings, emitter, direction_deg=45.0, speed_m_s=4.0)

    ny, nx = sim_sw.c.shape
    # SW wind blows NE (high x, high y); NE wind blows SW (low x, low y).
    ne_quad_sw_wind = float(np.max(sim_sw.c[ny // 2 + 2 :, nx // 2 + 2 :]))
    sw_quad_sw_wind = float(np.max(sim_sw.c[: ny // 2 - 2, : nx // 2 - 2]))
    assert ne_quad_sw_wind > sw_quad_sw_wind

    sw_quad_ne_wind = float(np.max(sim_ne.c[: ny // 2 - 2, : nx // 2 - 2]))
    ne_quad_ne_wind = float(np.max(sim_ne.c[ny // 2 + 2 :, nx // 2 + 2 :]))
    assert sw_quad_ne_wind > ne_quad_ne_wind


def test_compliance_ranks_upwind_emitter_first():
    cfg = DISTRICTS["waalhaven"]
    buildings = {"type": "FeatureCollection", "features": []}
    sw_lon, sw_lat = local_to_lonlat(cfg.center_lon, cfg.center_lat, -180.0, -180.0)
    ne_lon, ne_lat = local_to_lonlat(cfg.center_lon, cfg.center_lat, 250.0, 250.0)
    emitters = [
        {
            "facility_id": "DOWNWIND-CO",
            "name": "Downwind Co",
            "sector": "Logistics",
            "lon": ne_lon,
            "lat": ne_lat,
            "stack_height_m": 10.0,
            "nox_t_yr": 150.0,
            "emission_no2_g_s": 1.0,
        },
        {
            "facility_id": "UPWIND-CO",
            "name": "Upwind Heavy Plant",
            "sector": "Energy",
            "lon": sw_lon,
            "lat": sw_lat,
            "stack_height_m": 12.0,
            "nox_t_yr": 300.0,
            "emission_no2_g_s": 10.0,
        },
    ]
    sim = solve_wind_and_plume(cfg, buildings, emitters, direction_deg=225.0, speed_m_s=4.0)
    result = check_compliance(sim, {"source": "fixture", "stations": []}, standard="eu_2030")
    assert result["peak_simulated_no2_ug_m3"] > 20.0
    assert result["facilities"][0]["facility_id"] == "UPWIND-CO"
    assert result["facilities"][0]["status"] == "Investigation Recommended"


def test_factory_siting_rejects_upwind_of_school_and_allows_downwind():
    cfg = DISTRICTS["waalhaven"]
    buildings = {"type": "FeatureCollection", "features": []}
    sim = solve_wind_and_plume(cfg, buildings, [], direction_deg=225.0, speed_m_s=4.0)
    receptors = [
        {
            "id": "SCHOOL-1",
            "kind": "school",
            "gebruiksdoel": ["onderwijsfunctie"],
            "lon": cfg.center_lon,
            "lat": cfg.center_lat,
        }
    ]
    # Place high-emission factory 120 m SW (upwind) of the school.
    up_lon, up_lat = local_to_lonlat(cfg.center_lon, cfg.center_lat, -90.0, -90.0)
    bad = check_factory_siting(
        sim, receptors, lon=up_lon, lat=up_lat, building_height_m=14.0, emission_class="high", standard="eu_2030"
    )
    assert bad["verdict"] == "Cannot Build"
    assert any(r["exceeds_limit"] for r in bad["impacted_receptors"])

    # Place low-emission factory 280 m NE (downwind) of the school under SW/W winds.
    dn_lon, dn_lat = local_to_lonlat(cfg.center_lon, cfg.center_lat, 200.0, 200.0)
    good = check_factory_siting(
        sim, receptors, lon=dn_lon, lat=dn_lat, building_height_m=10.0, emission_class="low", standard="eu_2030"
    )
    assert good["verdict"] == "Can Build"


def test_exposure_advisory_stricter_for_pregnant_than_general():
    cfg = DISTRICTS["waalhaven"]
    sim = solve_wind_and_plume(
        cfg, {"type": "FeatureCollection", "features": []}, district_emitters(cfg), direction_deg=225.0, speed_m_s=4.0, ambient_temp_c=29.0
    )
    gen = compute_exposure_advisory(sim, {"stations": []}, group="general")
    preg = compute_exposure_advisory(sim, {"stations": []}, group="pregnant")
    assert (preg["zone_shares_pct"]["avoid"] + preg["zone_shares_pct"]["caution"]) >= (
        gen["zone_shares_pct"]["avoid"] + gen["zone_shares_pct"]["caution"]
    )


def test_fastapi_windsim_binary_and_checker_endpoints():
    client = TestClient(app)
    assert client.get("/api/health").status_code == 200

    manifest_resp = client.get("/api/windsim/afrikaanderwijk/manifest.json")
    assert manifest_resp.status_code == 200
    manifest = manifest_resp.json()
    assert manifest["format"] == "windsim-grid"
    assert manifest["synthetic"] is False
    g = manifest["grid"]

    mask_resp = client.get("/api/windsim/afrikaanderwijk/mask.bin")
    assert mask_resp.status_code == 200
    assert len(mask_resp.content) == g["nx"] * g["ny"] * g["nz"]

    u_resp = client.get("/api/windsim/afrikaanderwijk/d225/u_0000.bin")
    assert u_resp.status_code == 200
    assert len(u_resp.content) == g["nx"] * g["ny"] * g["nz"] * 2  # int16

    c_resp = client.get("/api/windsim/afrikaanderwijk/d225/c_0001.bin")
    assert c_resp.status_code == 200
    assert len(c_resp.content) == g["nx"] * g["ny"] * 2  # uint16 slice

    alerts = client.get("/api/compliance/alerts?district=waalhaven&direction_deg=225&speed_m_s=4.5").json()
    assert "facilities" in alerts and len(alerts["facilities"]) > 0

    siting = client.post(
        "/api/siting/check",
        json={"district": "waalhaven", "lon": 4.448, "lat": 51.8915, "building_height_m": 16.0, "emission_class": "high"},
    )
    assert siting.status_code == 200
    assert siting.json()["verdict"] in ("Can Build", "Restricted", "Cannot Build")
