"""Export a CityJSON viewer that can be opened directly from disk."""

import argparse
import base64
import csv
import json
import re
from html import escape
from math import isfinite
from numbers import Real
from pathlib import Path
from string import Template

import geopandas as gpd
from shapely.geometry import Polygon

from .rank_trees import CROWN_RADIUS_M, RD_NEW_CRS

VIEWER = Path(__file__).with_name("viewer")


def _polygon_rings(geometry, center_x, center_y) -> list:
    if geometry is None or geometry.is_empty:
        return []
    if geometry.geom_type in {"GeometryCollection", "MultiPolygon"}:
        return [ring for part in geometry.geoms for ring in _polygon_rings(part, center_x, center_y)]
    if not isinstance(geometry, Polygon):
        return []
    return [[
        [[round(x - center_x, 3), round(y - center_y, 3)] for x, y, *_ in list(ring.coords)[:-1]]
        for ring in (geometry.exterior, *geometry.interiors)
    ]]


def pilot_payload(geopackage: Path, recommendations: Path, evidence_path: Path) -> dict:
    layers = set(gpd.list_layers(geopackage)["name"])
    boundary = gpd.read_file(geopackage, layer="boundary")
    west, south, east, north = map(float, boundary.total_bounds)
    if boundary.empty or not (east > west and north > south) or boundary.crs != RD_NEW_CRS:
        raise ValueError("The pilot needs a non-empty EPSG:28992 boundary.")
    center_x = (west + east) / 2
    center_y = (south + north) / 2
    ground = {"boundary": [{"polygons": _polygon_rings(boundary.geometry.union_all(), center_x, center_y)}]}
    for layer in ("green_cover", "roads", "water", "heat_cells", "no2_cells"):
        source = "green_ground" if layer == "green_cover" and layer not in layers else layer
        records = ground[layer] = []
        if source not in layers:
            continue
        features = gpd.read_file(geopackage, layer=source)
        if features.crs != RD_NEW_CRS:
            raise ValueError(f"{layer} must use EPSG:28992.")
        for feature in features.itertuples():
            polygons = _polygon_rings(feature.geometry, center_x, center_y)
            if not polygons:
                continue
            record = {"polygons": polygons}
            if layer == "heat_cells":
                value = float(feature.heat_priority)
                if not 0 <= value <= 1:
                    continue
                record.update(value=value, shade=min(4, int(value * 5)))
            elif layer == "no2_cells":
                value = getattr(feature, "no2_ug_m3", None)
                if not (isinstance(value, Real) and isfinite(value) and value >= 0):
                    continue
                record["value"] = float(value)
            records.append(record)

    evidence = json.loads(evidence_path.read_text(encoding="utf-8"))
    evidence["pollution_value"] = "NO₂ data unavailable"
    no2_cells = ground["no2_cells"]
    if no2_cells:
        low = min(cell["value"] for cell in no2_cells)
        high = max(cell["value"] for cell in no2_cells)
        spread = f"{low:.2f}–{high:.2f}" if high != low else f"{low:.2f}"
        evidence["pollution_value"] = f"{spread} µg/m³ NO₂"
        for cell in no2_cells:
            cell["shade"] = round((cell["value"] - low) / (high - low) * 4) if high != low else 2

    with recommendations.open(encoding="utf-8", newline="") as file:
        sites = sorted(({
            "rank": int(site["rank"]),
            "id": site["site_id"],
            "xy": [float(site["x_rd"]) - center_x, float(site["y_rd"]) - center_y],
            "area": float(site["marginal_crown_m2"]),
            "reason": site["reason"],
            "checks": site["site_checks"],
        } for site in csv.DictReader(file)), key=lambda site: site["rank"])

    return {
        "bounds": [west, south, east, north],
        "ground": ground,
        "sites": sites,
        "crown_radius": CROWN_RADIUS_M,
        "evidence": evidence,
    }


def render_viewer(geopackage: Path, recommendations: Path, evidence_path: Path, model: Path) -> str:
    payload = pilot_payload(geopackage, recommendations, evidence_path)
    bundle = VIEWER / "node_modules/.cache/rotterdam-viewer.js"
    if not bundle.is_file():
        raise FileNotFoundError("Build the viewer first: npm --prefix src/viewer run build")
    script = bundle.read_text(encoding="utf-8")
    if "</script" in script.lower():
        raise ValueError("The generated JavaScript must be safe to embed in a script element.")
    licenses = "\n\n".join(
        package + "\n" + (VIEWER / "node_modules" / package / "LICENSE").read_text(encoding="utf-8")
        for package in ("cityjson-threejs-loader", "three", "earcut")
    )
    template = Template((VIEWER / "index.html").read_text(encoding="utf-8"))
    page = template.substitute(
        area=escape(payload["evidence"]["area"]),
        scope_note=escape(payload["evidence"]["scope_note"]),
        pilot=json.dumps(payload, separators=(",", ":"), ensure_ascii=False).replace("<", "\\u003c"),
        city_model=base64.b64encode(model.read_bytes()).decode("ascii"),
        styles=(VIEWER / "viewer.css").read_text(encoding="utf-8"),
        script=script,
        licenses=escape(licenses),
    )
    # Bundled shader strings and licence text may include trailing spaces.
    return re.sub(r"[ \t]+$", "", page, flags=re.MULTILINE)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True, help="Pilot GeoPackage")
    parser.add_argument("--sites", type=Path, required=True, help="Ranked recommendation CSV")
    parser.add_argument("--evidence", type=Path, required=True, help="Evidence card JSON")
    parser.add_argument("--model", type=Path, required=True, help="3DBAG extract (.city.json.gz)")
    parser.add_argument("--output", type=Path, required=True, help="Self-contained HTML viewer")
    args = parser.parse_args()
    args.output.write_text(
        render_viewer(args.input, args.sites, args.evidence, args.model), encoding="utf-8", newline="\n"
    )


if __name__ == "__main__":
    main()
