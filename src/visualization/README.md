# Visualization: Rotterdam map

A SvelteKit + MapLibre GL web map of Rotterdam, set up like the flood-twin-lab viewer
(Svelte 5 runes, `#lib/*` imports, static build, MapLibre worker fix). 3D city models are
drawn by deck.gl inside the map.

| Layer | Source | Default |
|---|---|---|
| 3D Rotterdam buildings (LoD2) | Gemeente Rotterdam, [Rotterdam in 3D](https://www.rotterdam.nl/werken-leren/3d/), public domain | on |
| 3D Rotterdam trees | same; each tree carries species, crown and trunk diameter (Oct 2023) | on |
| 3DBAG buildings (LoD2.2) | [3DBAG](https://3dbag.nl) v20250903, TU Delft, CC BY 4.0 | off |
| OpenStreetMap buildings | basemap footprints extruded by OSM height | off |
| Afrikaanderplein pilot area | RD New `93700,434900,94200,435400` | on |

Basemap: OpenFreeMap Positron (OpenStreetMap, no API key). Camera presets: Rotterdam,
Centrum, Afrikaanderplein.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in build/
```

## 3D Tiles workarounds (deck.gl 9.4, loaders.gl 4.5)

- `src/lib/rotterdam-tile3d-layer.js`: draws 3D Rotterdam's composite tiles (`.cmpt`), places
  its instanced trees, fetches the shared tree models from next to the tiles, and moves models
  by a tileset's `zOffset`. 3DBAG's heights are above the ellipsoid, so it moves down ≈ 43 m
  (approximate); 3D Rotterdam's ground is already at 0.
- `src/lib/glb-meshopt.js`: decompresses 3DBAG's meshopt GLBs before loading; loaders.gl
  returns broken triangle indices for them.
- 3D Rotterdam's LoD2 buildings load with `maximumScreenSpaceError: 2` (default 8): the
  simplified levels 14 and 15 look shattered, so full-detail tiles load from district zoom on.
  At city-wide zoom the coarse levels still show.
- 3D Rotterdam's *textured* LoD2 set isn't used: its tiles contain a Cesium-only vector part
  (`vctr`) that loaders.gl can't parse.
- deck.gl draws inside MapLibre's canvas (`interleaved: true`), so the 3D models move with the
  basemap in the same frame and share its depth. deck.gl 9.4 reads `map.transform.height`, which
  MapLibre 6 dropped; `shimTransform` in `MapLibreMap.svelte` puts it back.

## Adding things

A layer: an entry in `src/lib/layers.svelte.js`, then draw and toggle it in
`src/lib/MapLibreMap.svelte`. A 3D Tiles source: `src/lib/tiles3d.js`. A camera preset:
`src/lib/places.js`.
