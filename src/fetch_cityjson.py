"""Save the pilot's 3DBAG buildings and levels of detail as a single CityJSON file."""

import argparse
import gzip
import json
from collections.abc import Iterable, Iterator
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

ITEMS_URL = "https://api.3dbag.nl/collections/pand/items"
CRS = "https://www.opengis.net/def/crs/EPSG/0/7415"
KEPT_ATTRIBUTES = ("oorspronkelijkbouwjaar", "status", "b3_dak_type", "b3_h_maaiveld", "b3_h_dak_max")
Bounds = tuple[float, float, float, float]


def fetch_pages(bounds: Bounds) -> Iterator[dict]:
    query = urlencode({"bbox": ",".join(f"{value:g}" for value in bounds), "limit": 50})
    url = f"{ITEMS_URL}?{query}"
    visited = set()
    while url:
        if not url.startswith(f"{ITEMS_URL}?") or url in visited:
            raise ValueError(f"Unexpected 3DBAG pagination link: {url}")
        visited.add(url)
        with urlopen(url, timeout=45) as response:
            page = json.load(response)
        yield page
        url = next((link["href"] for link in page["links"] if link["rel"] == "next"), None)


def _offset_boundaries(boundaries: list, offset: int) -> list:
    return [
        _offset_boundaries(item, offset) if isinstance(item, list) else item + offset
        for item in boundaries
    ]


def combine_pages(pages: Iterable[dict], bounds: Bounds) -> dict:
    """Apply each page's transform, then quantize to a single millimetre grid."""
    west, south, _, _ = bounds
    origin = [west, south, 0]
    vertices = []
    objects = {}
    for page in pages:
        header = page["metadata"]
        if header["metadata"]["referenceSystem"].replace("http:", "https:") != CRS:
            raise ValueError("Expected RD New easting/northing and NAP height (EPSG:7415).")
        scale = header["transform"]["scale"]
        translate = header["transform"]["translate"]
        for feature in page["features"]:
            if feature["id"] in objects:
                continue
            offset = len(vertices)
            for vertex in feature["vertices"]:
                vertices.append([
                    round((value * step + shift - pivot) * 1000)
                    for value, step, shift, pivot in zip(vertex, scale, translate, origin, strict=True)
                ])
            for object_id, obj in feature["CityObjects"].items():
                if object_id in objects:
                    raise ValueError(f"Duplicate CityObject ID: {object_id}")
                geometry = [
                    {**geometry, "boundaries": _offset_boundaries(geometry["boundaries"], offset)}
                    for geometry in obj["geometry"]
                ]
                objects[object_id] = {**obj, "geometry": geometry}
                if "attributes" in obj:
                    attributes = obj["attributes"]
                    objects[object_id]["attributes"] = {
                        key: attributes[key] for key in KEPT_ATTRIBUTES if key in attributes
                    }

    if not objects or not vertices:
        raise ValueError("The 3DBAG response contains no building geometry.")
    axes = list(zip(*vertices))
    extent = [
        round(pivot + limit(axis) / 1000, 3)
        for limit in (min, max)
        for pivot, axis in zip(origin, axes, strict=True)
    ]
    return {
        "type": "CityJSON",
        "version": "2.0",
        "metadata": {"referenceSystem": CRS, "geographicalExtent": extent},
        "transform": {"scale": [0.001] * 3, "translate": origin},
        "CityObjects": dict(sorted(objects.items())),
        "vertices": vertices,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--boundary", type=Path, required=True, help="Pilot boundary GeoJSON with RD bounds")
    parser.add_argument("--output", type=Path, required=True, help="Compressed CityJSON output (.city.json.gz)")
    parser.add_argument("--pages", type=Path, help="Optional folder of saved API response pages, in page order")
    args = parser.parse_args()
    properties = json.loads(args.boundary.read_text(encoding="utf-8"))["features"][0]["properties"]
    if properties["rd_epsg"] != 28992:
        parser.error("The pilot boundary must use EPSG:28992.")
    bounds = tuple(properties[f"{edge}_rd"] for edge in ("west", "south", "east", "north"))
    if args.pages:
        pages = (json.loads(path.read_bytes()) for path in sorted(args.pages.glob("*.json")))
    else:
        pages = fetch_pages(bounds)
    model = combine_pages(pages, bounds)
    raw = json.dumps(model, separators=(",", ":"), allow_nan=False).encode("utf-8") + b"\n"
    args.output.write_bytes(gzip.compress(raw, mtime=0))
    print(f"Saved {len(model['CityObjects'])} city objects to {args.output}")


if __name__ == "__main__":
    main()
