from pathlib import Path

PILOT = Path(__file__).resolve().parents[2] / "data" / "pilot"


def test_scene_payload_uses_the_existing_pilot_and_native_evidence():
    from src.render_viewer import pilot_payload

    data = pilot_payload(PILOT / "pilot.gpkg", PILOT / "proposed_trees.csv", PILOT / "evidence.json")

    assert data["bounds"] == [93_700, 434_900, 94_200, 435_400]
    assert data["ground"]["boundary"][0]["polygons"][0][0][0] == [250, -250]
    assert len(data["ground"]["heat_cells"]) == 60
    assert sorted(cell["value"] for cell in data["ground"]["no2_cells"]) == [20.27, 20.41, 20.54, 24.15]
    assert [site["rank"] for site in data["sites"]] == list(range(1, 21))
    assert data["sites"][0]["xy"] == [-230, -5]
    assert round(sum(site["area"] for site in data["sites"])) == 1_004
    assert data["crown_radius"] == 4
    assert data["evidence"]["pollution_value"] == "20.27–24.15 µg/m³ NO₂"
