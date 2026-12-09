"""Convert urban wind simulation output to the windsim-grid format the browser viewer reads.

STUB. The writer (`write_dataset`) works and is tested by `selftest`; the readers for PALM-4U
and OpenLB are outlines with TODOs. The format is described in
src/visualization/README.md ("Wind simulation data format") and mirrored in
src/visualization/src/lib/windsim/format.js.

    python src/windsim/convert_to_windsim.py selftest
    python src/windsim/convert_to_windsim.py palm   OUT_DIR RUN_225.nc --case d225 --direction 225 --ref-speed 5
    python src/windsim/convert_to_windsim.py openlb OUT_DIR run_225/ --case d225 --direction 225 --ref-speed 5

Run once per inflow direction (one simulation each) into the same OUT_DIR: each run adds a
case and the manifest is merged. Needs numpy; PALM needs xarray + netCDF4, OpenLB needs
pyvista (or vtk).
"""

from __future__ import annotations

import argparse
import json
import tempfile
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

FORMAT = "windsim-grid"
VERSION = 1
EARTH_RADIUS_M = 6378137.0

# How each variable is stored. Must stay in step with format.js and the README.
VARIABLES = {
    "u": dict(unit="m/s", dims="zyx", dtype="int16", scale=0.002, offset=0, steady=True, description="eastward wind"),
    "v": dict(unit="m/s", dims="zyx", dtype="int16", scale=0.002, offset=0, steady=True, description="northward wind"),
    "w": dict(unit="m/s", dims="zyx", dtype="int16", scale=0.002, offset=0, steady=True, description="upward wind"),
    "T": dict(unit="°C", dims="yx", height=1.75, dtype="int16", scale=0.01, offset=0, steady=False, description="air temperature"),
    "c": dict(unit="µg/m³", dims="yx", height=1.75, dtype="uint16", scale=0.01, offset=0, steady=False, description="pollutant concentration"),
}
LIMITS = {"int16": (-32768, 32767), "uint16": (0, 65535), "uint8": (0, 255)}


@dataclass
class Case:
    """One simulation run, already on a regular grid with x east, y north, z up (metres).

    Arrays are indexed [z, y, x] for 3D and [y, x] for 2D (or [t, ...] when time-varying);
    j = 0 is the southern row, k = 0 the lowest layer.
    """

    case_id: str
    direction_deg: float  # where the inflow comes from, clockwise from north
    reference_speed: float  # m/s at reference_height, the inflow that the run was driven with
    reference_height: float
    origin_lon: float  # south-west corner of the grid
    origin_lat: float
    dx: float
    dy: float
    dz: float
    u: np.ndarray  # [z, y, x], time-averaged
    v: np.ndarray
    w: np.ndarray
    mask: np.ndarray  # [z, y, x], 1 inside buildings
    times: list[dict] = field(default_factory=lambda: [{"t": 0, "label": "mean"}])
    T: np.ndarray | None = None  # [t, y, x] at 1.75 m, °C
    c: np.ndarray | None = None  # [t, y, x] at 1.75 m, µg/m³
    synthetic: bool = False
    title: str = ""
    notes: str = ""
    sources: list[dict] = field(default_factory=list)


# ── Writer ──────────────────────────────────────────────────────────────────────────────────


def encode(values: np.ndarray, spec: dict) -> bytes:
    """Physical values → little-endian stored integers (x fastest)."""
    dtype = spec["dtype"]
    if dtype == "float32":
        return np.ascontiguousarray(values, dtype="<f4").tobytes()
    lo, hi = LIMITS[dtype]
    raw = np.clip(np.rint((np.nan_to_num(values) - spec["offset"]) / spec["scale"]), lo, hi)
    return np.ascontiguousarray(raw, dtype=np.dtype(dtype).newbyteorder("<")).tobytes()


def write_dataset(out: Path, case: Case) -> None:
    """Add one case to the dataset in `out`, creating or checking the manifest."""
    nz, ny, nx = case.u.shape
    for name in ("v", "w", "mask"):
        if getattr(case, name).shape != (nz, ny, nx):
            raise ValueError(f"{name} has shape {getattr(case, name).shape}, expected {(nz, ny, nx)}")
    grid = dict(nx=nx, ny=ny, nz=nz, dx=case.dx, dy=case.dy, dz=case.dz)
    out.mkdir(parents=True, exist_ok=True)
    manifest_file = out / "manifest.json"

    variables = {k: VARIABLES[k] for k in ("u", "v", "w")}
    if case.T is not None:
        variables["T"] = VARIABLES["T"]
    if case.c is not None:
        variables["c"] = VARIABLES["c"]

    if manifest_file.exists():
        manifest = json.loads(manifest_file.read_text())
        if manifest["grid"] != grid:
            raise ValueError(f"grid {grid} differs from the dataset's {manifest['grid']}")
        if manifest["times"] != case.times:
            raise ValueError("times differ from the dataset's")
        manifest["cases"] = [c for c in manifest["cases"] if c["id"] != case.case_id]
        manifest["variables"].update(variables)
        manifest["synthetic"] = manifest["synthetic"] or case.synthetic
    else:
        manifest = dict(
            format=FORMAT,
            version=VERSION,
            synthetic=case.synthetic,
            title=case.title,
            notes=case.notes,
            origin=dict(lon=case.origin_lon, lat=case.origin_lat),
            grid=grid,
            times=case.times,
            cases=[],
            variables=variables,
            path="{case}/{var}_{t}.bin",
            mask=dict(file="mask.bin", dtype="uint8", dims="zyx"),
            sources=case.sources,
        )
        (out / "mask.bin").write_bytes(np.ascontiguousarray(case.mask, dtype=np.uint8).tobytes())
    manifest["cases"].append(
        dict(id=case.case_id, direction_deg=case.direction_deg, reference_speed=case.reference_speed, reference_height=case.reference_height)
    )
    manifest["cases"].sort(key=lambda c: c["direction_deg"])

    folder = out / case.case_id
    folder.mkdir(exist_ok=True)
    for name in ("u", "v", "w"):
        values = np.where(case.mask > 0, 0, getattr(case, name))
        (folder / f"{name}_0000.bin").write_bytes(encode(values, VARIABLES[name]))
    for name in ("T", "c"):
        values = getattr(case, name)
        if values is None:
            continue
        if values.shape != (len(case.times), ny, nx):
            raise ValueError(f"{name} has shape {values.shape}, expected {(len(case.times), ny, nx)}")
        for t in range(len(case.times)):
            (folder / f"{name}_{t:04d}.bin").write_bytes(encode(values[t], VARIABLES[name]))

    manifest_file.write_text(json.dumps(manifest, indent="\t", ensure_ascii=False))


# ── Readers (STUBS) ─────────────────────────────────────────────────────────────────────────


def read_palm(path: Path, args: argparse.Namespace) -> Case:
    """PALM-4U NetCDF output (DATA_3D_AV_NETCDF for the wind, DATA_2D_XY_AV for 1.75 m fields).

    TODO, in order:
    1. Open with xarray (`xr.open_dataset(path)`); the averaged 3D file has u, v, w and, with
       the chemistry or salsa modules, kc_<species>. Temperature is `theta` (potential, K) or
       `ta` from the bio-met output; convert to °C.
    2. Unstagger: PALM uses an Arakawa C grid. u sits on `xu`, v on `yv`, w on `zw_3d`;
       interpolate all three to the scalar points (`x`, `y`, `zu_3d`) by averaging neighbours.
    3. Buildings: cells PALM marks as topography have fill values (or use the static driver's
       `buildings_3d`). Set mask = 1 there.
    4. Vertical grid: PALM's zu_3d may stretch above some height. Resample to a uniform dz
       (keep the lowest levels exact; the viewer assumes uniform layers).
    5. Georeference: global attributes `origin_lon`, `origin_lat` (or `origin_x`, `origin_y`
       in UTM/RD with `origin_z`), plus `rotation_angle`. The format has no rotation yet: if
       rotation_angle ≠ 0, rotate (u, v) and resample onto an east/north grid.
    6. Time: average over the analysis period for u, v, w (they are `steady` here); keep the
       time axis for T and c, labels from the run's start time + `time`.
    7. Take T and c at 1.75 m from the 2D xy output (or interpolate from 3D).
    8. Reference speed: the inflow profile's speed at 10 m from the dynamic driver or the
       `initializing_actions` / `ug_surface` settings of the run (the viewer scales by it).
    """
    raise NotImplementedError("PALM-4U reader: see the TODO list in read_palm()")


def read_openlb(path: Path, args: argparse.Namespace) -> Case:
    """OpenLB VTK output (.vti ImageData per time step, or a .pvd collection).

    TODO, in order:
    1. Read with pyvista (`pv.read(file)`); ImageData gives origin, spacing and dimensions
       directly. Point data `velocity` (vec3) and, if written, `temperature` / `concentration`.
    2. Units: OpenLB writes lattice or physical units depending on the functor; use the
       `SuperLatticePhysVelocity3D` output (m/s) or convert with the UnitConverter values.
    3. Axes: OpenLB's x, y, z are whatever the geometry used; map them to east, north, up
       (often y and z are swapped for STL-based urban geometries) and flip if needed.
    4. Mask: the material numbers (`SuperGeometry` output, 'material') — solid/bounce-back
       materials → 1.
    5. Average a window of time steps for u, v, w; keep per-step T and c if present.
    6. Georeference: OpenLB has none; take --origin-lon / --origin-lat (south-west corner of
       the domain) and --rotation from the command line.
    """
    raise NotImplementedError("OpenLB reader: see the TODO list in read_openlb()")


# ── Self-test ───────────────────────────────────────────────────────────────────────────────


def selftest() -> None:
    """Writes a tiny synthetic dataset, reads it back and checks the round trip."""
    nz, ny, nx = 4, 3, 5
    rng = np.random.default_rng(1)
    u = rng.normal(2, 1, (nz, ny, nx))
    v = rng.normal(-1, 1, (nz, ny, nx))
    w = rng.normal(0, 0.2, (nz, ny, nx))
    mask = np.zeros((nz, ny, nx), np.uint8)
    mask[:2, 1, 2] = 1
    times = [{"t": 0, "label": "12:00"}, {"t": 3600, "label": "13:00"}]
    T = rng.normal(28, 1, (2, ny, nx))
    c = rng.uniform(10, 60, (2, ny, nx))
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp)
        for direction in (0, 90):
            write_dataset(
                out,
                Case(f"d{direction:03d}", direction, 5, 10, 4.5, 51.9, 5, 5, 2.5, u, v, w, mask, times, T, c, synthetic=True, title="selftest"),
            )
        m = json.loads((out / "manifest.json").read_text())
        assert [c["id"] for c in m["cases"]] == ["d000", "d090"]
        back = np.frombuffer((out / "d090" / "u_0000.bin").read_bytes(), "<i2").reshape(nz, ny, nx) * 0.002
        expect = np.where(mask > 0, 0, u)
        assert np.abs(back - expect).max() <= 0.001 + 1e-9, "u round trip"
        backc = np.frombuffer((out / "d000" / "c_0001.bin").read_bytes(), "<u2").reshape(ny, nx) * 0.01
        assert np.abs(backc - c[1]).max() <= 0.005 + 1e-9, "c round trip"
        assert (out / "mask.bin").stat().st_size == nx * ny * nz
    print("selftest passed: manifest, cases, u and c round trip")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("selftest")
    for name in ("palm", "openlb"):
        s = sub.add_parser(name)
        s.add_argument("out", type=Path)
        s.add_argument("input", type=Path)
        s.add_argument("--case", required=True, help="case id, e.g. d225")
        s.add_argument("--direction", type=float, required=True, help="inflow direction, degrees from north")
        s.add_argument("--ref-speed", type=float, required=True, help="inflow speed at --ref-height, m/s")
        s.add_argument("--ref-height", type=float, default=10.0)
        s.add_argument("--origin-lon", type=float)
        s.add_argument("--origin-lat", type=float)
    args = p.parse_args()
    if args.cmd == "selftest":
        selftest()
        return
    reader = read_palm if args.cmd == "palm" else read_openlb
    write_dataset(args.out, reader(args.input, args))


if __name__ == "__main__":
    main()
