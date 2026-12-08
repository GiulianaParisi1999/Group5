"""Build the Afrikaanderwijk GeoPackage from the documented PDOK snapshot."""

import argparse
from math import ceil, floor
from pathlib import Path
from tempfile import TemporaryDirectory

import geopandas as gpd
from shapely.geometry import Point, box
from shapely.geometry.base import BaseGeometry
from shapely.prepared import prep

RD = 28992
CELL_SIZE = 50
GRID_SEAM_M2 = 0.1


def make_heat_cells(
    study: BaseGeometry, covered: BaseGeometry, green: BaseGeometry, water: BaseGeometry
) -> gpd.GeoDataFrame:
    """Keep 50 m cells with mapped land and omit cells with coverage gaps."""
    west, south, east, north = study.bounds
    records = []
    geometries = []
    for x in range(floor(west / CELL_SIZE) * CELL_SIZE, ceil(east), CELL_SIZE):
        for y in range(floor(south / CELL_SIZE) * CELL_SIZE, ceil(north), CELL_SIZE):
            cell = study.intersection(box(x, y, x + CELL_SIZE, y + CELL_SIZE))
            land = cell.difference(water)
            if land.area <= GRID_SEAM_M2 or land.difference(covered).area > GRID_SEAM_M2:
                continue
            records.append(1 - min(1.0, land.intersection(green).area / land.area))
            geometries.append(cell)
    return gpd.GeoDataFrame({"heat_priority": records}, geometry=geometries, crs=RD)


def _no2_cells(source: Path, study: BaseGeometry, output: Path) -> gpd.GeoDataFrame:
    import numpy as np
    import rasterio
    from rasterio.windows import Window, from_bounds

    with rasterio.open(source) as source_grid:
        if source_grid.crs is not None and source_grid.crs.to_epsg() != RD:
            raise ValueError("The RIVM grid must match its EPSG:28992 metadata.")
        if source_grid.res != (1000.0, 1000.0):
            raise ValueError("Expected the native 1 km RIVM grid.")
        fractional = from_bounds(*study.bounds, transform=source_grid.transform)
        col, row = floor(fractional.col_off), floor(fractional.row_off)
        window = Window(
            col,
            row,
            ceil(fractional.col_off + fractional.width) - col,
            ceil(fractional.row_off + fractional.height) - row,
        )
        if window.intersection(Window(0, 0, source_grid.width, source_grid.height)) != window:
            raise ValueError("The NO₂ grid does not cover the full pilot extent.")
        values = source_grid.read(1, window=window, masked=True)
        mask = np.ma.getmaskarray(values)
        transform = source_grid.window_transform(window)
        with rasterio.open(
            output,
            "w",
            driver="GTiff",
            crs=f"EPSG:{RD}",
            transform=transform,
            height=values.shape[0],
            width=values.shape[1],
            count=1,
            dtype=values.dtype,
            nodata=source_grid.nodata,
        ) as subset:
            subset.write(values, 1, masked=True)

    records = []
    for row in range(values.shape[0]):
        for col in range(values.shape[1]):
            if not mask[row, col]:
                value = values[row, col]
                west, north = transform * (col, row)
                east, south = transform * (col + 1, row + 1)
                records.append(
                    {
                        "no2_ug_m3": round(float(value), 2),
                        "west_rd": int(west),
                        "south_rd": int(south),
                        "geometry": study.intersection(box(west, south, east, north)),
                    }
                )
    return gpd.GeoDataFrame(
        records, columns=["no2_ug_m3", "west_rd", "south_rd", "geometry"], crs=RD
    )


def prepare_pilot(source: Path, output: Path, no2_grid: Path | None) -> None:
    """Clip display layers and keep the buffered features for feasibility checks."""
    extent = gpd.read_file(source / "pilot-boundary.geojson").iloc[0]
    study = box(extent.west_rd, extent.south_rd, extent.east_rd, extent.north_rd)
    neighbourhood = gpd.read_file(source / "cbs-afrikaanderwijk-2025.geojson").to_crs(RD)
    if not neighbourhood.geometry.union_all().covers(study):
        raise ValueError("The study window must be inside the CBS neighbourhood boundary.")
    boundary = gpd.GeoDataFrame(
        {"name": [extent["name"]], "buurtcode": [extent.buurtcode]}, geometry=[study], crs=RD
    )

    def bgt(collection: str, *fields: str) -> gpd.GeoDataFrame:
        frame = gpd.read_file(source / f"bgt-{collection}.geojson").to_crs(RD)
        ground = frame.loc[frame["relatieve_hoogteligging"] == 0]
        return ground[["lokaal_id", *fields, "geometry"]]

    buildings = bgt("pand", "bag_pnd")
    vegetation = bgt("begroeidterreindeel", "plus_fysiek_voorkomen")
    road_surfaces = bgt("wegdeel", "functie")
    roads = road_surfaces.loc[road_surfaces["functie"].str.startswith("rijbaan", na=False)]
    water = bgt("waterdeel")
    verges = bgt("ondersteunendwegdeel", "functie", "fysiek_voorkomen")
    banks = bgt("ondersteunendwaterdeel")
    bare_ground = bgt("onbegroeidterreindeel")
    green_verges = verges.loc[
        (verges["functie"] == "berm") & (verges["fysiek_voorkomen"] == "groenvoorziening")
    ]
    buildings_area = buildings.geometry.union_all()
    road_area = road_surfaces.geometry.union_all()
    water_area = water.geometry.union_all()
    vegetation_area = vegetation.geometry.union_all()
    green_verge_area = green_verges.geometry.union_all()
    green_cover = vegetation_area.union(green_verge_area)
    grass = vegetation.loc[vegetation["plus_fysiek_voorkomen"] == "gras- en kruidachtigen"]
    open_ground = grass.geometry.union_all().union(green_verge_area)
    exclusions = buildings_area.union(road_area).union(water_area)
    covered = (
        exclusions.union(vegetation_area)
        .union(verges.geometry.union_all())
        .union(banks.geometry.union_all())
        .union(bare_ground.geometry.union_all())
    )
    heat = make_heat_cells(study, covered, green_cover, water_area)
    inside = prep(study.buffer(-4).intersection(open_ground))
    road_context = prep(roads.geometry.union_all().buffer(30))

    west, south, east, north = (int(value) for value in study.bounds)
    records = []
    for x in range(west + 5, east, 5):
        for y in range(south + 5, north, 5):
            point = Point(x, y)
            if not inside.contains(point):
                continue
            scored = heat.loc[heat.geometry.covers(point), "heat_priority"]
            if not scored.empty:
                records.append(
                    {
                        "site_id": f"RD-{x}-{y}",
                        "heat_priority": float(scored.iloc[0]),
                        "near_sensitive": 0,
                        "near_road": int(road_context.covers(point)),
                        "geometry": point,
                    }
                )
    candidates = gpd.GeoDataFrame(
        records,
        columns=["site_id", "heat_priority", "near_sensitive", "near_road", "geometry"],
        crs=RD,
    )

    def polygons(geometry: BaseGeometry) -> gpd.GeoDataFrame:
        return gpd.GeoDataFrame(geometry=[geometry], crs=RD)

    layers = {
        "boundary": boundary,
        "buildings": gpd.clip(buildings, study, keep_geom_type=True),
        "green_cover": polygons(green_cover.intersection(study)),
        "green_ground": polygons(open_ground.intersection(study)),
        "roads": gpd.clip(roads, study, keep_geom_type=True),
        "water": gpd.clip(water, study, keep_geom_type=True),
        "exclusions": polygons(exclusions),
        "heat_cells": heat,
        "candidates": candidates,
    }

    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as temp:
        staging = Path(temp)
        gpkg = staging / output.name
        raster = staging / "no2.tif"
        if no2_grid is not None:
            layers["no2_cells"] = _no2_cells(no2_grid, study, raster)
        for name, layer in layers.items():
            layer.to_file(gpkg, layer=name)
        if no2_grid is not None:
            raster.replace(output.with_name("no2.tif"))
        gpkg.replace(output)
    print(f"{len(heat)} screened cells; {len(candidates)} candidate points; wrote {output}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pdok", type=Path, required=True, help="Folder of documented GeoJSON inputs")
    parser.add_argument("--output", type=Path, required=True, help="Output GeoPackage")
    parser.add_argument("--no2-grid", type=Path, help="Official, native RD New RIVM ASCII grid")
    args = parser.parse_args()
    prepare_pilot(args.pdok, args.output, args.no2_grid)


if __name__ == "__main__":
    main()
