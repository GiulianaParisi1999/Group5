# Area-based wind and cloud layers

Status: Planned for the two-city release. See [[Citywide Air and Tree Triage Specification#What the planner sees|layer controls in the specification]].

Turn on **Wind** or **Cloud cover** independently in **Layers**. When the view settles, the viewer asks for weather at that location. Wind arrows indicate the direction the wind is blowing; cloud cover shows a forecast percentage. A satellite loop would be a separate layer for watching clouds actually move.

## What the viewer does

```mermaid
flowchart TD
    view["Enable a weather layer or move the map"] --> location["Read the settled camera location"]
    location --> weather["Load or fetch a forecast for that location"]
    weather --> show["Show the enabled forecast layers"]
    show --> clock["Display the source, model scale and forecast time"]
    weather -. on failure .-> fallback["Use a dated forecast for the same area or show unavailable"]
    area["Draw or import a polygon"] --> analysis["Analyse the selected polygon when requested"]
```

Start with one representative model value at the map centre. The Dutch HARMONIE model uses a 2 km grid, so the 500 × 500 m pilot is smaller than a model cell. Repeated arrows illustrate regional wind. Street-level airflow around buildings would require a separate model or local measurements.

The citywide version uses the integrated 3DBAG Viewer in Rotterdam and Amsterdam. [MapLibre's `getCenter()` and `moveend`](https://maplibre.org/maplibre-gl-js/docs/API/classes/Map/) are starting points for following the view. If an import moves the camera, the enabled forecasts update for the new view; later pans continue to update them. Area evidence and triage use the selected polygon and do not rerun on a pan. The saved Afrikaanderplein demo remains offline with dated evidence.

## Data and rendering

| Layer | Source | First version |
|---|---|---|
| Wind | [Open-Meteo's KNMI HARMONIE Netherlands model](https://open-meteo.com/en/docs/knmi-api), hourly 10 m wind speed and direction. | Short, moving arrows in the integrated viewer. Show m/s and the direction the wind comes **from**; the arrows travel **toward** the opposite direction. Use fixed arrows when paused or when reduced motion is enabled. |
| Cloud cover | Same model, hourly `cloud_cover`. | Show the percentage and valid time, optionally with a simple sky tint. A time slider can show how the forecast percentage changes. The model percentage does not give the positions or paths of individual clouds. |
| Cloud motion | Evaluate [EUMETView](https://user.eumetsat.int/data-access/eumetview) for timestamped satellite images, coverage and reuse terms. | Follow-up: animate consecutive georeferenced images once a suitable layer is confirmed. Do not move cloud shapes using the 10 m wind. |
| Station weather | KNMI EDR readings from relevant stations near the chosen area. | Keep these in the station locator and label them as measured. The wind overlay and cloud cover use model forecasts. Neither changes the first ranking rules. |

The public forecast request returned hourly wind speed, direction and cloud cover at the exact Afrikaanderplein centre and at another location. Use `/v1/forecast` with `models=knmi_harmonie_arome_netherlands`; record both the requested location and the model location returned by the API. Follow [Open-Meteo's terms](https://open-meteo.com/en/terms) for the non-commercial prototype and show source attribution. For a later map covering several weather cells, test actual wind vectors across the model grid before adopting a particle layer such as [`maplibre-gl-wind`](https://github.com/geoql/maplibre-gl-wind).

## Build and check

1. **Find the location.** Read the map centre when a weather layer is enabled and after the camera settles. Request forecasts only while at least one layer is on. Keep the 2 km model scale visible when the map is zoomed in.
2. **Get the forecast.** Use the local weather service to cache responses by area, forecast time and model. Cancel or ignore requests for an old view when the user pans again. Reuse an older result only for the same area and label it as such.
3. **Draw wind first.** Test that wind from the north points south and calm wind does not animate. Verify the layer can be paused or hidden and leaves the selected site and tree budget in place. Add the percentage-based cloud layer after that.
4. **Test two views and offline mode.** Import a polygon, enable both layers and pan to a different forecast location. Check the forecast changes while the analysed area, shortlist and budget stay fixed. Toggle each layer independently and verify panning with both off makes no forecast request. Repeated movement within the same forecast area should not keep fetching. If there is no forecast for the view, show it as unavailable. The offline demo can keep its historical station example without requesting a forecast.
