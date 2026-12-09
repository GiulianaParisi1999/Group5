import csv
import json

import geopandas as gpd
import pytest
from shapely.geometry import Point, box

from src.render_demo import render_demo


def test_offline_preview_keeps_evidence_and_ranked_sites_separate(tmp_path):
    gpkg = tmp_path / "pilot.gpkg"
    area = box(90_000, 435_000, 90_100, 435_100)
    for layer in ("boundary", "buildings", "roads", "green_ground", "heat_cells"):
        gpd.GeoDataFrame(
            {"heat_priority": [0.8]}, geometry=[area], crs=28992
        ).to_file(gpkg, layer=layer)

    sites = tmp_path / "sites.csv"
    with sites.open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(
            ["rank", "site_id", "x_rd", "y_rd", "marginal_crown_m2", "reason", "site_checks"]
        )
        writer.writerow([1, "RD-1", 90_010, 435_030, 42.24, "Low green cover", "Review utilities"])

    evidence = tmp_path / "evidence.json"
    evidence.write_text(
        json.dumps(
            {
                "area": "Example & test",
                "scope_note": "Illustrative",
                "weather": {"value": "28 °C", "detail": "Station hour"},
                "simulation": {"value": "6,000 MWh/yr", "detail": "Reference simulation"},
                "sources": "Test provenance",
            }
        ),
        encoding="utf-8",
    )

    html = render_demo(gpkg, sites, evidence)

    assert "Example &amp; test" in html
    assert "NO₂ data unavailable" in html
    assert "Reference simulation" in html
    assert "data-rank=\"1\"" in html
    assert "translate(10 70)" in html
    assert "Low green cover" in html
    assert "Review utilities" in html
    assert "data-area=\"42.24\"" in html
    assert "<script src=" not in html


@pytest.mark.parametrize(
    ("cell_types", "expected_value", "expected_paths"),
    [
        pytest.param(None, "NO₂ data unavailable", 0, id="absent"),
        pytest.param(("point",), "NO₂ data unavailable", 0, id="no-polygon-cells"),
        pytest.param(
            ("missing-value", "infinite-value", "no-geometry"),
            "NO₂ data unavailable", 0, id="unusable-cells",
        ),
        pytest.param(("low", "point"), "19.25 µg/m³ NO₂", 1, id="single-usable-cell"),
        pytest.param(("low", "high", "point"), "19.25–23.50 µg/m³ NO₂", 2, id="usable-range"),
    ],
)
def test_no2_card_and_toggle_follow_usable_cells(tmp_path, cell_types, expected_value, expected_paths):
    gpkg = tmp_path / "pilot.gpkg"
    area = box(90_000, 435_000, 90_100, 435_100)
    gpd.GeoDataFrame(geometry=[area], crs=28992).to_file(gpkg, layer="boundary")
    if cell_types is not None:
        cells = {
            "low": (19.25, box(90_000, 435_000, 90_050, 435_100)),
            "high": (23.50, box(90_050, 435_000, 90_100, 435_100)),
            "point": (99.25, Point(90_010, 435_030)),
            "missing-value": (None, area),
            "infinite-value": (float("inf"), area),
            "no-geometry": (98.25, None),
        }
        values, geometries = zip(*(cells[cell_type] for cell_type in cell_types))
        gpd.GeoDataFrame({"no2_ug_m3": values}, geometry=list(geometries), crs=28992).to_file(
            gpkg, layer="no2_cells"
        )

    sites = tmp_path / "sites.csv"
    sites.write_text("rank,site_id,x_rd,y_rd,marginal_crown_m2,reason,site_checks\n", encoding="utf-8")
    evidence = tmp_path / "evidence.json"
    provenance = "RIVM GCN modelled annual background, 2025."
    evidence.write_text(
        json.dumps({
            "area": "Example",
            "scope_note": "Illustrative",
            "sources": "Test provenance",
            "pollution": {
                "value": "77.77–88.88 µg/m³ NO₂",
                "detail": f"{provenance} Toggle the map layer to see the cell footprints.",
            },
        }),
        encoding="utf-8",
    )

    html = render_demo(gpkg, sites, evidence)

    assert f"03 / Air quality</p><strong>{expected_value}</strong>" in html
    assert "77.77–88.88" not in html
    assert html.count('<path class="no2-') == expected_paths
    assert ('id="toggle-no2"' in html) == bool(expected_paths)
    assert (provenance in html) == bool(expected_paths)
    if expected_paths:
        assert "<title>19.25 µg/m³ NO₂ · Modelled annual background" in html
    else:
        assert "Toggle the map layer" not in html
