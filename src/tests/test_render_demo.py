import csv
import json

import geopandas as gpd
from shapely.geometry import box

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

    gpd.GeoDataFrame({"no2_ug_m3": [19.25]}, geometry=[area], crs=28992).to_file(
        gpkg, layer="no2_cells"
    )
    with_pollution_layer = render_demo(gpkg, sites, evidence)
    assert "19.25 µg/m³ NO₂" in with_pollution_layer
    assert 'id="toggle-no2"' in with_pollution_layer
    assert "Modelled annual background" in with_pollution_layer
