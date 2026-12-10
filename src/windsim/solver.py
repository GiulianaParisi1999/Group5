"""3D diagnostic mass-consistent wind solver and plume/heat coupler for windsim-grid."""

from __future__ import annotations

from dataclasses import dataclass
import math
from typing import Any

import numpy as np
from scipy.fft import dctn, idctn
from shapely.geometry import Point, shape
from shapely.prepared import prep

from src.windsim.convert_to_windsim import (
    EARTH_RADIUS_M,
    FORMAT,
    VARIABLES,
    VERSION,
    encode,
)
from src.windsim.live_data import DistrictConfig


@dataclass
class SimulationGrid:
    """Solved 3D wind, building mask, concentration plume, and coupled temperature fields."""

    district: DistrictConfig
    origin_lon: float
    origin_lat: float
    direction_deg: float
    ref_speed: float
    ref_height: float
    u: np.ndarray  # [nz, ny, nx]
    v: np.ndarray  # [nz, ny, nx]
    w: np.ndarray  # [nz, ny, nx]
    mask: np.ndarray  # [nz, ny, nx] uint8
    c: np.ndarray  # [ny, nx] at 1.75 m, ug/m3
    T: np.ndarray  # [ny, nx] at 1.75 m, deg C
    buildings: dict[str, Any]
    emitters: list[dict[str, Any]]
    divergence_rms: float


def grid_origin(cfg: DistrictConfig) -> tuple[float, float]:
    """Return south-west corner (lon, lat) matching windsim-grid equirectangular local coordinates."""
    rad = math.pi / 180.0
    size_m = cfg.size_m
    origin_lon = cfg.center_lon - (size_m / 2) / (EARTH_RADIUS_M * math.cos(cfg.center_lat * rad) * rad)
    origin_lat = cfg.center_lat - (size_m / 2) / (EARTH_RADIUS_M * rad)
    return origin_lon, origin_lat


def lonlat_to_local(origin_lon: float, origin_lat: float, lon: float, lat: float) -> tuple[float, float]:
    rad = math.pi / 180.0
    x = (lon - origin_lon) * rad * EARTH_RADIUS_M * math.cos(origin_lat * rad)
    y = (lat - origin_lat) * rad * EARTH_RADIUS_M
    return x, y


def local_to_lonlat(origin_lon: float, origin_lat: float, x: float, y: float) -> tuple[float, float]:
    rad = math.pi / 180.0
    lon = origin_lon + x / (EARTH_RADIUS_M * math.cos(origin_lat * rad) * rad)
    lat = origin_lat + y / (EARTH_RADIUS_M * rad)
    return lon, lat


def rasterize_buildings(
    buildings_geojson: dict[str, Any],
    origin_lon: float,
    origin_lat: float,
    nx: int,
    ny: int,
    nz: int,
    dx: float,
    dy: float,
    dz: float,
) -> np.ndarray:
    """Convert GeoJSON building footprints with height `h` into a [nz, ny, nx] uint8 mask."""
    heights = np.zeros((ny, nx), dtype=np.float32)
    for feat in buildings_geojson.get("features", []):
        props = feat.get("properties") or {}
        h = float(props.get("h") or 0.0)
        if h <= 0 or not feat.get("geometry"):
            continue
        geom = shape(feat["geometry"])
        min_lon, min_lat, max_lon, max_lat = geom.bounds
        x0, y0 = lonlat_to_local(origin_lon, origin_lat, min_lon, min_lat)
        x1, y1 = lonlat_to_local(origin_lon, origin_lat, max_lon, max_lat)
        i_min = max(0, int(math.floor(x0 / dx)))
        i_max = min(nx - 1, int(math.ceil(x1 / dx)))
        j_min = max(0, int(math.floor(y0 / dy)))
        j_max = min(ny - 1, int(math.ceil(y1 / dy)))
        if i_min > i_max or j_min > j_max:
            continue
        prepared = prep(geom)
        rad = math.pi / 180.0
        cos_lat = math.cos(origin_lat * rad)
        for j in range(j_min, j_max + 1):
            lat_c = origin_lat + ((j + 0.5) * dy) / (EARTH_RADIUS_M * rad)
            for i in range(i_min, i_max + 1):
                lon_c = origin_lon + ((i + 0.5) * dx) / (EARTH_RADIUS_M * cos_lat * rad)
                if prepared.contains(Point(lon_c, lat_c)):
                    if h > heights[j, i]:
                        heights[j, i] = h

    z_centers = (np.arange(nz, dtype=np.float32) + 0.5) * dz
    mask = (heights[None, :, :] > z_centers[:, None, None]).astype(np.uint8)
    return mask


def _project_divergence_free_3d(
    u: np.ndarray,
    v: np.ndarray,
    w: np.ndarray,
    mask: np.ndarray,
    dx: float,
    dy: float,
    dz: float,
    iterations: int = 3,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, float]:
    """Enforce discrete 3D mass conservation (div u = 0) with Neumann DCT Poisson projection."""
    nz, ny, nx = u.shape
    kz = np.pi * np.arange(nz, dtype=np.float64) / nz
    ky = np.pi * np.arange(ny, dtype=np.float64) / ny
    kx = np.pi * np.arange(nx, dtype=np.float64) / nx
    lam = (
        (2.0 * (np.cos(kz) - 1.0) / (dz * dz))[:, None, None]
        + (2.0 * (np.cos(ky) - 1.0) / (dy * dy))[None, :, None]
        + (2.0 * (np.cos(kx) - 1.0) / (dx * dx))[None, None, :]
    )
    lam[0, 0, 0] = 1.0  # pin mean pressure mode

    solid = mask > 0
    u_out = np.where(solid, 0.0, u.astype(np.float64))
    v_out = np.where(solid, 0.0, v.astype(np.float64))
    w_out = np.where(solid, 0.0, w.astype(np.float64))

    for _ in range(iterations):
        # Zero normal velocity on solid faces before taking divergence.
        du_dx = np.zeros_like(u_out)
        dv_dy = np.zeros_like(v_out)
        dw_dz = np.zeros_like(w_out)

        du_dx[:, :, 1:-1] = (u_out[:, :, 2:] - u_out[:, :, :-2]) / (2.0 * dx)
        dv_dy[:, 1:-1, :] = (v_out[:, 2:, :] - v_out[:, :-2, :]) / (2.0 * dy)
        dw_dz[1:-1, :, :] = (w_out[2:, :, :] - w_out[:-2, :, :]) / (2.0 * dz)

        div = du_dx + dv_dy + dw_dz
        div_hat = dctn(div, type=2, norm="ortho")
        phi_hat = div_hat / lam
        phi_hat[0, 0, 0] = 0.0
        phi = idctn(phi_hat, type=2, norm="ortho")

        u_out[:, :, 1:-1] -= (phi[:, :, 2:] - phi[:, :, :-2]) / (2.0 * dx)
        v_out[:, 1:-1, :] -= (phi[:, 2:, :] - phi[:, :-2, :]) / (2.0 * dy)
        w_out[1:-1, :, :] -= (phi[2:, :, :] - phi[:-2, :, :]) / (2.0 * dz)

        u_out[solid] = 0.0
        v_out[solid] = 0.0
        w_out[solid] = 0.0
        w_out[0, :, :] = 0.0  # ground no-penetration

    # Measure final interior divergence RMS.
    div_int = (
        (u_out[1:-1, 1:-1, 2:] - u_out[1:-1, 1:-1, :-2]) / (2.0 * dx)
        + (v_out[1:-1, 2:, 1:-1] - v_out[1:-1, :-2, 1:-1]) / (2.0 * dy)
        + (w_out[2:, 1:-1, 1:-1] - w_out[:-2, 1:-1, 1:-1]) / (2.0 * dz)
    )
    fluid_int = ~solid[1:-1, 1:-1, 1:-1]
    rms = float(np.sqrt(np.mean(div_int[fluid_int] ** 2))) if np.any(fluid_int) else 0.0
    return u_out.astype(np.float32), v_out.astype(np.float32), w_out.astype(np.float32), rms


def solve_wind_and_plume(
    cfg: DistrictConfig,
    buildings: dict[str, Any],
    emitters: list[dict[str, Any]],
    direction_deg: float,
    speed_m_s: float,
    ambient_temp_c: float = 28.0,
    ref_height: float = 10.0,
    mask: np.ndarray | None = None,
) -> SimulationGrid:
    """Solve 3D mass-consistent wind field around buildings, then advect plumes and heat stress."""
    nx = int(round(cfg.size_m / cfg.dx))
    ny = int(round(cfg.size_m / cfg.dy))
    nz = cfg.nz
    origin_lon, origin_lat = grid_origin(cfg)

    if mask is None:
        mask = rasterize_buildings(buildings, origin_lon, origin_lat, nx, ny, nz, cfg.dx, cfg.dy, cfg.dz)

    # Meteorological convention: `direction_deg` is where wind comes FROM -> blows TOWARD `flow_rad`.
    flow_rad = math.radians((direction_deg + 180.0) % 360.0)
    dir_x = math.sin(flow_rad)  # east component
    dir_y = math.cos(flow_rad)  # north component

    z_centers = (np.arange(nz, dtype=np.float32) + 0.5) * cfg.dz
    abl_profile = max(0.3, speed_m_s) * np.power(np.maximum(z_centers, 0.5) / ref_height, 0.28)

    u0 = np.broadcast_to((abl_profile * dir_x)[:, None, None], (nz, ny, nx)).copy()
    v0 = np.broadcast_to((abl_profile * dir_y)[:, None, None], (nz, ny, nx)).copy()
    w0 = np.zeros((nz, ny, nx), dtype=np.float32)

    # Building height map in metres and downwind wake / windward updraft initialization.
    b_height = mask.sum(axis=0).astype(np.float32) * cfg.dz
    solid_2d = mask[0] > 0

    # Downwind wake attenuation along flow direction (1 to 4 building-heights downwind).
    step_dx = dir_x * (cfg.dx / cfg.dx)
    step_dy = dir_y * (cfg.dy / cfg.dy)
    wake_factor = np.ones((nz, ny, nx), dtype=np.float32)

    # Sample up to 12 cells upwind to detect obstacle wakes efficiently in NumPy.
    yy, xx = np.mgrid[0:ny, 0:nx]
    for lag in range(1, 14):
        src_x = np.clip(np.rint(xx - dir_x * lag).astype(int), 0, nx - 1)
        src_y = np.clip(np.rint(yy - dir_y * lag).astype(int), 0, ny - 1)
        up_h = b_height[src_y, src_x]
        dist_m = lag * cfg.dx
        in_wake = (up_h > 0) & (dist_m <= np.maximum(15.0, 3.5 * up_h))
        z_shield = z_centers[:, None, None] < (up_h[None, :, :] * 1.15)
        attenuation = 1.0 - 0.58 * np.exp(-dist_m / np.maximum(10.0, 1.8 * up_h))
        wake_factor = np.where(in_wake[None, :, :] & z_shield, np.minimum(wake_factor, attenuation[None, :, :]), wake_factor)

    # Windward updraft: cell immediately upwind of a building pushes air upward over roof.
    dn_x = np.clip(np.rint(xx + dir_x).astype(int), 0, nx - 1)
    dn_y = np.clip(np.rint(yy + dir_y).astype(int), 0, ny - 1)
    windward_h = b_height[dn_y, dn_x]
    has_wall_ahead = (windward_h > 0) & (~solid_2d)
    w0 = np.where(
        has_wall_ahead[None, :, :] & (z_centers[:, None, None] <= windward_h[None, :, :]),
        0.22 * abl_profile[:, None, None],
        w0,
    )

    u0 *= wake_factor
    v0 *= wake_factor

    u, v, w, div_rms = _project_divergence_free_3d(u0, v0, w0, mask, cfg.dx, cfg.dy, cfg.dz)

    # Compute pedestrian-height (1.75 m) wind speed for plume dispersion and thermal stagnation.
    ped_k = min(nz - 1, max(0, int(round(1.75 / cfg.dz - 0.5))))
    ped_speed = np.hypot(u[ped_k], v[ped_k])
    ped_speed_safe = np.maximum(ped_speed, 0.55)

    # Multi-source downwind Gaussian/advection plume at 1.75 m.
    cx = (np.arange(nx, dtype=np.float32) + 0.5) * cfg.dx
    cy = (np.arange(ny, dtype=np.float32) + 0.5) * cfg.dy
    gx, gy = np.meshgrid(cx, cy)

    excess_no2 = np.zeros((ny, nx), dtype=np.float32)
    for em in emitters:
        sx, sy = lonlat_to_local(origin_lon, origin_lat, em["lon"], em["lat"])
        q_g_s = float(em.get("emission_no2_g_s", 3.0))
        h_eff = max(2.0, float(em.get("stack_height_m", 10.0)))

        dx_src = gx - sx
        dy_src = gy - sy
        along = dx_src * dir_x + dy_src * dir_y
        cross = -dx_src * dir_y + dy_src * dir_x

        downwind = along > 0.0
        along_pos = np.where(downwind, np.maximum(along, 8.0), 8.0)
        # Pasquill-Gifford urban dispersion widths (metres).
        sigma_y = 0.22 * along_pos / np.sqrt(1.0 + 0.0004 * along_pos) + 4.0
        sigma_z = 0.20 * along_pos / np.sqrt(1.0 + 0.001 * along_pos) + 2.0

        # Concentration in ug/m^3 (1 g = 1e6 ug), modulated by local canyon wind speed.
        q_ug_s = q_g_s * 1e6
        plume = (
            q_ug_s
            / (2.0 * math.pi * ped_speed_safe * sigma_y * sigma_z)
            * np.exp(-0.5 * (cross / sigma_y) ** 2)
            * (
                np.exp(-0.5 * ((1.75 - h_eff) / sigma_z) ** 2)
                + np.exp(-0.5 * ((1.75 + h_eff) / sigma_z) ** 2)
            )
        )
        # Scale moderately for urban mixing realism; stagnant pockets amplify buildup.
        stagnation_boost = np.where(ped_speed < 1.2, 1.35, 1.0)
        excess_no2 += np.where(downwind & (~solid_2d), plume * 0.22 * stagnation_boost, 0.0)

    c = (cfg.background_no2_ug_m3 + excess_no2).astype(np.float32)
    c[solid_2d] = cfg.background_no2_ug_m3

    # Coupled temperature / heat stress field: rises in low-ventilation leeward zones and dense blocks.
    wind_cooling = np.clip(ped_speed / max(speed_m_s, 1.0), 0.0, 1.5)
    local_density = np.clip(b_height / 20.0, 0.0, 1.0)
    stagnation_heat = 2.6 * (1.0 - np.clip(wind_cooling, 0.0, 1.0)) + 1.4 * local_density
    T = (ambient_temp_c + stagnation_heat).astype(np.float32)
    T[solid_2d] = ambient_temp_c

    return SimulationGrid(
        district=cfg,
        origin_lon=origin_lon,
        origin_lat=origin_lat,
        direction_deg=direction_deg,
        ref_speed=speed_m_s,
        ref_height=ref_height,
        u=u,
        v=v,
        w=w,
        mask=mask,
        c=c,
        T=T,
        buildings=buildings,
        emitters=emitters,
        divergence_rms=div_rms,
    )


def build_windsim_manifest(
    cfg: DistrictConfig,
    emitters: list[dict[str, Any]],
    cases: list[dict[str, Any]],
    times: list[dict[str, Any]],
    synthetic: bool = False,
) -> dict[str, Any]:
    """Create a windsim-grid v1 manifest compatible with src/visualization/src/lib/windsim/format.js."""
    nx = int(round(cfg.size_m / cfg.dx))
    ny = int(round(cfg.size_m / cfg.dy))
    origin_lon, origin_lat = grid_origin(cfg)
    sources = [
        {"type": "line", "name": em["name"], "coordinates": em["line"]}
        for em in emitters
        if em.get("line")
    ]
    return {
        "format": FORMAT,
        "version": VERSION,
        "synthetic": synthetic,
        "title": f"{cfg.name} (3D diagnostic wind & industrial plumes)",
        "notes": "Solved by Python 3D mass-consistent voxel projection over 3DBAG + live HARMONIE/KNMI wind.",
        "origin": {"lon": origin_lon, "lat": origin_lat},
        "grid": {"nx": nx, "ny": ny, "nz": cfg.nz, "dx": cfg.dx, "dy": cfg.dy, "dz": cfg.dz},
        "times": times,
        "cases": cases,
        "variables": {k: VARIABLES[k] for k in ("u", "v", "w", "T", "c")},
        "path": "{case}/{var}_{t}.bin",
        "mask": {"file": "mask.bin", "dtype": "uint8", "dims": "zyx"},
        "buildings": "buildings.geojson",
        "sources": sources,
    }


def encode_variable(sim: SimulationGrid, var: str) -> bytes:
    """Encode a solved grid variable into windsim-grid little-endian binary bytes."""
    spec = VARIABLES[var]
    if var in ("u", "v", "w"):
        arr = np.where(sim.mask > 0, 0.0, getattr(sim, var))
    elif var == "T":
        arr = sim.T
    elif var == "c":
        arr = sim.c
    else:
        raise KeyError(f"Unsupported variable: {var}")
    return encode(arr, spec)
