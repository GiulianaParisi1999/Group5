"""Export an offline briefing from the QGIS-ready pilot and ranked CSV."""

import argparse
import csv
import json
from html import escape
from pathlib import Path
from string import Template

import geopandas as gpd
from pyproj import CRS
from shapely.geometry import Polygon
from shapely.geometry.base import BaseGeometry

RD_NEW = CRS.from_epsg(28992)


def _polygon_path(geometry: BaseGeometry, west: float, north: float) -> str:
    if geometry.is_empty:
        return ""
    if geometry.geom_type in {"GeometryCollection", "MultiPolygon"}:
        return " ".join(_polygon_path(part, west, north) for part in geometry.geoms)
    if not isinstance(geometry, Polygon):
        return ""
    rings = [geometry.exterior, *geometry.interiors]
    return " ".join(
        "M " + " L ".join(f"{x - west:.1f} {north - y:.1f}" for x, y, *_ in ring.coords) + " Z"
        for ring in rings
    )


def render_demo(geopackage: Path, recommendations: Path, evidence_path: Path) -> str:
    evidence = json.loads(evidence_path.read_text(encoding="utf-8"))
    layers = set(gpd.list_layers(geopackage)["name"])
    boundary = gpd.read_file(geopackage, layer="boundary")
    west, south, east, north = boundary.total_bounds
    if boundary.empty or east <= west or north <= south:
        raise ValueError("The pilot needs a non-empty boundary.")
    if boundary.crs != RD_NEW:
        raise ValueError("The pilot boundary must use EPSG:28992.")

    map_layers = {}
    for layer in ("boundary", "heat_cells", "green_cover", "water", "roads", "buildings", "no2_cells"):
        source_layer = "green_ground" if layer == "green_cover" and layer not in layers else layer
        features = gpd.read_file(geopackage, layer=source_layer) if source_layer in layers else None
        paths = []
        if features is not None:
            if features.crs != RD_NEW:
                raise ValueError(f"{layer} must use EPSG:28992.")
            if layer == "no2_cells" and not features.empty:
                low_no2 = features["no2_ug_m3"].min()
                high_no2 = features["no2_ug_m3"].max()
            for feature in features.itertuples():
                path = _polygon_path(feature.geometry, west, north)
                if layer == "heat_cells":
                    score = float(feature.heat_priority)
                    if not 0 <= score <= 1:
                        continue
                    paths.append(f'<path class="heat-{min(4, int(score * 5))}" d="{path}"/>')
                elif layer == "no2_cells" and path:
                    value = float(feature.no2_ug_m3)
                    shade = 2 if low_no2 == high_no2 else round(4 * (value - low_no2) / (high_no2 - low_no2))
                    paths.append(
                        f'<path class="no2-{shade}" d="{path}">'
                        f'<title>{value:.2f} µg/m³ NO₂ · Modelled annual background · 1 km</title></path>'
                    )
                elif path:
                    paths.append(f'<path d="{path}"/>')
        map_layers[layer] = "".join(paths)

    markers = []
    rows = []
    with recommendations.open(encoding="utf-8", newline="") as file:
        for site in csv.DictReader(file):
            rank = int(site["rank"])
            x = float(site["x_rd"]) - west
            y = north - float(site["y_rd"])
            area = float(site["marginal_crown_m2"])
            reason = escape(site["reason"])
            checks = escape(site["site_checks"])
            markers.append(
                f'<g class="tree" data-rank="{rank}" transform="translate({x:g} {y:g})">'
                f'<title>Site {rank}: {reason}. {checks}</title>'
                f'<circle class="crown" r="4"/><circle class="stem" r="1.5"/></g>'
            )
            rows.append(
                f'<li data-rank="{rank}" data-area="{area:g}">'
                f'<details><summary><span class="rank">{rank:02}</span> '
                f'<span>{escape(site["site_id"])}</span><b>{area:.1f} m²</b></summary>'
                f'<p>{reason}</p><p class="muted">{checks}</p></details></li>'
            )

    values = {key: escape(evidence[key]) for key in ("area", "scope_note", "sources")}
    for key, fallback in (
        ("weather", "Station weather unavailable"),
        ("pollution", "NO₂ data unavailable"),
        ("simulation", "No energy comparison available"),
    ):
        entry = evidence.get(key, {})
        values[f"{key}_value"] = escape(entry.get("value", fallback))
        values[f"{key}_detail"] = escape(entry.get("detail", ""))
    values["canopy_note"] = (
        "Incremental illustrated crown coverage beyond mapped existing canopy."
        if "canopy" in layers
        else "Proposed crown coverage; existing canopy not assessed."
    )
    values["no2_toggle"] = (
        '<label class="fine"><input id="toggle-no2" type="checkbox"> Show annual NO₂ background</label>'
        if map_layers["no2_cells"]
        else ""
    )
    template = Template(Path(__file__).with_name("briefing.html").read_text(encoding="utf-8"))
    return template.substitute(
        **values,
        **map_layers,
        width=f"{east - west:g}",
        height=f"{north - south:g}",
        markers="".join(markers),
        sites="".join(rows),
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True, help="Pilot GeoPackage")
    parser.add_argument("--sites", type=Path, required=True, help="Ranked recommendation CSV")
    parser.add_argument("--evidence", type=Path, required=True, help="Evidence card JSON")
    parser.add_argument("--output", type=Path, required=True, help="Self-contained HTML briefing")
    args = parser.parse_args()
    args.output.write_text(
        render_demo(args.input, args.sites, args.evidence),
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
