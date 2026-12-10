#!/usr/bin/env python3
"""Build the Rotterdam CO2 dataset from the Dutch emissions register (Emissieregistratie).

For every facility point in the Rotterdam port and city box, it reads the facility's reported
air emissions and keeps carbon dioxide ("Koolstofdioxide") for every reported year, plus NOx for
the combustion check that sets the assumed stack.

Usage:
    python src/co2-viewer/tools/fetch_co2.py            # download (cached in .cache/co2/) and write
    python src/co2-viewer/tools/fetch_co2.py --fresh    # ignore the cache

Writes:
    data/co2/rotterdam-co2.json   the dataset (repository data folder)
    src/co2-viewer/co2.js         the same data as a script the web page loads

Standard library only. No API key. Source: https://www.emissieregistratie.nl, "Bron: Emissieregistratie".
Stack heights are ASSUMED per sector (same table as the team's regional plume view,
scripts/plume-sectors.js on the regional-plume-01 branch): the register gives yearly totals and a
location, not stack data.
"""
import argparse
import datetime as dt
import json
import pathlib
import re
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[3]
CACHE = ROOT / ".cache" / "co2"
OUT_DATA = ROOT / "data" / "co2" / "rotterdam-co2.json"
OUT_WEB = ROOT / "src" / "co2-viewer" / "co2.js"

BBOX = (3.95, 51.82, 4.65, 52.00)  # west, south, east, north: Maasvlakte to Rotterdam-Oost
UA = {"User-Agent": "co2-screening-prototype/0.1"}
POINTS = (
    "https://data.emissieregistratie.nl/geoserver/wms?service=WMS&version=1.1.1&request=GetFeatureInfo"
    "&layers=emissie_registratie:bedrijven&query_layers=emissie_registratie:bedrijven&styles=&srs=EPSG:4326"
    f"&bbox={','.join(map(str, BBOX))}&width=1&height=1&x=0&y=0&info_format=application/json&feature_count=50000"
)
COMPANIES = "https://data.emissieregistratie.nl/api/data/companies"
COMPANY = "https://data.emissieregistratie.nl/api/data/companies/{}"

# id, label, colour, assumed stack height (m), Briggs buoyancy flux (m4/s3), SBI code pattern
SECTORS = [
    ("energy", "Power and heat", "#e15759", 150, 400, r"^35"),
    ("refining", "Refineries", "#f28e2b", 100, 150, r"^19"),
    ("chemicals", "Chemicals and plastics", "#b07aa1", 50, 40, r"^2[012]"),
    ("waste", "Waste and wastewater", "#59a14f", 60, 60, r"^3[789]"),
    ("metals", "Metals and minerals", "#4e79a7", 40, 15, r"^2[345]"),
    ("logistics", "Storage and transport", "#76b7b2", 15, 0, r"^(4[69]|5[012])"),
    ("other", "Other industry", "#9c755f", 30, 10, r"."),
]
COMBUSTION_NOX_KG = 20000  # more NOx than this means a boiler, furnace or CHP plant
COMBUSTION = (40, 30)       # minimum stack and buoyancy for those


def sector_for(sbi):
    for s in SECTORS:
        if re.search(s[5], sbi or ""):
            return s
    return SECTORS[-1]


def get(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)


def cached(name, url, fresh):
    path = CACHE / name
    if path.exists() and not fresh:
        return json.loads(path.read_text(encoding="utf-8"))
    data = get(url)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fresh", action="store_true", help="download again instead of using .cache/co2")
    args = ap.parse_args()
    CACHE.mkdir(parents=True, exist_ok=True)

    points = cached("points.json", POINTS, args.fresh)
    companies = {str(c["companyId"]): c for c in cached("companies.json", COMPANIES, args.fresh)}
    where = {}
    for f in points["features"]:
        lon, lat = f["geometry"]["coordinates"]
        cid = str(f["properties"]["IRG_ID"])
        if BBOX[0] <= lon <= BBOX[2] and BBOX[1] <= lat <= BBOX[3] and cid in companies:
            where.setdefault(cid, (lon, lat))
    ids = sorted(where)
    with ThreadPoolExecutor(8) as ex:
        details = list(ex.map(lambda i: cached(f"company-{i}.json", COMPANY.format(i), args.fresh), ids))

    years, facilities = set(), []
    for cid, detail in zip(ids, details):
        co2, nox = {}, {}
        for year, rows in (detail or {}).items():
            for r in rows:
                if r.get("compartment") != "Lucht" or not (r.get("value") or 0) > 0:
                    continue
                if r["substanceName"] == "Koolstofdioxide":
                    co2[year] = co2.get(year, 0) + r["value"]
                elif r["substanceName"] == "Stikstofoxiden (als NO2)":
                    nox[year] = nox.get(year, 0) + r["value"]
        if not co2 and not nox:
            continue
        years.update(co2); years.update(nox)
        c = companies[cid]
        sid, _, _, height, buoy, _ = sector_for(c.get("sbi"))
        if max(nox.values(), default=0) > COMBUSTION_NOX_KG and height < COMBUSTION[0]:
            height, buoy, stack = COMBUSTION[0], max(buoy, COMBUSTION[1]), "combustion"
        else:
            stack = "sector"
        lon, lat = where[cid]
        facilities.append({
            "id": cid,
            "name": c["companyName"],
            "activity": c.get("sector"),
            "place": c.get("city") or c.get("municipality"),
            "sector": sid,
            "lon": round(lon, 6),
            "lat": round(lat, 6),
            "stack_m": height,
            "buoyancy": buoy,
            "stack_assumed": stack,
            # tonnes CO2 per year, by reporting year
            "co2_t": {y: round(v / 1000) for y, v in sorted(co2.items())},
            # tonnes NOx (expressed as NO2) per year, by reporting year
            "nox_t": {y: round(v / 1000, 1) for y, v in sorted(nox.items()) if v >= 50},
        })

    latest = max(years)
    facilities = [f for f in facilities if f["co2_t"] or f["nox_t"]]
    facilities.sort(key=lambda f: -max(f["co2_t"].values(), default=0))
    data = {
        "format": "co2-facilities",
        "version": 2,
        "title": "Rotterdam port and city: reported CO2 and NOx emissions to air per facility",
        "generated": dt.date.today().isoformat(),
        "bbox": BBOX,
        "years": sorted(years),
        "latest_year": latest,
        "units": {"co2_t": "tonnes CO2 per year", "nox_t": "tonnes NOx (as NO2) per year"},
        "sectors": [{"id": s[0], "label": s[1], "color": s[2], "stack_m": s[3], "buoyancy": s[4]} for s in SECTORS],
        "sources": [
            {"name": "Emissieregistratie (Dutch PRTR), facility emissions and locations", "url": "https://www.emissieregistratie.nl", "licence": 'free reuse, "Bron: Emissieregistratie"'},
        ],
        "notes": [
            "Yearly totals reported by facilities (or estimated by the register); not measured air concentrations.",
            "Stack heights and buoyancy are assumed per sector, not taken from permits.",
            "NOx is the register's \"Stikstofoxiden (als NO2)\": NO and NO2 together, expressed as NO2 mass. Most leaves the stack as NO and turns into NO2 in the air.",
            "A facility appears for a gas only in years it reported that gas.",
        ],
        "facilities": facilities,
    }
    OUT_DATA.parent.mkdir(parents=True, exist_ok=True)
    OUT_DATA.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    OUT_WEB.write_text("// generated by tools/fetch_co2.py; do not edit\nwindow.CO2DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    total = sum(f["co2_t"].get(latest, 0) for f in facilities) / 1e6
    ntot = sum(f["nox_t"].get(latest, 0) for f in facilities) / 1e3
    print(f"{len(facilities)} facilities; CO2 {sum(1 for f in facilities if latest in f['co2_t'])} in {latest}, {total:.2f} Mt; "
          f"NOx {sum(1 for f in facilities if latest in f['nox_t'])} in {latest}, {ntot:.2f} kt")
    print(f"wrote {OUT_DATA.relative_to(ROOT)} and {OUT_WEB.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
