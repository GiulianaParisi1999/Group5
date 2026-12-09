"""Gemeente compliance alerts, factory siting checks, and vulnerable-group exposure advisories."""

from __future__ import annotations

import math
from typing import Any

import numpy as np
from shapely.geometry import Point, shape

from src.windsim.solver import SimulationGrid, local_to_lonlat, lonlat_to_local

LIMITS_UG_M3: dict[str, dict[str, float]] = {
    "dutch": {"no2": 40.0, "pm10": 40.0, "pm25": 25.0},
    "eu_2030": {"no2": 20.0, "pm10": 20.0, "pm25": 10.0},
}

EMISSION_CLASSES: dict[str, dict[str, float]] = {
    "low": {"no2_g_s": 1.2, "pm25_g_s": 0.3, "label": "Low emission (clean logistics / light assembly)"},
    "medium": {"no2_g_s": 4.5, "pm25_g_s": 1.1, "label": "Medium emission (food processing / warehousing)"},
    "high": {"no2_g_s": 10.5, "pm25_g_s": 2.8, "label": "High emission (heavy combustion / chemical)"},
}


def check_compliance(
    sim: SimulationGrid,
    stations_payload: dict[str, Any],
    standard: str = "eu_2030",
) -> dict[str, Any]:
    """Check station and plume exceedances and rank upwind industrial facilities for Gemeente inspection."""
    limits = LIMITS_UG_M3.get(standard, LIMITS_UG_M3["eu_2030"])
    no2_limit = limits["no2"]
    fluid = sim.mask[0] == 0
    ped_no2 = np.where(fluid, sim.c, 0.0)
    max_no2 = float(np.max(ped_no2))
    mean_no2 = float(np.mean(sim.c[fluid])) if np.any(fluid) else float(sim.district.background_no2_ug_m3)
    exceed_mask = (sim.c > no2_limit) & fluid
    exceed_count = int(np.sum(exceed_mask))
    total_fluid = max(1, int(np.sum(fluid)))
    exceed_pct = round(100.0 * exceed_count / total_fluid, 1)

    # Find hotspot centroid of exceedance cells (or peak concentration cell).
    if exceed_count > 0:
        ys, xs = np.where(exceed_mask)
        hotspot_i = float(np.mean(xs))
        hotspot_j = float(np.mean(ys))
    else:
        j_peak, i_peak = np.unravel_index(int(np.argmax(ped_no2)), ped_no2.shape)
        hotspot_i = float(i_peak)
        hotspot_j = float(j_peak)

    hx_m = (hotspot_i + 0.5) * sim.district.dx
    hy_m = (hotspot_j + 0.5) * sim.district.dy
    hot_lon, hot_lat = local_to_lonlat(sim.origin_lon, sim.origin_lat, hx_m, hy_m)

    # Meteorological direction FROM -> wind blows TOWARD `flow_rad`.
    flow_rad = math.radians((sim.direction_deg + 180.0) % 360.0)
    dir_x = math.sin(flow_rad)
    dir_y = math.cos(flow_rad)

    ranked_facilities: list[dict[str, Any]] = []
    for em in sim.emitters:
        sx, sy = lonlat_to_local(sim.origin_lon, sim.origin_lat, em["lon"], em["lat"])
        # Vector from emitter -> hotspot: positive alignment means emitter is UPWIND of hotspot.
        vx = hx_m - sx
        vy = hy_m - sy
        dist = math.hypot(vx, vy)
        if dist < 1.0:
            alignment = 1.0
        else:
            alignment = (vx * dir_x + vy * dir_y) / dist
        upwind_score = max(0.0, alignment)
        emission_weight = float(em.get("emission_no2_g_s", 1.0)) * (1.0 + float(em.get("nox_t_yr", 0.0)) / 200.0)
        distance_factor = 1.0 / (1.0 + dist / 350.0)
        suspicion_score = round(upwind_score * emission_weight * distance_factor * 10.0, 2)

        if exceed_count > 0 and upwind_score >= 0.45:
            status = "Investigation Recommended"
        elif upwind_score >= 0.35:
            status = "Monitor (Upwind)"
        else:
            status = "Low Alignment"

        ranked_facilities.append(
            {
                "facility_id": em["facility_id"],
                "name": em["name"],
                "sector": em["sector"],
                "lon": em["lon"],
                "lat": em["lat"],
                "nox_t_yr": em.get("nox_t_yr"),
                "pm10_t_yr": em.get("pm10_t_yr"),
                "upwind_alignment": round(upwind_score, 2),
                "distance_to_hotspot_m": round(dist, 1),
                "inspection_score": suspicion_score,
                "status": status,
                "reason": (
                    f"Aligned {round(upwind_score * 100)}% upwind of peak NO₂ zone ({max_no2:.1f} vs {no2_limit:.0f} µg/m³ limit)."
                    if upwind_score >= 0.45
                    else "Crosswind or downwind of current peak hotspot under active wind vector."
                ),
            }
        )

    ranked_facilities.sort(key=lambda item: item["inspection_score"], reverse=True)

    station_alerts = []
    for st in stations_payload.get("stations", []):
        val = st.get("no2_ug_m3")
        breach = val is not None and float(val) > no2_limit
        station_alerts.append({**st, "breaches_limit": breach, "limit_ug_m3": no2_limit})

    alert_level = (
        "HIGH — Gemeente Investigation Triggered"
        if exceed_count > 0 or any(s["breaches_limit"] for s in station_alerts)
        else "NORMAL — Within Selected Standard"
    )

    return {
        "district": sim.district.id,
        "standard": standard,
        "limit_no2_ug_m3": no2_limit,
        "alert_level": alert_level,
        "peak_simulated_no2_ug_m3": round(max_no2, 2),
        "mean_simulated_no2_ug_m3": round(mean_no2, 2),
        "exceedance_area_pct": exceed_pct,
        "hotspot": {"lon": round(hot_lon, 6), "lat": round(hot_lat, 6)},
        "wind_from_deg": sim.direction_deg,
        "wind_speed_m_s": sim.ref_speed,
        "stations": station_alerts,
        "station_source": stations_payload.get("source"),
        "facilities": ranked_facilities,
        "disclaimer": (
            "Screening alert for Gemeente Rotterdam field inspection and targeted enforcement. "
            "Statutory fines require calibrated official monitoring and legal verification."
        ),
    }


def check_factory_siting(
    sim: SimulationGrid,
    receptors: list[dict[str, Any]],
    lon: float | None = None,
    lat: float | None = None,
    polygon_geojson: dict[str, Any] | None = None,
    building_height_m: float = 15.0,
    emission_class: str = "medium",
    standard: str = "eu_2030",
) -> dict[str, Any]:
    """Evaluate Can Build / Restricted / Cannot Build for a proposed new factory parcel."""
    if polygon_geojson is not None:
        geom = shape(polygon_geojson.get("geometry", polygon_geojson))
        centroid = geom.centroid
        lon = float(centroid.x)
        lat = float(centroid.y)
    if lon is None or lat is None:
        raise ValueError("Provide either (lon, lat) or a GeoJSON polygon for the proposed factory.")

    limits = LIMITS_UG_M3.get(standard, LIMITS_UG_M3["eu_2030"])
    no2_limit = limits["no2"]
    em_spec = EMISSION_CLASSES.get(emission_class, EMISSION_CLASSES["medium"])
    q_g_s = em_spec["no2_g_s"]

    sx, sy = lonlat_to_local(sim.origin_lon, sim.origin_lat, lon, lat)
    nx = sim.mask.shape[2]
    ny = sim.mask.shape[1]
    grid_w = nx * sim.district.dx
    grid_h = ny * sim.district.dy

    # Check if parcel overlaps an existing mapped building footprint.
    overlaps_building = False
    for feat in sim.buildings.get("features", []):
        if feat.get("geometry") and shape(feat["geometry"]).contains(Point(lon, lat)):
            overlaps_building = True
            break

    # Evaluate prevailing Rotterdam wind directions (SW 225, W 270, plus current active wind).
    test_dirs = sorted({225.0, 270.0, float(sim.direction_deg)})
    impacted_receptors: list[dict[str, Any]] = []
    worst_receptor_no2 = sim.district.background_no2_ug_m3

    for rec in receptors:
        rx, ry = lonlat_to_local(sim.origin_lon, sim.origin_lat, rec["lon"], rec["lat"])
        dx_r = rx - sx
        dy_r = ry - sy
        dist = math.hypot(dx_r, dy_r)
        best_added = 0.0
        worst_dir = None

        for d_deg in test_dirs:
            flow_rad = math.radians((d_deg + 180.0) % 360.0)
            dir_x = math.sin(flow_rad)
            dir_y = math.cos(flow_rad)
            along = dx_r * dir_x + dy_r * dir_y
            cross = -dx_r * dir_y + dy_r * dir_x
            if along <= 0:
                continue
            along_pos = max(along, 10.0)
            sigma_y = 0.22 * along_pos / math.sqrt(1.0 + 0.0004 * along_pos) + 4.0
            sigma_z = 0.20 * along_pos / math.sqrt(1.0 + 0.001 * along_pos) + 2.0
            h_eff = max(6.0, building_height_m + 3.0)
            added = (
                (q_g_s * 1e6)
                / (2.0 * math.pi * max(1.5, sim.ref_speed) * sigma_y * sigma_z)
                * math.exp(-0.5 * (cross / sigma_y) ** 2)
                * (math.exp(-0.5 * ((1.75 - h_eff) / sigma_z) ** 2) + math.exp(-0.5 * ((1.75 + h_eff) / sigma_z) ** 2))
                * 0.22
            )
            if added > best_added:
                best_added = added
                worst_dir = d_deg

        # Sample baseline simulated NO2 near receptor.
        ri = min(nx - 1, max(0, int(rx / sim.district.dx)))
        rj = min(ny - 1, max(0, int(ry / sim.district.dy)))
        baseline_here = float(sim.c[rj, ri]) if (0 <= rx < grid_w and 0 <= ry < grid_h) else sim.district.background_no2_ug_m3
        cumulative = baseline_here + best_added
        if cumulative > worst_receptor_no2:
            worst_receptor_no2 = cumulative

        factory_impacts_receptor = best_added >= 0.5 and cumulative > no2_limit
        if dist < 150.0 or factory_impacts_receptor:
            impacted_receptors.append(
                {
                    **rec,
                    "distance_m": round(dist, 1),
                    "added_no2_ug_m3": round(best_added, 2),
                    "cumulative_no2_ug_m3": round(cumulative, 2),
                    "worst_wind_from_deg": worst_dir,
                    "exceeds_limit": factory_impacts_receptor,
                }
            )

    # Wind corridor blockage rule: check local canyon speed and building height.
    ci = min(nx - 1, max(0, int(sx / sim.district.dx)))
    cj = min(ny - 1, max(0, int(sy / sim.district.dy)))
    ped_k = min(sim.mask.shape[0] - 1, max(0, int(round(1.75 / sim.district.dz - 0.5))))
    local_wind_speed = float(math.hypot(sim.u[ped_k, cj, ci], sim.v[ped_k, cj, ci])) if (0 <= sx < grid_w and 0 <= sy < grid_h) else sim.ref_speed
    corridor_blocked = building_height_m >= 18.0 and local_wind_speed >= 0.75 * sim.ref_speed

    breaching = [r for r in impacted_receptors if r["exceeds_limit"]]
    reasons: list[str] = []
    if overlaps_building:
        reasons.append("Proposed footprint overlaps an existing mapped 3DBAG building.")
    if breaching:
        names = ", ".join(f"{r['kind']} ({r['cumulative_no2_ug_m3']} µg/m³)" for r in breaching[:3])
        reasons.append(f"Downwind plume pushes cumulative NO₂ above {no2_limit:.0f} µg/m³ at sensitive receptors: {names}.")
    if corridor_blocked:
        reasons.append(
            f"Proposed {building_height_m:.0f} m mass sits in an active ventilation corridor ({local_wind_speed:.1f} m/s) and would obstruct urban wind circulation."
        )

    if overlaps_building or breaching:
        verdict = "Cannot Build"
    elif corridor_blocked or impacted_receptors:
        verdict = "Restricted"
        if not reasons:
            reasons.append("Sensitive receptors lie within 150 m; stack filtration and height review required.")
    else:
        verdict = "Can Build"
        reasons.append(f"No sensitive BAG v2 receptor exceeds {no2_limit:.0f} µg/m³ and primary wind corridor remains open.")

    return {
        "verdict": verdict,
        "district": sim.district.id,
        "location": {"lon": round(lon, 6), "lat": round(lat, 6)},
        "building_height_m": building_height_m,
        "emission_class": emission_class,
        "emission_description": em_spec["label"],
        "standard": standard,
        "limit_no2_ug_m3": no2_limit,
        "worst_receptor_no2_ug_m3": round(worst_receptor_no2, 2),
        "local_corridor_wind_m_s": round(local_wind_speed, 2),
        "reasons": reasons,
        "impacted_receptors": impacted_receptors,
    }


def compute_exposure_advisory(
    sim: SimulationGrid,
    stations_payload: dict[str, Any],
    group: str = "pregnant",
) -> dict[str, Any]:
    """Compute 3-tier exposure zones (Low / Caution / Avoid Outdoor Work) coupling plumes and heat."""
    thresholds = {
        "general": {"caution_no2": 25.0, "avoid_no2": 40.0, "caution_t": 30.0, "avoid_t": 35.0},
        "pregnant": {"caution_no2": 18.0, "avoid_no2": 25.0, "caution_t": 27.5, "avoid_t": 31.5},
        "respiratory": {"caution_no2": 18.0, "avoid_no2": 28.0, "caution_t": 28.5, "avoid_t": 33.0},
    }
    th = thresholds.get(group, thresholds["pregnant"])
    fluid = sim.mask[0] == 0
    n_fluid = max(1, int(np.sum(fluid)))

    avoid_mask = fluid & ((sim.c >= th["avoid_no2"]) | (sim.T >= th["avoid_t"]))
    caution_mask = fluid & (~avoid_mask) & ((sim.c >= th["caution_no2"]) | (sim.T >= th["caution_t"]))
    low_mask = fluid & (~avoid_mask) & (~caution_mask)

    avoid_pct = round(100.0 * int(np.sum(avoid_mask)) / n_fluid, 1)
    caution_pct = round(100.0 * int(np.sum(caution_mask)) / n_fluid, 1)
    low_pct = round(100.0 - avoid_pct - caution_pct, 1)

    # Sample coarse 4x4 grid polygons (GeoJSON FeatureCollection) for map visualization.
    ny, nx = sim.c.shape
    step = max(4, nx // 16)
    features: list[dict[str, Any]] = []
    for j0 in range(0, ny, step):
        for i0 in range(0, nx, step):
            j1 = min(ny, j0 + step)
            i1 = min(nx, i0 + step)
            block_fluid = fluid[j0:j1, i0:i1]
            if not np.any(block_fluid):
                continue
            no2_val = float(np.max(sim.c[j0:j1, i0:i1][block_fluid]))
            temp_val = float(np.max(sim.T[j0:j1, i0:i1][block_fluid]))
            if no2_val >= th["avoid_no2"] or temp_val >= th["avoid_t"]:
                tier = "Avoid Outdoor Work"
                color = "#c62828"
            elif no2_val >= th["caution_no2"] or temp_val >= th["caution_t"]:
                tier = "Caution for Sensitive Groups"
                color = "#ef6c00"
            else:
                tier = "Low"
                color = "#2e7d32"

            lon0, lat0 = local_to_lonlat(sim.origin_lon, sim.origin_lat, i0 * sim.district.dx, j0 * sim.district.dy)
            lon1, lat1 = local_to_lonlat(sim.origin_lon, sim.origin_lat, i1 * sim.district.dx, j1 * sim.district.dy)
            features.append(
                {
                    "type": "Feature",
                    "properties": {
                        "tier": tier,
                        "color": color,
                        "max_no2_ug_m3": round(no2_val, 1),
                        "max_temp_c": round(temp_val, 1),
                    },
                    "geometry": {
                        "type": "Polygon",
                        "coordinates": [[[lon0, lat0], [lon1, lat0], [lon1, lat1], [lon0, lat1], [lon0, lat0]]],
                    },
                }
            )

    if avoid_pct > 0:
        overall = "Avoid Outdoor Work in Red Zones"
        guidance = (
            "Pregnant workers and sensitive groups should avoid prolonged outdoor duties inside red downwind plume or heat-stagnation pockets; relocate shifts upwind into green zones."
            if group == "pregnant"
            else "Sensitive groups should avoid heavy outdoor exertion inside red downwind zones during this wind window."
        )
    elif caution_pct > 0:
        overall = "Caution for Sensitive Groups"
        guidance = "Moderate downwind plume or thermal buildup detected; shorten continuous outdoor shifts in amber zones."
    else:
        overall = "Low Exposure Across District"
        guidance = "Current wind dispersion keeps simulated NO₂ and thermal stress below sensitive caution limits across the district."

    return {
        "district": sim.district.id,
        "group": group,
        "thresholds": th,
        "overall_status": overall,
        "guidance": guidance,
        "zone_shares_pct": {
            "low": max(0.0, low_pct),
            "caution": caution_pct,
            "avoid": avoid_pct,
        },
        "station_count": len(stations_payload.get("stations", [])),
        "zones": {"type": "FeatureCollection", "features": features},
        "disclaimer": "Preventive environmental exposure guidance based on modelled plumes and heat stress; not medical advice.",
    }
