# Visualization: Rotterdam map

A SvelteKit + MapLibre GL web map of Rotterdam, set up like the flood-twin-lab viewer
(Svelte 5 runes, `#lib/*` imports, static build, MapLibre worker fix).

- Basemap: OpenFreeMap Positron (OpenStreetMap, no API key)
- Buildings in 3D: the basemap's footprints extruded by OSM height (stand-in for 3DBAG)
- Afrikaanderplein pilot area: RD New `93700,434900,94200,435400`
- Camera presets: Rotterdam, Centrum, Afrikaanderplein

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in build/
```

Add a layer: an entry in `src/lib/layers.svelte.js`, then draw and toggle it in
`src/lib/MapLibreMap.svelte`. Add a camera preset in `src/lib/places.js`.
