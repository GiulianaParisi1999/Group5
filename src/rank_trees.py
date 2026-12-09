"""Screen and rank proposed tree stems from a local RD New GeoPackage."""

import argparse
import csv
from dataclasses import dataclass
from pathlib import Path
from tempfile import NamedTemporaryFile

import geopandas as gpd
from pandas.api.types import is_bool_dtype, is_float_dtype, is_integer_dtype
from pyproj import CRS
from shapely import prepare
from shapely.errors import GEOSException
from shapely.geometry import Point, Polygon
from shapely.geometry.base import BaseGeometry


RD_NEW_CRS = CRS.from_epsg(28992)
EXCLUSION_CLEARANCE_M = 2
STEM_SPACING_M = 6
CROWN_RADIUS_M = 4
# Absolute tolerance in weighted m² for floating-point roundoff in RD New overlays.
SCORE_TIE_TOLERANCE = 1e-8
POLYGON_TYPES = ("Polygon", "MultiPolygon")
CANDIDATE_FIELDS = ("site_id", "heat_priority", "near_sensitive", "near_road")
CSV_FIELDS = (
    "rank", "site_id", "x_rd", "y_rd", "heat_priority", "near_sensitive",
    "near_road", "marginal_crown_m2", "reason", "site_checks",
)


@dataclass(frozen=True)
class Site:
    site_id: str
    point: Point
    heat_priority: float
    near_sensitive: bool
    near_road: bool


@dataclass(frozen=True)
class Placement:
    site: Site
    marginal_crown_m2: float


def _validate_geometry(layer: gpd.GeoDataFrame, name: str, types: tuple[str, ...]) -> None:
    if layer.crs is None or not layer.crs.equals(RD_NEW_CRS):
        raise ValueError(f"{name}: expected {RD_NEW_CRS} (RD New); got {layer.crs or 'no CRS'}.")
    geometry = layer.geometry
    if (
        not geometry.geom_type.isin(types).all()
        or geometry.is_empty.any()
        or not geometry.is_valid.all()
    ):
        raise ValueError(f"{name}: expected valid, non-empty {' or '.join(types).lower()} geometries.")


def _validate_candidates(candidates: gpd.GeoDataFrame) -> None:
    missing = [field for field in CANDIDATE_FIELDS if field not in candidates.columns]
    if missing:
        raise ValueError(f"candidates: missing required fields: {', '.join(missing)}.")
    if candidates.empty:
        return

    ids = candidates["site_id"]
    has_text_ids = ids.map(lambda value: isinstance(value, str) and bool(value.strip())).all()
    if not has_text_ids or not ids.is_unique:
        raise ValueError("candidates: site_id must contain unique, non-empty text IDs.")

    heat = candidates["heat_priority"]
    if (
        not (is_float_dtype(heat) or is_integer_dtype(heat))
        or not heat.between(0, 1).fillna(False).all()
    ):
        raise ValueError("candidates: heat_priority must be numeric and between 0 and 1.")

    for field in ("near_sensitive", "near_road"):
        flags = candidates[field]
        if not (is_integer_dtype(flags) or is_bool_dtype(flags)) or not flags.isin((0, 1)).all():
            raise ValueError(f"candidates: {field} must contain only 0 or 1 flags.")


def eligible_sites(
    candidates: gpd.GeoDataFrame, green_ground: gpd.GeoDataFrame, exclusions: gpd.GeoDataFrame
) -> list[Site]:
    """Keep stems inside open green ground and more than 2 m from exclusions."""
    _validate_geometry(candidates, "candidates", ("Point",))
    _validate_geometry(green_ground, "green_ground", POLYGON_TYPES)
    _validate_geometry(exclusions, "exclusions", POLYGON_TYPES)
    _validate_candidates(candidates)

    green = green_ground.geometry.union_all()
    excluded = exclusions.geometry.union_all()
    eligible = candidates.geometry.within(green)
    if not excluded.is_empty:
        eligible &= candidates.geometry.distance(excluded) > EXCLUSION_CLEARANCE_M

    fields = [*CANDIDATE_FIELDS, candidates.geometry.name]
    rows = candidates.loc[eligible, fields].itertuples(index=False, name=None)
    return [
        Site(site_id, point, float(heat), bool(near_sensitive), bool(near_road))
        for site_id, heat, near_sensitive, near_road, point in rows
    ]


def rank_sites(
    sites: list[Site], existing_canopy: BaseGeometry | None, limit: int = 20
) -> list[Placement]:
    """Select a budget prefix by priority-weighted marginal crown coverage."""
    if limit <= 0:
        return []

    # Compute full area once so coordinate roundoff cannot break a tie between full crowns.
    full_crown_area = Point(0, 0).buffer(CROWN_RADIUS_M).area
    covered = existing_canopy if existing_canopy is not None else Polygon()
    remaining = [
        (site, site.point.buffer(CROWN_RADIUS_M))
        for site in sorted(sites, key=lambda site: site.site_id)
    ]
    placements: list[Placement] = []
    for _ in range(limit):
        prepare(covered)
        scored = []
        for site, crown in remaining:
            area = full_crown_area
            if covered.intersects(crown) and not covered.touches(crown):
                area = crown.difference(covered).area
            if area <= 0:
                continue
            score = area * (1 + site.heat_priority + 0.25 * site.near_sensitive)
            scored.append((score, site, crown, area))

        if not scored:
            break
        best_score = max(score for score, _, _, _ in scored)
        # Candidates are in site_id order. Measure each tie against the actual maximum.
        selected, crown, area = next(
            (site, crown, area)
            for score, site, crown, area in scored
            if best_score - score <= SCORE_TIE_TOLERANCE
        )
        placements.append(Placement(selected, area))
        covered = covered.union(crown)
        remaining = [
            (site, crown)
            for site, crown in remaining
            if selected.point.distance(site.point) >= STEM_SPACING_M
        ]
    return placements


def _read_layer(
    path: Path, layers: dict[str, str | None], name: str, types: tuple[str, ...]
) -> gpd.GeoDataFrame:
    if name not in layers:
        raise ValueError(f"Missing required GeoPackage layer: {name}.")
    geometry_type = layers[name]
    # Generic GeoPackage geometry layers are checked feature by feature after reading.
    if geometry_type is None or geometry_type.split()[0] not in (*types, "Unknown"):
        raise ValueError(f"{name}: expected a {' or '.join(types).lower()} layer.")
    try:
        return gpd.read_file(path, layer=name, engine="pyogrio")
    except RuntimeError as error:
        raise ValueError(f"Could not read the {name} layer: {error}") from error


def _write_csv(path: Path, placements: list[Placement]) -> None:
    stream = NamedTemporaryFile(
        mode="w", encoding="utf-8", newline="", dir=path.parent, delete=False
    )
    temporary_path = Path(stream.name)
    try:
        with stream:
            writer = csv.writer(stream)
            writer.writerow(CSV_FIELDS)
            for rank, placement in enumerate(placements, start=1):
                site = placement.site
                nearby = (
                    "near a mapped sensitive use" if site.near_sensitive
                    else "sensitive-use proximity unconfirmed"
                )
                reason = f"Heat-screening priority {site.heat_priority:g}; {nearby}."
                site_checks = "Utilities, soil and planting permissions unverified"
                if site.near_road:
                    site_checks += "; roadside ventilation review needed"
                writer.writerow((
                    rank, site.site_id, site.point.x, site.point.y, site.heat_priority,
                    int(site.near_sensitive), int(site.near_road), placement.marginal_crown_m2,
                    reason, site_checks,
                ))
        temporary_path.replace(path)
    finally:
        temporary_path.unlink(missing_ok=True)


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(
        description="Rank up to 20 proposed tree sites from a local RD New GeoPackage.",
        epilog="Use ranks 1 to 10 for the 10-tree budget. Clearance rules screen stem locations.",
    )
    parser.add_argument(
        "--input", type=Path, required=True,
        help="GeoPackage with candidates, green_ground, exclusions and optional canopy layers",
    )
    parser.add_argument("--output", type=Path, required=True, help="destination UTF-8 CSV")
    args = parser.parse_args(argv)

    try:
        input_path = args.input.resolve()
        if not input_path.is_file():
            raise ValueError(f"Input GeoPackage not found: {args.input}")
        if input_path == args.output.resolve():
            raise ValueError("The output CSV must be a different file from the input GeoPackage.")

        layers = dict(gpd.list_layers(input_path).itertuples(index=False, name=None))
        candidates = _read_layer(input_path, layers, "candidates", ("Point",))
        green = _read_layer(input_path, layers, "green_ground", POLYGON_TYPES)
        exclusions = _read_layer(input_path, layers, "exclusions", POLYGON_TYPES)
        canopy = None
        if "canopy" in layers:
            canopy_layer = _read_layer(input_path, layers, "canopy", POLYGON_TYPES)
            _validate_geometry(canopy_layer, "canopy", POLYGON_TYPES)
            canopy = canopy_layer.geometry.union_all()

        sites = eligible_sites(candidates, green, exclusions)
        placements = rank_sites(sites, canopy)
        _write_csv(args.output, placements)
    except (OSError, ValueError, RuntimeError, GEOSException) as error:
        parser.error(str(error))

    if canopy is None:
        print("Proposed crown coverage; existing canopy not assessed")
    elif canopy.is_empty:
        print("Proposed crown coverage; zero mapped canopy (empty canopy layer)")
    else:
        print("Proposed crown coverage beyond mapped canopy")
    if not sites:
        print("No candidates pass the green-ground and exclusion-clearance screen.")
    elif not placements:
        print("No eligible site adds crown coverage beyond mapped canopy.")
    print(f"Wrote {len(placements)} ranked placement(s) to {args.output}.")


if __name__ == "__main__":
    main()
