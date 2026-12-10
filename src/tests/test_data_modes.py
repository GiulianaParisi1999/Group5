"""Data-source contracts: saved mode is network-free and live values are observations."""
from datetime import datetime, timezone

import httpx
from fastapi.testclient import TestClient

from src.api.app import app
from src.windsim import live_data


def test_saved_context_never_requests_providers(monkeypatch):
    def forbidden(*args, **kwargs):
        raise AssertionError("Saved mode attempted a provider request")
    monkeypatch.setattr(httpx.Client, "get", forbidden)
    response = TestClient(app).request("GET", "/api/data/context?mode=dataset&district=waalhaven")
    assert response.status_code == 200
    body = response.json()
    assert body["mode"] == "dataset"
    assert body["weather"]["source_mode"] == "dataset"
    assert body["air_stations"]["source_mode"] == "dataset"
    assert body["air_stations"]["measurement_kind"] == "illustrative"
    assert body["air_stations"]["stations"][0]["timestamp"] is None


def test_real_weather_requests_metres_per_second(monkeypatch):
    def get(self, url, *, params=None, **kwargs):
        assert params["wind_speed_unit"] == "ms"
        return httpx.Response(200, request=httpx.Request("GET", url), json={"hourly": {
            "time": [datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:00")],
            "wind_speed_10m": [7.2], "wind_direction_10m": [265],
            "temperature_2m": [12.4], "cloud_cover": [63],
        }})
    monkeypatch.delenv("KNMI_EDR_API_KEY", raising=False)
    monkeypatch.setattr(httpx.Client, "get", get)
    body = live_data.fetch_live_weather(live_data.DISTRICTS["waalhaven"])
    assert body["source_mode"] == "live"
    assert body["current"]["wind_speed_m_s"] == 7.2


def test_live_chemical_readings_have_no_invented_components(monkeypatch):
    now = datetime.now(timezone.utc).isoformat()
    def get(self, url, *, params=None, **kwargs):
        formula = params.get("formula")
        rows = [] if formula == "PM10" else [{"station_number": "NL01487", "value": 18.2 if formula == "NO2" else 7.6, "formula": formula, "timestamp_measured": now}]
        return httpx.Response(200, request=httpx.Request("GET", url), json={"data": rows})
    monkeypatch.setattr(httpx.Client, "get", get)
    body = live_data.fetch_luchtmeetnet_rotterdam()
    station = next(s for s in body["stations"] if s["station_id"] == "NL01487")
    assert station["no2_ug_m3"] == 18.2
    assert station["pm25_ug_m3"] == 7.6
    assert station["pm10_ug_m3"] is None
    assert station["timestamps"]["NO2"] == now
    assert body["measurement_kind"] == "observed"


def test_live_failure_does_not_pass_off_fixtures_as_measurements(monkeypatch):
    def unavailable(*args, **kwargs):
        raise httpx.ConnectError("provider unavailable")
    monkeypatch.setattr(httpx.Client, "get", unavailable)
    response = TestClient(app).request("GET", "/api/data/context?mode=live&district=pernis&refresh=true")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "unavailable"
    assert body["weather"] is None
    assert body["air_stations"] is None
    assert body["errors"]


def test_invalid_mode_is_rejected():
    assert TestClient(app).request("GET", "/api/data/context?mode=magic").status_code == 422


def test_saved_geometry_does_not_call_upstream(monkeypatch):
    from src.api import app as api
    api._cached_district_geometry.cache_clear()
    def forbidden(*args, **kwargs):
        raise AssertionError("Saved geometry attempted a provider request")
    monkeypatch.setattr(httpx.Client, "get", forbidden)
    response = TestClient(app).request("GET", "/api/windsim/waalhaven/manifest.json?mode=dataset")
    assert response.status_code == 200
    assert response.json()["data_source"]["mode"] == "dataset"
    assert response.json()["data_source"]["geometry_kind"] == "illustrative"


def test_context_reports_weather_only_as_partial(monkeypatch):
    from src.windsim import sources
    monkeypatch.setattr(live_data, "fetch_live_weather", lambda cfg: {"source_mode": "live", "current": {"wind_speed_m_s": 3.2}})
    monkeypatch.setattr(live_data, "fetch_luchtmeetnet_rotterdam", lambda: {"stations": []})
    body = sources.context(live_data.DISTRICTS["centrum"], "live", refresh=True)
    assert body["status"] == "partial"
    assert body["weather"]["current"]["wind_speed_m_s"] == 3.2
    assert body["air_stations"] is None


def test_context_reports_a_wholly_missing_station_as_partial(monkeypatch):
    from src.windsim import sources
    monkeypatch.setattr(live_data, "fetch_live_weather", lambda cfg: {"source_mode": "live", "current": {"wind_speed_m_s": 3.2}})
    monkeypatch.setattr(live_data, "fetch_luchtmeetnet_rotterdam", lambda: {
        "stations": [{"no2_ug_m3": 12, "pm25_ug_m3": 5, "pm10_ug_m3": 9}] * 3,
        "available_readings": 9, "expected_readings": 12,
    })
    body = sources.context(live_data.DISTRICTS["centrum"], "live", refresh=True)
    assert body["status"] == "partial"
    assert body["errors"]


def test_geometry_cache_isolates_modes(monkeypatch):
    from src.api import app as api
    from src.windsim import sources
    calls = []
    def buildings(cfg, mode):
        calls.append(mode)
        return {"type": "FeatureCollection", "features": []}
    monkeypatch.setattr(sources, "buildings", buildings)
    monkeypatch.setattr(sources, "receptors", lambda cfg, mode: [])
    api._cached_district_geometry.cache_clear()
    api._cached_district_geometry("pernis", "dataset")
    api._cached_district_geometry("pernis", "live")
    api._cached_district_geometry("pernis", "dataset")
    assert calls == ["dataset", "live"]
    api._cached_district_geometry.cache_clear()


def test_saved_checker_and_siting_routes_never_request_providers(monkeypatch):
    def forbidden(*args, **kwargs):
        raise AssertionError("Saved checks attempted a provider request")
    monkeypatch.setattr(httpx.Client, "get", forbidden)
    client = TestClient(app)
    for path in ["/api/compliance/alerts", "/api/exposure/advisory"]:
        response = client.request("GET", path + "?district=pernis&mode=dataset")
        assert response.status_code == 200
        assert response.json()["data_source"]["mode"] == "dataset"
    response = client.post("/api/siting/check", json={"mode": "dataset", "district": "pernis", "lon": 4.386, "lat": 51.8875})
    assert response.status_code == 200


def test_wind_geometry_can_load_when_siting_provider_is_unavailable(monkeypatch):
    from src.api import app as api
    from src.windsim import sources
    api._cached_district_geometry.cache_clear()
    monkeypatch.setattr(sources, "buildings", lambda cfg, mode: {"type": "FeatureCollection", "features": []})
    def unavailable(*args):
        raise ValueError("Receptor provider unavailable")
    monkeypatch.setattr(sources, "receptors", unavailable)
    response = TestClient(app).get("/api/windsim-data/live/waalhaven/manifest.json")
    assert response.status_code == 200
    api._cached_district_geometry.cache_clear()
