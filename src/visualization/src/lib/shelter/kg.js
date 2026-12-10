// The knowledge graph: the area, the event and the model's answer as linked data, queried with
// SPARQL in the browser (Oxigraph, WebAssembly; no server, no network).
//
// What is in it:
// - buildings (BAG pand URIs, so they link to the national register): year, use, units, the
//   buurt they are in, their leakiness class and air change rate while sheltering;
// - buurten (CBS codes) with residents, the municipality, and which alert reached them;
// - schools, day nurseries and hospitals, each tied to its building;
// - the event: the fire, its place and time, the NL-Alerts;
// - general knowledge: smoke guideline values, the shelter advice and when it applies, the
//   leakiness classes;
// - per building, the model's answer: peak smoke outside and inside, when the smoke arrives,
//   when to air out, and the advice.
//
// Vocabularies: BOT (buildings), schema.org (names, places, events, schools, hospitals), GeoSPARQL
// (points), and our own `sh:` terms for what has no standard term.

import { LEAKINESS, USES, leakiness, shelterAch } from './model.js';
import { SMOKE, people } from './scenario.js';

export const PREFIXES = `PREFIX sh: <https://w3id.org/group5/shelter#>
PREFIX bot: <https://w3id.org/bot#>
PREFIX schema: <https://schema.org/>
PREFIX geo: <http://www.opengis.net/ont/geosparql#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX bag: <http://bag.basisregistraties.overheid.nl/bag/id/pand/>
PREFIX cbs: <https://w3id.org/group5/cbs/buurt/>
`;

const RDF_TYPE = 'a';
const LABEL = 'rdfs:label';

/** @param {string} s */
const lit = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
const int = (/** @type {number} */ v) => String(Math.round(v));
const dec = (/** @type {number} */ v) => v.toFixed(1);
const bool = (/** @type {boolean} */ v) => String(v);
const time = (/** @type {number} */ ms) => `"${new Date(ms).toISOString().replace('.000', '')}"^^xsd:dateTime`;
const sh = (/** @type {string} */ t) => `sh:${t}`;
const so = (/** @type {string} */ t) => `schema:${t}`;
const WKT = 'geo:asWKT';

/** The advice for one building. @param {any} r @param {number} i */
export function advice(r, i) {
	if (r.sent.peakOut[i] < SMOKE) return 'none';
	if (r.tri.peakIn[i] >= 4 * SMOKE) return 'move'; // even shut, heavy smoke gets in
	return 'shelter';
}

/**
 * The whole graph as N-Triples.
 * @param {any} d dataset @param {ReturnType<import('./scenario.js').run>} r
 */
export function triples(d, r) {
	/** @type {string[]} */
	const out = [];
	const t = (/** @type {string} */ s, /** @type {string} */ p, /** @type {string} */ o) => out.push(`${s} ${p} ${o} .`);
	const toLL = (/** @type {number} */ x, /** @type {number} */ y) => {
		const cos = Math.cos((d.origin.lat * Math.PI) / 180);
		return [d.origin.lon + x / (111320 * cos), d.origin.lat + y / 111320];
	};
	const wkt = (/** @type {number} */ x, /** @type {number} */ y) => {
		const [lon, lat] = toLL(x, y);
		return `"POINT(${lon.toFixed(5)} ${lat.toFixed(5)})"^^geo:wktLiteral`;
	};

	// General knowledge.
	t(sh('PM25'), RDF_TYPE, sh('Pollutant'));
	t(sh('PM25'), LABEL, lit('fine particles (PM2.5), the main health hazard in fire smoke'));
	t(sh('PM25'), sh('who24hGuideline'), dec(15));
	t(sh('PM25'), sh('smokeLevel'), dec(SMOKE));
	for (const [k, c] of LEAKINESS.entries()) {
		const node = sh(`leak${k}`);
		t(node, RDF_TYPE, sh('LeakinessClass'));
		t(node, LABEL, lit(c.label));
		t(node, sh('airChangesPerHour'), dec(c.ach));
		if (Number.isFinite(c.until)) t(node, sh('builtUntil'), int(c.until));
	}
	const ADVICE = {
		shelter: 'Stay inside, close windows and doors, switch off mechanical ventilation.',
		move: 'Sheltering is not enough here: move people to a tighter building or out of the smoke.',
		airout: 'The smoke outside has passed: open windows and doors wide to air out.',
		none: 'No smoke expected.'
	};
	for (const [k, text] of Object.entries(ADVICE)) {
		t(sh(`advice-${k}`), RDF_TYPE, sh('Advice'));
		t(sh(`advice-${k}`), LABEL, lit(text));
	}
	t(sh('advice-shelter'), sh('appliesWhen'), lit('outdoor smoke above the smoke level, and the building keeps indoor smoke under 4× that level'));
	t(sh('advice-airout'), sh('appliesWhen'), lit('after the indoor peak, once outdoor smoke is below half the indoor level'));

	// The event.
	const fire = sh('lichtstraat-2023');
	t(fire, RDF_TYPE, sh('Fire'));
	t(fire, RDF_TYPE, so('Event'));
	t(fire, so('name'), lit(d.event.name));
	t(fire, so('startDate'), time(Date.parse(d.event.start)));
	t(fire, so('location'), lit(d.event.fire.name));
	t(fire, WKT, wkt(0, 0));
	for (const s of d.event.sources) t(fire, so('subjectOf'), `<${s.url}>`);
	d.event.alerts.forEach((/** @type {any} */ a, /** @type {number} */ k) => {
		const node = sh(`alert${k + 1}`);
		t(node, RDF_TYPE, sh('NLAlert'));
		t(node, sh('about'), fire);
		t(node, so('startDate'), time(Date.parse(a.t)));
		t(node, so('text'), lit(a.text));
		t(node, sh('areaDescription'), lit(a.area));
	});

	// Buurten.
	d.buurten.forEach((/** @type {any} */ b, /** @type {number} */ k) => {
		const node = `cbs:${b.code}`;
		t(node, RDF_TYPE, sh('Neighbourhood'));
		t(node, so('name'), lit(b.name));
		t(node, sh('municipality'), lit(b.gemeente));
		if (b.residents) t(node, sh('residents'), int(b.residents));
		if (b.over65 !== null) t(node, sh('percent65plus'), int(b.over65));
		const a = r.alertOfBuurt[k];
		if (a >= 0) {
			const which = d.event.alerts.findIndex((/** @type {any} */ x) => Math.round((Date.parse(x.t) - r.start) / 300000) === a);
			t(node, sh('alertedBy'), sh(`alert${which + 1}`));
			t(node, sh('alertedAt'), time(r.times[a]));
		}
	});

	// Buildings.
	const B = d.buildings;
	const holdsSite = new Set(d.sites.map((/** @type {any} */ s) => s.building));
	for (let i = 0; i < r.n; i++) {
		// Only buildings the smoke reached, or that hold a sensitive site: the rest have nothing to say.
		if (r.sent.peakOut[i] < SMOKE && !holdsSite.has(i)) continue;
		const node = `bag:${B.id[i]}`;
		t(node, RDF_TYPE, `<https://w3id.org/bot#Building>`);
		t(node, sh('yearBuilt'), int(B.year[i]));
		for (const u of USES.filter((_, k) => B.use[i] & (1 << k))) t(node, sh('use'), lit(u));
		if (B.units[i]) t(node, sh('units'), int(B.units[i]));
		const p = people(B, i);
		if (p) t(node, sh('residents'), int(p));
		if (B.buurt[i] >= 0) t(node, sh('inNeighbourhood'), `cbs:${d.buurten[B.buurt[i]].code}`);
		t(node, sh('leakiness'), sh(`leak${LEAKINESS.indexOf(leakiness(B.year[i]))}`));
		t(node, sh('airChangesWhenShut'), dec(shelterAch(B.year[i], B.use[i])));
		// The model's answer, only where there is smoke.
		if (r.sent.peakOut[i] < SMOKE) continue;
		t(node, sh('peakOutdoor'), dec(r.sent.peakOut[i]));
		t(node, sh('peakIndoorAsSent'), dec(r.sent.peakIn[i]));
		t(node, sh('peakIndoorTriage'), dec(r.tri.peakIn[i]));
		t(node, sh('smokeArrives'), time(r.times[r.sent.arrives[i]]));
		t(node, sh('alertedAsSent'), bool(r.alerted[i] >= 0));
		if (r.alerted[i] >= 0) t(node, sh('alertedAt'), time(r.times[r.alerted[i]]));
		if (r.airOut[i] >= 0) t(node, sh('airOutAt'), time(r.times[r.airOut[i]]));
		t(node, sh('advice'), sh(`advice-${advice(r, i)}`));
	}

	// Sites.
	const KIND = { school: 'School', daycare: 'ChildCare', hospital: 'Hospital' };
	const GROUP = { school: 'children', daycare: 'young children', hospital: 'patients' };
	d.sites.forEach((/** @type {any} */ s, /** @type {number} */ k) => {
		const node = sh(`site${k}`);
		t(node, RDF_TYPE, so(KIND[/** @type {keyof typeof KIND} */ (s.kind)]));
		t(node, RDF_TYPE, sh('SensitiveSite'));
		t(node, so('name'), lit(s.name));
		t(node, sh('vulnerableGroup'), lit(GROUP[/** @type {keyof typeof GROUP} */ (s.kind)]));
		if (s.building >= 0) t(node, sh('inBuilding'), `bag:${B.id[s.building]}`);
		t(node, WKT, wkt(s.x, s.y));
	});
	return PREFIXES.replace(/^PREFIX (\S+) (<[^>]+>)$/gm, '@prefix $1 $2 .') + out.join('\n');
}

/** Ready-made questions, each with its SPARQL. */
export const QUESTIONS = [
	{
		q: 'Which schools, day nurseries and hospitals got smoke inside, and were they alerted?',
		sparql: `${PREFIXES}SELECT ?name ?kind ?peakIndoor ?alerted ?airOutAt ?building WHERE {
  ?site a sh:SensitiveSite ; schema:name ?name ; sh:vulnerableGroup ?kind ; sh:inBuilding ?building .
  ?building sh:peakIndoorAsSent ?peakIndoor ; sh:alertedAsSent ?alerted .
  OPTIONAL { ?building sh:airOutAt ?airOutAt }
  FILTER(?peakIndoor >= 25)
} ORDER BY DESC(?peakIndoor) LIMIT 50`
	},
	{
		q: 'Which neighbourhoods had people in smoke without any alert?',
		sparql: `${PREFIXES}SELECT ?buurt (SUM(?p) AS ?people) (COUNT(?b) AS ?homes) (MAX(?peak) AS ?worstOutdoor) WHERE {
  ?b sh:inNeighbourhood ?n ; sh:residents ?p ; sh:alertedAsSent false ; sh:peakOutdoor ?peak .
  ?n schema:name ?buurt .
} GROUP BY ?buurt ORDER BY DESC(?people) LIMIT 30`
	},
	{
		q: 'Where is sheltering not enough (move people out)?',
		sparql: `${PREFIXES}SELECT ?buurt (COUNT(?b) AS ?buildings) (SUM(?p) AS ?people) (AVG(?ach) AS ?avgAirChanges) WHERE {
  ?b sh:advice sh:advice-move ; sh:inNeighbourhood ?n ; sh:airChangesWhenShut ?ach .
  OPTIONAL { ?b sh:residents ?p }
  ?n schema:name ?buurt .
} GROUP BY ?buurt ORDER BY DESC(?people) LIMIT 30`
	},
	{
		q: 'When should each neighbourhood air out?',
		sparql: `${PREFIXES}SELECT ?buurt (MIN(?t) AS ?first) (MAX(?t) AS ?last) (COUNT(?b) AS ?buildings) WHERE {
  ?b sh:airOutAt ?t ; sh:inNeighbourhood ?n .
  ?n schema:name ?buurt .
} GROUP BY ?buurt ORDER BY ?first LIMIT 40`
	},
	{
		q: 'Which pre-1946 homes got the most smoke inside?',
		sparql: `${PREFIXES}SELECT ?b ?year ?buurt ?peakIndoor ?alerted WHERE {
  ?b sh:leakiness sh:leak0 ; sh:use "home" ; sh:yearBuilt ?year ; sh:peakIndoorAsSent ?peakIndoor ; sh:alertedAsSent ?alerted ;
     sh:inNeighbourhood ?n .
  ?n schema:name ?buurt .
} ORDER BY DESC(?peakIndoor) LIMIT 25`
	},
	{
		q: 'What does the graph know about the fire and its alerts?',
		sparql: `${PREFIXES}SELECT ?what ?property ?value WHERE {
  { BIND(sh:lichtstraat-2023 AS ?what) ?what ?property ?value }
  UNION { ?what a sh:NLAlert ; ?property ?value }
}`
	}
];
