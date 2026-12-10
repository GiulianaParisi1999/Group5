"""Hospitals and elderly care homes in the plume area, from an OpenStreetMap extract.

The Dutch registers have no open list of these with locations, so they come from OSM (ODbL).
Needs pyosmium (pip install osmium) and the Geofabrik extract for Zuid-Holland:

    curl -O https://download.geofabrik.de/europe/netherlands/zuid-holland/zuid-holland-latest.osm.pbf
    python scripts/plume-osm.py zuid-holland-latest.osm.pbf ../../data/plume/osm-care.json

Writes [[lon, lat, type, name], ...] with type 'hospital' or 'care'. Areas (buildings, sites)
become the mean of their outer ring; a site mapped both as a point and an area may appear twice.
"""

import json
import sys

import osmium

BBOX = (3.95, 51.82, 4.65, 52.00)


def kind(tags):
    if tags.get("amenity") == "hospital" or tags.get("healthcare") == "hospital":
        return "hospital"
    if tags.get("amenity") == "nursing_home" or tags.get("social_facility") in ("nursing_home", "assisted_living"):
        return "care"
    return None


def inside(lon, lat):
    return BBOX[0] <= lon <= BBOX[2] and BBOX[1] <= lat <= BBOX[3]


class Handler(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.out = []

    def add(self, tags, lon, lat):
        k = kind(tags)
        if k and inside(lon, lat):
            name = tags.get("name") or ("Hospital" if k == "hospital" else "Care home")
            self.out.append([round(lon, 6), round(lat, 6), k, name])

    def node(self, n):
        if kind(n.tags):
            self.add(n.tags, n.location.lon, n.location.lat)

    def area(self, a):
        if not kind(a.tags):
            return
        for ring in a.outer_rings():
            pts = [(p.lon, p.lat) for p in ring if p.location.valid()]
            if pts:
                self.add(a.tags, sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
            break


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    h = Handler()
    h.apply_file(src, locations=True)
    # The same name within ~150 m is one site (e.g. a point inside its own building outline).
    seen, out = [], []
    for s in h.out:
        if any(s[3] == t[3] and abs(s[0] - t[0]) < 0.002 and abs(s[1] - t[1]) < 0.0015 for t in seen):
            continue
        seen.append(s)
        out.append(s)
    with open(dst, "w") as f:
        json.dump(out, f, ensure_ascii=False)
    print(f"{sum(s[2] == 'hospital' for s in out)} hospitals, {sum(s[2] == 'care' for s in out)} care homes")
