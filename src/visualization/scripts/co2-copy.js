// Copies the Rotterdam CO2 / NO2 viewer (src/co2-viewer, a standalone CesiumJS page) into
// static/co2-assets/, so a build serves it at /co2-assets/index.html for the /co2 route. Runs before `npm run build`.
// In dev the files are served straight from src/co2-viewer instead (vite.config.js), so edits show
// without copying.

import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const CO2_SRC = join(HERE, '../../co2-viewer');
/** The files the page needs; tools/ and the README stay out of the site. */
export const CO2_FILES = ['index.html', 'app.js', 'co2.js', 'NOTICE.md'];

const OUT = join(HERE, '../static/co2-assets');
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	await rm(OUT, { recursive: true, force: true });
	await mkdir(OUT, { recursive: true });
	for (const f of CO2_FILES) await cp(join(CO2_SRC, f), join(OUT, f));
	console.log(`co2: copied ${CO2_FILES.length} files to static/co2-assets/`);
}
