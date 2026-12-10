"""Walkable and cyclable streets around a point, from an OpenStreetMap extract, for
scripts/street-exposure.js when the Overpass API cannot be reached.

Needs pyosmium (pip install osmium) and the Geofabrik extract for Zuid-Holland:

    curl -L -o .cache/osm/zuid-holland-latest.osm.pbf https://download.geofabrik.de/europe/netherlands/zuid-holland/zuid-holland-latest.osm.pbf
    python scripts/street-osm.py .cache/osm/zuid-holland-latest.osm.pbf LON LAT RADIUS_M OUT.json

Writes Overpass-style JSON ({"elements": [...]}: ways with tags and node ids, then their nodes),
for the ways with a node within RADIUS_M of the point. Data © OpenStreetMap contributors (ODbL).
"""

import json
import math
import re
import sys

import osmium

HIGHWAY = re.compile(
    r"^(residential|living_street|unclassified|tertiary|tertiary_link|secondary|secondary_link|primary|primary_link"
    r"|service|pedestrian|footway|cycleway|path|track|steps|bridleway)$"
)


class Streets(osmium.SimpleHandler):
    def __init__(self, lon, lat, radius):
        super().__init__()
        self.lon, self.lat, self.radius = lon, lat, radius
        self.kx = 111320 * math.cos(math.radians(lat))
        self.ways = []
        self.nodes = {}

    def near(self, lon, lat):
        return math.hypot((lon - self.lon) * self.kx, (lat - self.lat) * 111320) <= self.radius

    def way(self, w):
        if not HIGHWAY.match(w.tags.get("highway", "")):
            return
        refs, inside = [], False
        for n in w.nodes:
            if not n.location.valid():
                continue
            refs.append(n.ref)
            self.nodes[n.ref] = (n.location.lon, n.location.lat)
            inside = inside or self.near(n.location.lon, n.location.lat)
        if inside and len(refs) > 1:
            self.ways.append({"type": "way", "id": w.id, "nodes": refs, "tags": {t.k: t.v for t in w.tags}})


def main():
    pbf, lon, lat, radius, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
    h = Streets(lon, lat, radius)
    h.apply_file(pbf, locations=True, idx="flex_mem")
    used = {r for w in h.ways for r in w["nodes"]}
    nodes = [{"type": "node", "id": r, "lon": h.nodes[r][0], "lat": h.nodes[r][1]} for r in used]
    with open(out, "w", encoding="utf-8") as f:
        json.dump({"elements": h.ways + nodes}, f)
    print(f"street-osm: {len(h.ways)} ways, {len(nodes)} nodes within {radius:.0f} m")


if __name__ == "__main__":
    main()
