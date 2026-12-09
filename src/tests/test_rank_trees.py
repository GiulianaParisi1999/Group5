import csv
import subprocess
import sys
from pathlib import Path

import geopandas as gpd
import pytest
from shapely.geometry import Point, Polygon, box

from src.rank_trees import Site, eligible_sites, rank_sites


CRS = "EPSG:28992"
CSV_FIELDS = [
    "rank", "site_id", "x_rd", "y_rd", "heat_priority", "near_sensitive",
    "near_road", "marginal_crown_m2", "reason", "site_checks",
]


def points(site_ids, coordinates, **attributes):
    fields = {
        "site_id": site_ids,
        "heat_priority": [0.5] * len(site_ids),
        "near_sensitive": [0] * len(site_ids),
        "near_road": [0] * len(site_ids),
        **attributes,
    }
    return gpd.GeoDataFrame(fields, geometry=[Point(x, y) for x, y in coordinates], crs=CRS)


def polygons(*geometries, crs=CRS):
    return gpd.GeoDataFrame(geometry=list(geometries), crs=crs)


@pytest.mark.parametrize(
    ("layer", "wrong_crs"),
    [
        ("candidates", "EPSG:4326"),
        ("green_ground", "EPSG:3857"),
        ("exclusions", "EPSG:4326"),
    ],
)
def test_reject_non_metric_inputs(layer, wrong_crs):
    layers = {
        "candidates": points(["A"], [(5, 5)]),
        "green_ground": polygons(box(0, 0, 30, 30)),
        "exclusions": polygons(box(10, 10, 15, 15)),
    }
    layers[layer] = layers[layer].set_crs(wrong_crs, allow_override=True)

    with pytest.raises(ValueError, match=rf"{layer}.*EPSG:28992"):
        eligible_sites(**layers)


def test_reject_rd_like_projection_with_unspecified_datum():
    rd_like = (
        "+proj=sterea +lat_0=52.1561605555556 +lon_0=5.38763888888889 "
        "+k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +units=m +type=crs"
    )
    candidates = points(["A"], [(5, 5)]).set_crs(rd_like, allow_override=True)

    with pytest.raises(ValueError, match="candidates.*EPSG:28992"):
        eligible_sites(candidates, polygons(box(0, 0, 30, 30)), polygons())


def test_exclude_unsafe_candidates():
    candidates = points(
        ["inside exclusion", "near exclusion", "off green", "safe", "exact clearance", "green edge"],
        [(12, 12), (9, 12), (35, 20), (5, 5), (8, 12), (0, 5)],
    )

    sites = eligible_sites(
        candidates, polygons(box(0, 0, 30, 30)), polygons(box(10, 10, 15, 15))
    )

    assert sites == [Site("safe", Point(5, 5), 0.5, False, False)]


@pytest.mark.parametrize(
    ("field", "values"),
    [
        ("site_id", ["A", "A"]),
        ("heat_priority", [float("nan"), 0.5]),
        ("heat_priority", [1.01, 0.5]),
        ("near_sensitive", [2, 0]),
        ("near_road", ["0", "1"]),
    ],
)
def test_reject_invalid_candidate_attributes(field, values):
    candidates = points(["A", "B"], [(5, 5), (10, 10)])
    candidates[field] = values

    with pytest.raises(ValueError, match=field):
        eligible_sites(candidates, polygons(box(0, 0, 30, 30)), polygons())


def test_ties_are_stable_and_coverage_is_unique():
    a = Site("A", Point(0, 0), 0.5, False, False)
    b = Site("B", Point(7, 0), 0.5, False, False)
    union_area = a.point.buffer(4).union(b.point.buffer(4)).area

    for sites in ([b, a], [a, b]):
        first, second = rank_sites(sites, existing_canopy=None)

        assert [first.site.site_id, second.site.site_id] == ["A", "B"]
        assert second.marginal_crown_m2 < first.marginal_crown_m2
        assert first.marginal_crown_m2 + second.marginal_crown_m2 == pytest.approx(
            union_area, abs=1e-6
        )


def test_crown_touching_canopy_keeps_full_area_and_ties_by_site_id():
    a = Site("A", Point(92000, 435000), 0.5, False, False)
    b = Site("B", Point(92020, 435000), 0.5, False, False)
    canopy = box(92024, 434995, 92026, 435005)
    full_area = Point(0, 0).buffer(4).area

    first, second = rank_sites([b, a], canopy)

    assert [first.site, second.site] == [a, b]
    assert first.marginal_crown_m2 == second.marginal_crown_m2 == full_area


def test_roundoff_in_equal_partial_crowns_preserves_id_order_and_area():
    a = Site("A", Point(92000, 435000), 0.5, False, False)
    b = Site("B", Point(280000, 600000), 0.5, False, False)
    canopy = box(92000, 434995, 92006, 435005).union(box(280000, 599995, 280006, 600005))

    first, second = rank_sites([b, a], canopy)

    assert [first.site, second.site] == [a, b]
    for placement in (first, second):
        half_crown_area = placement.site.point.buffer(4).area / 2
        assert placement.marginal_crown_m2 == pytest.approx(half_crown_area, rel=0, abs=1e-12)


def test_limits_do_not_fill_with_infeasible_sites():
    a = Site("A", Point(0, 0), 0.5, False, False)
    b = Site("B", Point(5, 0), 0.5, False, False)

    assert [placement.site for placement in rank_sites([a, b], None, limit=20)] == [a]
    assert rank_sites([a, b], None, limit=0) == []
    assert rank_sites([a], a.point.buffer(4)) == []


def test_priority_and_budget_prefix():
    low = Site("A", Point(0, 0), 0.2, False, False)
    high = Site("B", Point(20, 0), 0.8, False, False)

    full = rank_sites([low, high], None, limit=20)

    assert [placement.site for placement in full] == [high, low]
    assert rank_sites([low, high], None, limit=1) == full[:1]


def test_sensitive_bonus_affects_priority_at_rd_coordinates():
    a = Site("A", Point(92340, 435760), 0.6, False, True)
    b = Site("B", Point(92363, 435788), 0.4, True, False)

    assert [placement.site for placement in rank_sites([a, b], None)] == [b, a]


def test_recalculate_scores_after_placement_and_keep_exact_spacing():
    a = Site("A", Point(0, 0), 0.8, False, False)
    b = Site("B", Point(6, 0), 0.6, False, False)
    c = Site("C", Point(20, 0), 0.5, False, False)

    assert [placement.site for placement in rank_sites([a, b, c], None)] == [a, c, b]


def test_existing_canopy_removes_only_overlapping_crown_area():
    site = Site("A", Point(0, 0), 0.5, False, False)

    [placement] = rank_sites([site], box(0, -5, 5, 5))

    assert placement.marginal_crown_m2 == pytest.approx(site.point.buffer(4).area / 2)


@pytest.fixture
def pilot(tmp_path):
    path = tmp_path / "pilot.gpkg"
    points(
        ["école", "park", "unsafe"],
        [(92005, 435005), (92025, 435025), (92012, 435012)],
        heat_priority=[0.6, 0.3, 1.0],
        near_sensitive=[1, 0, 1],
        near_road=[1, 0, 1],
    ).to_file(path, layer="candidates", index=False)
    polygons(box(92000, 435000, 92030, 435030)).to_file(
        path, layer="green_ground", index=False
    )
    polygons(box(92010, 435010, 92015, 435015)).to_file(
        path, layer="exclusions", index=False
    )
    return path


def run_ranker(input_path, output_path):
    return subprocess.run(
        [
            sys.executable,
            str(Path(__file__).resolve().parents[1] / "rank_trees.py"),
            "--input", str(input_path), "--output", str(output_path),
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=False,
    )


def test_cli_writes_repeatable_utf8_csv(pilot, tmp_path):
    output = tmp_path / "proposed_trees.csv"
    repeat = tmp_path / "proposed_trees_again.csv"

    for path in (output, repeat):
        result = run_ranker(pilot, path)
        assert result.returncode == 0, result.stderr
        assert "Proposed crown coverage; existing canopy not assessed" in result.stdout

    assert output.read_bytes() == repeat.read_bytes()
    with output.open(encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream)
        assert reader.fieldnames == CSV_FIELDS
        first, second = reader

    assert (first["rank"], first["site_id"], second["rank"], second["site_id"]) == (
        "1", "école", "2", "park",
    )
    assert (float(first["x_rd"]), float(first["y_rd"])) == (92005, 435005)
    assert (float(first["heat_priority"]), first["near_sensitive"], first["near_road"]) == (
        0.6, "1", "1",
    )
    assert float(first["marginal_crown_m2"]) == pytest.approx(Point(0, 0).buffer(4).area)
    assert "heat" in first["reason"].lower()
    assert "near a mapped sensitive use" in first["reason"].lower()
    assert second["near_sensitive"] == "0"
    assert "sensitive-use proximity unconfirmed" in second["reason"].lower()
    assert "no mapped sensitive use nearby" not in second["reason"].lower()
    assert "ventilation review" in first["site_checks"].lower()
    assert "ventilation review" not in second["site_checks"].lower()
    for row in (first, second):
        checks = row["site_checks"].lower()
        assert all(
            term in checks for term in ("utilities", "soil", "planting permissions", "unverified")
        )


def test_cli_distinguishes_empty_canopy_from_absent_canopy(pilot, tmp_path):
    polygons().to_file(pilot, layer="canopy", geometry_type="Polygon", index=False)
    output = tmp_path / "proposed_trees.csv"

    result = run_ranker(pilot, output)

    assert result.returncode == 0, result.stderr
    assert "empty canopy layer" in result.stdout.lower()
    assert "canopy not assessed" not in result.stdout.lower()
    with output.open(encoding="utf-8", newline="") as stream:
        assert [row["site_id"] for row in csv.DictReader(stream)] == ["école", "park"]


def test_cli_writes_headers_when_canopy_covers_all_candidates(pilot, tmp_path):
    polygons(box(92000, 435000, 92030, 435030)).to_file(pilot, layer="canopy", index=False)
    output = tmp_path / "proposed_trees.csv"

    result = run_ranker(pilot, output)

    assert result.returncode == 0, result.stderr
    assert "Wrote 0 ranked" in result.stdout
    with output.open(encoding="utf-8", newline="") as stream:
        assert list(csv.reader(stream)) == [CSV_FIELDS]


@pytest.mark.parametrize(
    ("geometries", "crs", "geometry_type", "expected"),
    [
        pytest.param((box(4.4, 51.9, 4.5, 52.0),), "EPSG:4326", "Polygon", "EPSG:28992", id="wrong-crs"),
        pytest.param((Point(92004, 435004),), CRS, "Point", "polygon", id="non-polygon"),
        pytest.param(
            (Polygon([(92000, 435000), (92020, 435020), (92000, 435020), (92020, 435000)]),),
            CRS, "Polygon", "valid", id="self-intersection",
        ),
        pytest.param((), CRS, "Point", "polygon", id="empty-point-layer"),
    ],
)
def test_cli_rejects_malformed_canopy(pilot, tmp_path, geometries, crs, geometry_type, expected):
    polygons(*geometries, crs=crs).to_file(
        pilot, layer="canopy", geometry_type=geometry_type, index=False
    )
    output = tmp_path / "proposed_trees.csv"

    result = run_ranker(pilot, output)

    assert result.returncode != 0
    assert "canopy" in result.stderr.lower()
    assert expected in result.stderr
    assert "Traceback" not in result.stderr
    assert not output.exists()


def test_cli_does_not_replace_its_input(pilot):
    original = pilot.read_bytes()

    result = run_ranker(pilot, pilot)

    assert result.returncode != 0
    assert "output" in result.stderr.lower()
    assert pilot.read_bytes() == original
