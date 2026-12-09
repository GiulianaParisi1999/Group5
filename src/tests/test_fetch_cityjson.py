def test_combines_page_specific_transforms_and_preserves_geometry_indexes():
    from src.fetch_cityjson import combine_pages

    def page(pand_id, x, y, z):
        part_id = f"{pand_id}-0"
        return {
            "metadata": {
                "metadata": {"referenceSystem": "https://www.opengis.net/def/crs/EPSG/0/7415"},
                "transform": {"scale": [0.01, 0.01, 0.01], "translate": [x, y, z]},
            },
            "features": [{
                "id": pand_id,
                "vertices": [[0, 0, 0], [100, 0, 0], [0, 100, 0]],
                "CityObjects": {
                    pand_id: {
                        "type": "Building",
                        "attributes": {"oorspronkelijkbouwjaar": 1912},
                        "children": [part_id],
                        "geometry": [{"type": "MultiSurface", "lod": "0", "boundaries": [[[0, 1, 2]]]}],
                    },
                    part_id: {
                        "type": "BuildingPart",
                        "parents": [pand_id],
                        "geometry": [{
                            "type": "Solid",
                            "lod": "2.2",
                            "boundaries": [[[[0, 1, 2]]]],
                            "semantics": {"values": [[0]], "surfaces": [{"type": "RoofSurface"}]},
                        }],
                    },
                },
            }],
        }

    # A repeated API feature must never add duplicate geometry or move its indexes.
    first = page("A", 93_701, 434_903, -0.1)
    second = page("B", 93_710.125, 434_920, 11)
    model = combine_pages([first, second, second], (93_700, 434_900, 94_200, 435_400))

    assert model["version"] == "2.0"
    assert model["metadata"]["referenceSystem"].endswith("/7415")
    assert model["transform"] == {
        "scale": [0.001, 0.001, 0.001], "translate": [93_700, 434_900, 0]
    }
    assert model["vertices"][0] == [1000, 3000, -100]
    assert model["vertices"][3:] == [[10125, 20000, 11000], [11125, 20000, 11000], [10125, 21000, 11000]]
    assert set(model["CityObjects"]) == {"A", "A-0", "B", "B-0"}
    part = model["CityObjects"]["B-0"]
    assert part["parents"] == ["B"]
    assert part["geometry"][0]["boundaries"] == [[[[3, 4, 5]]]]
    assert part["geometry"][0]["semantics"] == {"values": [[0]], "surfaces": [{"type": "RoofSurface"}]}
    assert second["features"][0]["CityObjects"]["B-0"]["geometry"][0]["boundaries"] == [[[[0, 1, 2]]]]
