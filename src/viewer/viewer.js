import { createScene } from './scene.js';

const byId = (id) => document.getElementById(id);
const pilot = JSON.parse(byId('pilot-data').textContent);
const cityData = byId('city-data').textContent.trim();
const objectList = byId('object-list');
const objectQuery = byId('object-query');
const inspector = byId('inspector');
const siteList = byId('site-list');
const panelButtons = [...document.querySelectorAll('.rail button')];
const budgetButtons = [...document.querySelectorAll('[data-budget]')];
const lodButtons = [...document.querySelectorAll('[data-lod]')];
const overlayInputs = [...document.querySelectorAll('input[name="overlay"]')];
const sites = new Map(pilot.sites.map((site) => [site.rank, site]));
const siteButtons = new Map();
const rows = new Map();
const help = byId('help-dialog');
const viewport = byId('viewport');
const surfaceToggle = byId('pick-surface');
const buildingIcon = byId('building-icon').content;

let view;
let buildings = [];
let activePanel = 'objects-panel';
let overlay = 'none';
let budget = 0;
let lod = '2.2';
let selection;
let selectedButton;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function switchPanel(active) {
  activePanel = active;
  byId('viewer-sidebar').hidden = !active;
  for (const button of panelButtons) {
    const panel = button.getAttribute('aria-controls');
    button.setAttribute('aria-pressed', panel === active);
    byId(panel).hidden = panel !== active;
  }
  updateContext();
}

function rootId(id) {
  return view.objects[id].parents?.[0] ?? id;
}

function selectBuilding(id) {
  const base = rootId(id);
  const parts = view.objects[base].children ?? [];
  const candidates = id === base ? [...parts, base] : [id, ...parts, base];
  const target = candidates.find((candidate) => view.objects[candidate].geometry.some(
    (geometry) => lod === 'all' || geometry.lod === lod,
  )) ?? base;
  inspect({ kind: 'building', id: target }, buildingButton(target));
}

function buildingButton(id) {
  const button = rows.get(id);
  return button?.closest('.object-parts')?.hidden ? rows.get(rootId(id)) : button;
}

function describeBuilding(pick) {
  const object = view.objects[pick.id];
  const base = rootId(pick.id);
  const attributes = view.objects[base].attributes ?? {};
  const type = object.type === 'BuildingPart' ? 'Building part' : 'Building';
  const surfaces = { RoofSurface: 'Roof surface', WallSurface: 'Wall surface', GroundSurface: 'Ground surface' };
  const label = pick.boundary === undefined ? type : `${type} · ${surfaces[pick.surface] ?? 'Selected surface'}`;
  const facts = element('dl', undefined, 'detail-values');
  const lods = [...new Set([base, ...(view.objects[base].children ?? [])].flatMap((id) =>
    view.objects[id].geometry.map((geometry) => `LoD${geometry.lod}`),
  ))];
  function fact(name, value) {
    if (value !== undefined && value !== null && value !== '') {
      facts.append(element('dt', name), element('dd', String(value)));
    }
  }
  if (pick.id !== base) fact('BAG parent', base);
  fact('Built', attributes.oorspronkelijkbouwjaar);
  fact('Roof type', attributes.b3_dak_type);
  if (Number.isFinite(attributes.b3_h_dak_max)) fact('Top of roof', `${attributes.b3_h_dak_max.toFixed(1)} m NAP`);
  if (Number.isFinite(attributes.b3_h_maaiveld)) fact('Modelled ground', `${attributes.b3_h_maaiveld.toFixed(1)} m NAP`);
  fact('BAG status', attributes.status);
  fact('Available', lods.join(' · '));
  if (pick.lod !== undefined) fact('Picked LoD', pick.lod);
  return [element('p', label, 'section-label'), element('h3', pick.id, 'object-id'), facts];
}

function describeTree(rank) {
  const site = sites.get(rank);
  const area = `${site.area.toFixed(1)} m² of additional illustrated crown area`;
  return [element('p', `Proposed planting · Rank ${String(rank).padStart(2, '0')}`, 'section-label'),
    element('h3', site.id, 'object-id'), element('p', area, 'subtext'),
    element('p', site.reason, 'subtext'), element('p', site.checks, 'subtext')];
}

function describeCell({ layer, value }) {
  if (layer === 'no2_cells') {
    return [element('p', 'Annual NO₂ · 2025', 'section-label'),
      element('h3', `${value.toFixed(2)} µg/m³ NO₂`),
      element('p', 'RIVM GCN modelled background, native 1 km cell clipped to the pilot.', 'subtext')];
  }
  return [element('p', 'Low green cover · 50 m cell', 'section-label'),
    element('h3', `Screening score: ${value.toFixed(2)} / 1`),
    element('p', 'Higher scores mean less mapped green ground. This is a land-cover measure.', 'subtext')];
}

function markSelectedButton(button) {
  selectedButton?.setAttribute('aria-pressed', false);
  selectedButton = button;
  selectedButton?.setAttribute('aria-pressed', true);
}

function inspect(pick, button) {
  selection = pick;
  markSelectedButton(button);
  view?.setSelection(pick);
  inspector.hidden = !pick;
  const content = byId('inspector-content');
  if (!pick) content.replaceChildren();
  else if (pick.kind === 'building') content.replaceChildren(...describeBuilding(pick));
  else if (pick.kind === 'tree') content.replaceChildren(...describeTree(pick.rank));
  else content.replaceChildren(...describeCell(pick));
}

function handlePick(hit) {
  if (hit?.kind === 'building') {
    if (!surfaceToggle.checked) delete hit.boundary;
    inspect(hit, buildingButton(hit.id));
  } else {
    inspect(hit, hit?.kind === 'tree' ? siteButtons.get(hit.rank) : undefined);
  }
}

function showMap() {
  const { top } = viewport.getBoundingClientRect();
  if (top < -60) viewport.scrollIntoView({ block: 'start', behavior: 'instant' });
}

function showObjects() {
  const terms = objectQuery.value.toLowerCase().trim().split(/\s+/);
  let count = 0;
  for (const { entry, index } of buildings) {
    const match = terms.every((term) => index.includes(term));
    entry.hidden = !match;
    if (match) count += 1;
  }
  byId('objects-status').textContent = count === buildings.length
    ? 'Select a building or expand it to see its parts.'
    : `${count.toLocaleString('en-GB')} of ${buildings.length.toLocaleString('en-GB')} buildings match.`;
}

function makeObjectButton(id, object) {
  const button = element('button', undefined, 'object-row');
  button.type = 'button';
  button.setAttribute('aria-pressed', false);
  const badges = element('span', undefined, 'lod-badges');
  for (const level of new Set(object.geometry.map((geometry) => geometry.lod))) {
    badges.append(element('span', `LoD${level}`, 'lod-badge'));
  }
  button.append(buildingIcon.cloneNode(true), element('span', id, 'object-id'), badges);
  button.addEventListener('click', () => {
    const base = rootId(id);
    if (base !== id && lod !== 'all' && !object.geometry.some((geometry) => geometry.lod === lod)) {
      const available = object.geometry.at(-1)?.lod;
      if (available) setLod(available);
    }
    selectBuilding(id);
    view.focusBuilding(base);
    showMap();
  });
  rows.set(id, button);
  return button;
}

function mountObjects(objects) {
  const fragment = document.createDocumentFragment();
  for (const [id, object] of Object.entries(objects)) {
    if (object.type !== 'Building') continue;
    const entry = element('li');
    const row = element('div', undefined, 'object-item');
    row.append(makeObjectButton(id, object));
    entry.append(row);
    const childIds = object.children ?? [];
    if (childIds.length) {
      const parts = element('ul', undefined, 'object-parts');
      parts.hidden = true;
      parts.id = `parts-${id}`;
      for (const child of childIds) {
        const item = element('li');
        item.append(makeObjectButton(child, objects[child]));
        parts.append(item);
      }
      const toggle = element('button', '›', 'parts-toggle');
      toggle.type = 'button';
      toggle.setAttribute('aria-controls', parts.id);
      toggle.setAttribute('aria-expanded', false);
      toggle.setAttribute('aria-label', `Expand parts of ${id}`);
      toggle.addEventListener('click', () => {
        const expanded = parts.hidden;
        parts.hidden = !expanded;
        toggle.setAttribute('aria-expanded', expanded);
        toggle.setAttribute('aria-label', `${expanded ? 'Collapse' : 'Expand'} parts of ${id}`);
        if (selection?.kind === 'building') markSelectedButton(buildingButton(selection.id));
      });
      row.prepend(toggle);
      entry.append(parts);
    }
    const index = [id, object.type, ...Object.values(object.attributes ?? {}), ...childIds.flatMap((child) =>
      [child, objects[child].type, 'building part', ...Object.values(objects[child].attributes ?? {})],
    )].join(' ').toLowerCase();
    buildings.push({ entry, index });
    fragment.append(entry);
  }
  objectList.append(fragment);
  const count = byId('objects-count');
  count.textContent = `${Object.keys(objects).length.toLocaleString('en-GB')} total`;
  count.title = `${buildings.length.toLocaleString('en-GB')} buildings and their parts`;
  objectQuery.disabled = false;
  showObjects();
}

function setBudget(value) {
  budget = value;
  let count = 0;
  let area = 0;
  for (const [rank, site] of sites) {
    const visible = rank <= budget;
    siteButtons.get(rank).parentElement.hidden = !visible;
    if (visible) {
      count += 1;
      area += site.area;
    }
  }
  for (const button of budgetButtons) button.setAttribute('aria-pressed', Number(button.dataset.budget) === budget);
  if (selection?.kind === 'tree' && selection.rank > budget) inspect(null);
  byId('site-count').textContent = count;
  byId('crown-area').textContent = `${Math.round(area).toLocaleString('en-GB')} m²`;
  byId('budget-status').textContent = !budget ? 'Baseline: no proposed trees shown.'
    : count < budget ? `${count} eligible sites for a budget of ${budget}.`
      : 'Select a site to inspect the reason and field checks.';
  view?.setBudget(budget);
}

function mountSites() {
  for (const [rank, site] of sites) {
    const row = element('li');
    const button = element('button');
    button.type = 'button';
    button.disabled = true;
    button.setAttribute('aria-pressed', false);
    button.append(element('b', String(rank).padStart(2, '0')), element('span', site.id, 'site-code'),
      element('span', `${site.area.toFixed(1)} m²`, 'site-area'));
    button.addEventListener('click', () => {
      inspect({ kind: 'tree', rank }, button);
      view.focusTree(site);
      showMap();
    });
    siteButtons.set(rank, button);
    row.append(button);
    siteList.append(row);
  }
  setBudget(0);
}

function mountEvidence() {
  const { weather, pollution, pollution_value: pollutionValue, simulation } = pilot.evidence;
  for (const [name, title, detail] of [
    ['Air temperature · station hour', weather?.value ?? 'Station weather unavailable', weather?.detail],
    ['Air quality · annual model', pollutionValue, pilot.ground.no2_cells.length ? pollution?.detail : 'No usable NO₂ cells in this extract.'],
    ['Ambient carbon', 'Ambient CO₂ not measured', 'Tree carbon uptake depends on growth and survival.'],
    ['Building energy · reference case', simulation?.value ?? 'No energy comparison available', simulation?.detail],
  ]) {
    const card = element('article', undefined, 'evidence-card');
    card.append(element('p', name, 'section-label'), element('strong', title));
    if (detail) card.append(element('p', detail, 'subtext'));
    byId('evidence-cards').append(card);
  }
  for (const input of overlayInputs) {
    if (input.value !== 'none' && !pilot.ground[input.value].length) input.closest('label').hidden = true;
  }
}

function updateContext() {
  if (!view) return;
  const showGround = activePanel === 'trees-panel' || activePanel === 'evidence-panel';
  const layer = activePanel === 'evidence-panel' ? overlay : 'none';
  view.setContext(showGround, layer);
  if (selection?.kind === 'tree' && !showGround) inspect(null);
  if (selection?.kind === 'cell' && selection.layer !== layer) inspect(null);
  const legend = byId('active-layer-key');
  legend.hidden = layer === 'none';
  if (!legend.hidden) {
    const label = layer === 'no2_cells' ? 'Annual NO₂ · µg/m³' : 'Less mapped green cover';
    legend.replaceChildren(element('span', undefined, `ramp ${layer}`), element('span', label));
  }
}

function setLod(value) {
  lod = value;
  for (const button of lodButtons) button.setAttribute('aria-pressed', button.dataset.lod === lod);
  view.setLod(lod);
  if (selection?.kind === 'building') selectBuilding(selection.id);
}

function showFallback(note) {
  view = null;
  inspect(null);
  viewport.setAttribute('aria-busy', false);
  byId('view-status').hidden = true;
  byId('camera-controls').hidden = true;
  byId('model-controls').disabled = true;
  byId('active-layer-key').hidden = true;
  byId('fallback-note').textContent = note;
  byId('fallback').hidden = false;
  objectQuery.disabled = true;
  objectList.replaceChildren();
  byId('objects-count').textContent = '';
  byId('objects-status').textContent = 'Open the 2D briefing for the pilot map and tree scenarios.';
  for (const input of overlayInputs) input.disabled = true;
  for (const button of siteButtons.values()) button.disabled = true;
}

mountSites();
mountEvidence();
for (const input of overlayInputs) input.disabled = true;
for (const button of panelButtons) {
  button.addEventListener('click', () => switchPanel(button.getAttribute('aria-controls')));
}
byId('close-objects').addEventListener('click', () => {
  switchPanel(null);
  panelButtons[0].focus();
});
for (const button of budgetButtons) button.addEventListener('click', () => setBudget(Number(button.dataset.budget)));
for (const button of lodButtons) button.addEventListener('click', () => setLod(button.dataset.lod));
for (const input of overlayInputs) input.addEventListener('change', () => {
  overlay = input.value;
  updateContext();
});
objectQuery.addEventListener('input', showObjects);
byId('semantic-colors').addEventListener('change', (event) => view.setSemantics(event.target.checked));
surfaceToggle.addEventListener('change', () => {
  if (selection?.kind === 'building' && !surfaceToggle.checked) {
    inspect({ ...selection, boundary: undefined }, selectedButton);
  }
});
byId('clear-selection').addEventListener('click', () => {
  const button = selectedButton;
  inspect(null);
  if (button?.getClientRects().length) button.focus({ preventScroll: true });
  else byId('canvas-host').querySelector('canvas')?.focus({ preventScroll: true });
});
byId('open-help').addEventListener('click', () => help.showModal());
byId('reset-view').addEventListener('click', () => view.reset());
byId('north-view').addEventListener('click', () => view.reset(true));
byId('zoom-in').addEventListener('click', () => view.zoomBy(1.3));
byId('zoom-out').addEventListener('click', () => view.zoomBy(1 / 1.3));
byId('download-model').href = `data:application/gzip;base64,${cityData}`;

try {
  view = await createScene(byId('canvas-host'), cityData, pilot, {
    onPick: handlePick,
    onContextLost: () => showFallback('The browser lost the 3D display. Reload this page or continue in 2D.'),
  });
  if (!view) {
    showFallback('This browser cannot start WebGL 2. The offline 2D map still has the tree scenarios and evidence.');
  } else {
    mountObjects(view.objects);
    for (const button of lodButtons) button.disabled = button.dataset.lod !== 'all' && !view.lods.includes(button.dataset.lod);
    view.setBudget(budget);
    updateContext();
    inspect(null);
    byId('camera-controls').hidden = false;
    byId('model-controls').disabled = false;
    for (const input of overlayInputs) input.disabled = false;
    for (const button of siteButtons.values()) button.disabled = false;
    viewport.addEventListener('keydown', (event) => { if (event.key === 'Escape') inspect(null); });
    viewport.setAttribute('aria-busy', false);
    byId('view-status').hidden = true;
  }
} catch (error) {
  view?.dispose();
  console.error('Could not load the 3D viewer:', error);
  showFallback('The offline building model could not be opened in this browser. Continue with the 2D briefing.');
}
