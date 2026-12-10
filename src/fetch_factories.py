"""Factories in Rotterdam city and 2 km around it, for the /industry page.

Writes data/industry/rotterdam-factories.json:
  - city: Rotterdam's urban districts (CBS wijken 2023, PDOK), port and outlying towns left out
  - zone: the city plus a 2 km band around it
  - prtr_ids: Emissieregistratie facilities (data/co2/rotterdam-co2.json) inside the zone and
    inside (or within 75 m of) OSM industrial land, storage terminals left out
  - osm: named production sites from OpenStreetMap inside the zone and on industrial land,
    not already a PRTR facility

Run from the repository root:  python src/fetch_factories.py
"""

import json
import math
import re
import sys
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

from shapely import transform
from shapely.geometry import LineString, Point, Polygon, mapping, shape
from shapely.ops import polygonize, unary_union

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "industry" / "rotterdam-factories.json"
CO2 = ROOT / "data" / "co2" / "rotterdam-co2.json"

WIJKEN = "https://api.pdok.nl/cbs/wijken-en-buurten-2023/ogc/v1/collections/wijken/items?gemeentecode=GM0599&limit=100&f=json"
OVERPASS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]

# The connected city. Left out: the port (Botlek-Europoort-Maasvlakte, Vondelingenplaat), the
# separate towns (Hoek van Holland, Rozenburg, Hoogvliet, Pernis) and open water.
CITY = [
    "Rotterdam Centrum", "Delfshaven", "Overschie", "Noord", "Hillegersberg-Schiebroek", "Kralingen-Crooswijk",
    "Feijenoord", "IJsselmonde", "Prins Alexander", "Charlois", "Spaanse Polder", "Nieuw Mathenesse",
    "Waalhaven-Eemhaven", "Rotterdam-Noord-West", "Rivium",
]
BUFFER_M = 2000
TOL_M = 75  # registered points sit on the address, often at the edge of the site
BBOX = "51.84,4.33,52.00,4.64"

# A local metre grid around Rotterdam: accurate to well under 1% over this area.
LAT0, LON0 = 51.92, 4.48
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110574


def to_m(c):
    c = c.copy()
    c[:, 0], c[:, 1] = (c[:, 0] - LON0) * KX, (c[:, 1] - LAT0) * KY
    return c


def to_ll(c):
    c = c.copy()
    c[:, 0], c[:, 1] = c[:, 0] / KX + LON0, c[:, 1] / KY + LAT0
    return c


def m(lon, lat):
    return (lon - LON0) * KX, (lat - LAT0) * KY


QUERY = f"""[out:json][timeout:180];
(way["landuse"="industrial"]({BBOX}); relation["landuse"="industrial"]({BBOX}););
out geom;
(
  nwr["man_made"="works"]({BBOX});
  nwr["industrial"]["name"]({BBOX});
  nwr["building"~"^(industrial|factory|manufacture)$"]["name"]({BBOX});
  nwr["landuse"="industrial"]["name"]["operator"]({BBOX});
);
out center tags;"""

# OSM tags that mean something is made or processed there.
MAKE = {
    "factory", "food_industry", "bakery", "bread", "brewery", "distillery", "furniture", "machine_shop", "slaughterhouse",
    "shipyard", "refinery", "oil", "chemical", "chemistry", "metal_processing", "metalworking", "steelmaking",
    "concrete_plant", "asphalt_plant", "cement", "sawmill", "printing", "textile", "paper_mill", "recycling",
    "power_plant", "mill", "manufacture", "electrical", "glass", "plastics", "pharmaceutical", "dairy", "coffee",
}
NOT_MAKE = {"pumping_station", "container_terminal", "distributor", "port", "warehouse", "depot", "logistics", "cooling"}
SKIP = re.compile(r"gemaal|onderstation|garage|pumping|depot|meetstation|NAM-locatie|terminal|bedrijventerrein|station|cool port", re.I)

# Checked by hand: OSM tags these only as building=industrial or landuse=industrial.
ALLOW = {
    "w274042659": ("PepsiCo Quaker", "food factory"),
    "w274539073": ("Chefaro", "pharmaceutical factory"),
    "w1222712614": ("Warmtekrachtcentrale Vaanpark (Eneco)", "combined heat and power plant"),
    "w920978717": ("PerGen (Air Liquide)", "industrial gas and power plant"),
    "w783372421": ("Damen Shiprepair Dok 1", "shipyard"),
}
# Checked by hand: the same site as a PRTR facility (Nerefco/Shell Pernis, E.On Galileistraat, Damen).
DROP = {"w6319179", "w54075221", "w783372423"}

KIND = {
    "works": "factory / works", "factory": "factory", "manufacture": "manufacturing", "bread": "bakery",
    "bakery": "bakery", "oil": "oil refinery", "machine_shop": "machine shop", "furniture": "furniture workshop",
}


def get(url, data=None):
    req = urllib.request.Request(url, data=data, headers={"User-Agent": "rotterdam-industry-map/1.0"})
    with urllib.request.urlopen(req, timeout=240) as r:
        return json.load(r)


def overpass():
    body = urllib.parse.urlencode({"data": QUERY}).encode()
    for url in OVERPASS:
        try:
            return get(url, body)["elements"]
        except Exception as e:  # mirrors are often busy: try the next one
            print(f"overpass {url}: {e}", file=sys.stderr)
    sys.exit("no Overpass server answered")


def is_factory(t, name):
    if SKIP.search(name) or t.get("industrial") in NOT_MAKE:
        return False
    if t.get("man_made") == "works" or t.get("building") in ("factory", "manufacture"):
        return True
    return t.get("industrial") in MAKE or "craft" in t


def industrial_land(elements):
    polys = []
    for e in elements:
        if e.get("tags", {}).get("landuse") != "industrial":
            continue
        if e["type"] == "way" and "geometry" in e:
            c = [m(p["lon"], p["lat"]) for p in e["geometry"]]
            if len(c) >= 4 and c[0] == c[-1]:
                polys.append(Polygon(c).buffer(0))
        elif e["type"] == "relation" and "members" in e:
            ring = lambda role: [LineString([m(p["lon"], p["lat"]) for p in x["geometry"]])
                                 for x in e["members"] if x.get("role") == role and x.get("geometry")]
            outer = unary_union(list(polygonize(unary_union(ring("outer")))))
            inner = ring("inner")
            if not outer.is_empty:
                polys.append(outer.difference(unary_union(list(polygonize(unary_union(inner))))) if inner else outer)
    return unary_union(polys)


def main():
    wijken = get(WIJKEN)["features"]
    city = transform(unary_union([shape(f["geometry"]) for f in wijken if f["properties"]["wijknaam"] in CITY]), to_m)
    zone = city.buffer(BUFFER_M, 32)

    elements = overpass()
    red = industrial_land(elements)

    def inside(lon, lat):
        p = Point(m(lon, lat))
        return zone.contains(p) and red.distance(p) <= TOL_M

    co2 = json.loads(CO2.read_text(encoding="utf-8"))
    prtr = [f for f in co2["facilities"] if f["sector"] != "logistics" and inside(f["lon"], f["lat"])]

    osm, seen = [], []
    for e in elements:
        t = e.get("tags", {})
        key = e["type"][0] + str(e["id"])
        if "geometry" in e or "members" in e or key in DROP or not t.get("name"):
            continue
        lat, lon = (e["lat"], e["lon"]) if "lat" in e else (e["center"]["lat"], e["center"]["lon"])
        if key in ALLOW:
            name, kind = ALLOW[key]
        elif is_factory(t, t["name"]):
            raw = t.get("industrial") or t.get("craft") or t.get("man_made") or t.get("building")
            name, kind = t["name"], KIND.get(raw, (raw or "factory").replace("_", " "))
        else:
            continue
        if not inside(lon, lat):
            continue
        x, y = m(lon, lat)
        if any(n == name.lower() and math.hypot(x - a, y - b) < 400 for n, a, b in seen):
            continue  # the same works mapped as a point and as a building
        if any(math.hypot(x - a, y - b) < 250 and name.split()[0].lower() in f["name"].lower()
               for f in prtr for a, b in [m(f["lon"], f["lat"])]):
            continue  # already pinned from the PRTR
        seen.append((name.lower(), x, y))
        osm.append({"id": f"osm-{key}", "name": name, "kind": kind, "operator": t.get("operator"),
                    "lon": round(lon, 6), "lat": round(lat, 6)})

    out = {
        "generated": date.today().isoformat(),
        "sources": {
            "city": "CBS wijken en buurten 2023 (PDOK), Rotterdam urban districts: " + ", ".join(CITY),
            "industrial_land": "OpenStreetMap landuse=industrial (Overpass API), © OpenStreetMap contributors, ODbL",
            "factories": "Emissieregistratie facilities (data/co2) and OpenStreetMap production sites",
        },
        "buffer_m": BUFFER_M,
        "city": mapping(transform(city.simplify(15), to_ll)),
        "zone": mapping(transform(zone.simplify(15), to_ll)),
        "prtr_ids": sorted(str(f["id"]) for f in prtr),
        "osm": sorted(osm, key=lambda o: o["name"].lower()),
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    text = re.sub(r"(\d+\.\d{6})\d+", r"\1", text)  # about 0.1 m is plenty
    OUT.write_text(text, encoding="utf-8")
    print(f"{len(prtr)} PRTR + {len(osm)} OSM factories -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
