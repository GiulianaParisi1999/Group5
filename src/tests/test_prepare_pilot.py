import pytest
from shapely.geometry import box

from src.prepare_pilot import make_heat_cells


def test_heat_cells_exclude_water_and_unmapped_land():
    study = box(0, 0, 200, 50)
    covered = box(0, 0, 149, 50).union(box(150, 0, 200, 50))
    water = box(0, 0, 10, 50).union(box(150, 0, 200, 50))
    green = box(10, 0, 30, 50)

    cells = make_heat_cells(study, covered, green, water)

    assert cells.heat_priority.to_list() == pytest.approx([0.5, 1.0])
    assert cells.geometry.bounds.minx.to_list() == [0, 50]
    assert cells.crs.to_epsg() == 28992
