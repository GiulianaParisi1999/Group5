import { build } from 'esbuild';

// The upstream loader's line imports omit the suffix required by Three.js's export map.
const lineImports = ['LineMaterial', 'LineSegments2', 'LineSegmentsGeometry'].map(
  (name) => `three/examples/jsm/lines/${name}`,
);

await build({
  entryPoints: ['viewer.js'],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  legalComments: 'inline',
  outfile: 'node_modules/.cache/rotterdam-viewer.js',
  alias: Object.fromEntries(lineImports.map((path) => [path, `${path}.js`])),
});
