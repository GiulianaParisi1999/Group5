# Area-based wind and cloud layers

Updated 9 December 2026 to match the Rotterdam FastAPI + 3DBAG map architecture. See [[Rotterdam Wind and Pollution Triage Specification]] and [[Rotterdam Wind and Pollution Triage Implementation Plan]].

The teammate's 3DBAG Rotterdam map displays **Wind** and **Cloud cover** layers fed by the backend's weather ingestion module (`src/ingestion/weather.py`). Live station readings and +24 h forecast wind vectors also serve as direct inputs into the **3D voxel wind and plume engine**.

## How weather layers interact with the engine

```mermaid
flowchart TD
    view["Map view settles or user scrubs +24h time slider"] --> query["Frontend calls FastAPI with bbox and timestamp"]
    query --> forecast["Backend fetches or reads cached Open-Meteo HARMONIE (2 km)"]
    query --> station["Backend reads latest KNMI EDR (06344 Airport, 06343 Geulhaven)"]
    forecast --> wind3d["3D Voxel Wind & Plume Engine computes (u, v, w) and plumes"]
    station --> wind3d
    wind3d --> response["FastAPI returns wind arrows/particles, plumes, and timestamps"]
    forecast -. on failure .-> fallback["Serve last valid cached snapshot marked Stale (>60 min) or Unavailable"]
```

## Weather sources and rendering rules

| Layer | Source | Behaviour in Rotterdam twin |
| --- | --- | --- |
| Live station wind and temperature | KNMI EDR (`10-minute-in-situ-meteorological-observations`) for `0-20000-0-06344` (Rotterdam Airport) and `0-20000-0-06343` (Geulhaven) | Displayed at exact station coordinates with `ta`, `ff`, `dd`, and observation time in `Europe/Amsterdam`. Readings older than 60 minutes are labelled **Stale snapshot**. |
| Forecast wind (+24 h) | Open-Meteo `knmi_harmonie_arome_netherlands` (2 km grid), hourly 10 m wind speed and direction | Feeds forward-looking wind direction and speed into the 3D wind and plume engine. Rendered as moving directional arrows (or `mapbox/webgl-wind` streamlines when mapped on a grid) pointing in the direction the wind blows **toward**; labelled with speed (`m/s`), `from` degrees, and valid time. |
| Cloud cover | Same HARMONIE model, hourly `cloud_cover` (%) | Shown as percentage and valid time for thermal/solar context. Does not alter pollutant dispersion directly. |

## Build and check rules

1. Cache KNMI EDR and HARMONIE responses in the FastAPI backend by area/station and timestamp to avoid repeated upstream calls on rapid camera pans.
2. Verify north wind (`0°`) blows particles/arrows south (`180°`) and calm wind stops motion.
3. Never hardcode `KNMI_EDR_API_KEY` in frontend payloads or checked-in files; read it strictly from the backend environment.
4. Keep 2 km HARMONIE forecast scale and point station scale clearly separated from simulated 3D building-level wind vectors.
