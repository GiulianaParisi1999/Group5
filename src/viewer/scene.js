import {
  AmbientLight, Box3, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, OrthographicCamera, Raycaster, Scene, ShapeUtils, SphereGeometry,
  Vector2, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CityJSONParser } from 'cityjson-threejs-loader/src/parsers/CityJSONParser.js';

const SKY = 0xd6ecf9;
const GROUND_Z = -0.55;
const HEAT = [0xdcebc5, 0xeee2ac, 0xefcf83, 0xe8a65f, 0xd78657];
const NO2 = [0xb6e4ee, 0x8bc8df, 0x6ea6cb, 0x4a87b4, 0x2e6b96];

async function readModel(encoded, bounds) {
  const bytes = Uint8Array.from(atob(encoded.trim()), (character) => character.charCodeAt(0));
  const inflated = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const model = await new Response(inflated).json();
  const { transform, metadata } = model;
  if (model.type !== 'CityJSON' || !metadata.referenceSystem.endsWith('/7415') || !model.vertices.length) {
    throw new Error('The building extract must use CityJSON and EPSG:7415.');
  }
  const [west, south, east, north] = bounds;
  const origin = [(west + east) / 2, (south + north) / 2, 0];
  const offset = transform.translate.map((axis, index) => axis - origin[index]);
  model.vertices = model.vertices.map((vertex) => vertex.map(
    (axis, index) => axis * transform.scale[index] + offset[index],
  ));
  delete model.transform;
  return model;
}

function outlines(records, height, color) {
  const positions = [];
  for (const { polygons } of records) {
    for (const ring of polygons.flat()) {
      ring.forEach(([x, y], index) => {
        const [nextX, nextY] = ring[(index + 1) % ring.length];
        positions.push(x, y, height, nextX, nextY, height);
      });
    }
  }
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
  return new LineSegments(geometry, new LineBasicMaterial({ color }));
}

function addGround(scene, ground) {
  function addLayer(records, palette, height, opacity = 1, keepCells = false) {
    const batches = new Map();
    for (const record of records) {
      const key = keepCells ? record : record.shade;
      if (!batches.has(key)) batches.set(key, { vertices: [], record });
      const positions = batches.get(key).vertices;
      for (const [outside, ...holes] of record.polygons) {
        const rings = [outside, ...holes].map((ring) => ring.map(([x, y]) => new Vector2(x, y)));
        const faces = ShapeUtils.triangulateShape(rings[0], rings.slice(1));
        const vertices = rings.flat();
        for (const face of faces) {
          for (const index of face) positions.push(vertices[index].x, vertices[index].y, height);
        }
      }
    }
    const group = new Group();
    for (const { vertices, record } of batches.values()) {
      if (!vertices.length) continue;
      const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(vertices, 3));
      const mesh = new Mesh(geometry, new MeshBasicMaterial({
        color: palette[record.shade ?? 0], side: DoubleSide, opacity, transparent: opacity < 1,
      }));
      if (keepCells) mesh.userData.value = record.value;
      group.add(mesh);
    }
    return group;
  }

  const baseMap = new Group();
  baseMap.add(
    addLayer(ground.boundary, [0xebeff0], GROUND_Z),
    addLayer(ground.green_cover, [0xc3d9c4], GROUND_Z + 0.02),
    addLayer(ground.roads, [0xdedbd8], GROUND_Z + 0.04),
    addLayer(ground.water, [0x9fbfce], GROUND_Z + 0.06),
    outlines(ground.boundary, GROUND_Z + 0.11, 0x698f9f),
  );
  const overlays = {
    heat_cells: addLayer(ground.heat_cells, HEAT, GROUND_Z + 0.08, 0.72, true),
    no2_cells: addLayer(ground.no2_cells, NO2, GROUND_Z + 0.08, 0.72, true),
  };
  if (ground.no2_cells.length) overlays.no2_cells.add(outlines(ground.no2_cells, GROUND_Z + 0.1, 0x406c86));
  scene.add(baseMap, ...Object.values(overlays));
  return { baseMap, overlays };
}

function addTrees(scene, sites, radius) {
  const crown = new SphereGeometry(radius, 14, 10).scale(1, 1, 0.76);
  const stem = new CylinderGeometry(0.34, 0.55, 4.5, 8).rotateX(Math.PI / 2);
  const bark = new MeshLambertMaterial({ color: 0x67482e });
  const leaf = new MeshLambertMaterial({ color: 0x17884e });
  const highlight = new MeshLambertMaterial({ color: 0x9ada53 });
  const trees = new Group();
  const markers = new Map();
  for (const { rank, xy } of sites) {
    const marker = new Group();
    const trunk = new Mesh(stem, bark);
    trunk.position.z = 2.25;
    const canopy = new Mesh(crown, leaf);
    canopy.position.z = 5.2;
    for (const mesh of [trunk, canopy]) mesh.userData.rank = rank;
    marker.add(trunk, canopy);
    marker.position.set(...xy, GROUND_Z);
    marker.visible = false;
    markers.set(rank, { marker, canopy });
    trees.add(marker);
  }
  scene.add(trees);
  return { trees, markers, leaf, highlight };
}

export async function createScene(host, encoded, data, { onPick, onContextLost }) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!context) return null;
  const model = await readModel(encoded, data.bounds);
  const objects = model.CityObjects;
  const objectIndexes = new Map(Object.keys(objects).map((id, index) => [id, index]));
  const scene = new Scene();
  scene.background = new Color(SKY);
  scene.add(new AmbientLight(0xffffff, 1.14));
  const key = new DirectionalLight(0xffffff, 2.05);
  key.position.set(-320, -220, 580);
  scene.add(key);

  const parser = new CityJSONParser();
  const city = new Group();
  parser.parse(model, city);
  if (!city.children.length) throw new Error('The building extract does not contain renderable surfaces.');
  scene.add(city);
  const surfaceTypes = Object.keys(parser.surfaceColors);
  const material = parser.meshMaterial;
  material.side = DoubleSide;
  material.highlightColor.value.set(0xffed23);
  // The loader preserves the source surface indexes on each triangle for raycasting.
  material.showLod = parser.lods.indexOf('2.2');

  const { baseMap, overlays } = addGround(scene, data.ground);
  const { trees, markers, leaf, highlight } = addTrees(scene, data.sites, data.crown_radius);
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', '3D city model. Use arrow keys to pan; use the object list to select buildings.');
  host.append(canvas);

  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 3000);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.7;
  controls.maxZoom = 18;
  controls.maxPolarAngle = Math.PI * 0.475;
  controls.keyPanSpeed = 20;
  controls.listenToKeyEvents(canvas);

  let frame = 0;
  let activeOverlay = 'none';
  let selectedTree;
  function render() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      renderer.render(scene, camera);
    });
  }
  controls.addEventListener('change', render);

  const [west, south, east, north] = data.bounds;
  const halfWidth = (east - west) / 2;
  const halfDepth = (north - south) / 2;
  const sceneBounds = new Box3().setFromObject(city)
    .expandByPoint(new Vector3(-halfWidth, -halfDepth, GROUND_Z))
    .expandByPoint(new Vector3(halfWidth, halfDepth, GROUND_Z));
  const framing = new Vector2();
  function resize() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    const halfHeight = 1.09 * Math.max(framing.y, framing.x / aspect);
    Object.assign(camera, {
      left: -halfHeight * aspect, right: halfHeight * aspect, top: halfHeight, bottom: -halfHeight,
    });
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  function zoom(value) {
    camera.zoom = Math.min(controls.maxZoom, Math.max(controls.minZoom, value));
    camera.updateProjectionMatrix();
    controls.update();
    render();
  }

  function reset(top = false) {
    controls.target.set(0, 0, 0);
    if (top) camera.position.set(0, -0.1, 850);
    else camera.position.set(405, -625, 520);
    camera.zoom = 1;
    controls.update();
    camera.updateMatrixWorld();
    const projected = sceneBounds.clone().applyMatrix4(camera.matrixWorldInverse);
    framing.set(Math.max(-projected.min.x, projected.max.x), Math.max(-projected.min.y, projected.max.y));
    resize();
  }

  // Match the active LoD when picking, since the loader only hides other LoDs in the shader.
  const raycaster = new Raycaster();
  const cursor = new Vector2();
  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    cursor.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    raycaster.setFromCamera(cursor, camera);
    const visibleTrees = trees.visible ? [...markers.values()].filter(({ marker }) => marker.visible) : [];
    const hits = raycaster.intersectObjects([...city.children, ...visibleTrees.flatMap(({ marker }) => marker.children)]);
    for (const hit of hits) {
      if (hit.object.userData.rank !== undefined) {
        onPick({ kind: 'tree', rank: hit.object.userData.rank });
        return;
      }
      if (hit.object.isCityObjectMesh) {
        const info = hit.object.resolveIntersectionInfo(hit);
        if (material.showLod !== -1 && info.lodIndex !== material.showLod) continue;
        onPick({
          kind: 'building', id: info.objectId, geometry: info.geometryIndex, boundary: info.boundaryIndex,
          surface: surfaceTypes[info.surfaceTypeIndex], lod: parser.lods[info.lodIndex],
        });
        return;
      }
    }
    const layer = overlays[activeOverlay];
    const hit = layer && raycaster.intersectObjects(layer.children.filter((object) => object.isMesh))[0];
    onPick(hit ? { kind: 'cell', layer: activeOverlay, value: hit.object.userData.value } : null);
  }

  const events = new AbortController();
  const listenOptions = { signal: events.signal };
  let gesture;
  canvas.addEventListener('pointerdown', (event) => {
    gesture = event.isPrimary && event.button === 0 ? [event.clientX, event.clientY] : null;
  }, listenOptions);
  canvas.addEventListener('pointermove', (event) => {
    if (gesture && Math.hypot(event.clientX - gesture[0], event.clientY - gesture[1]) >= 5) gesture = null;
  }, listenOptions);
  canvas.addEventListener('pointerup', (event) => {
    if (gesture && event.isPrimary && event.button === 0) pick(event);
    gesture = null;
  }, listenOptions);
  canvas.addEventListener('pointercancel', () => { gesture = null; }, listenOptions);

  function dispose() {
    events.abort();
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    controls.removeEventListener('change', render);
    controls.stopListenToKeyEvents();
    controls.dispose();
    const resources = new Set([leaf, highlight, parser.lineMaterial, parser.pointsMaterial]);
    scene.traverse((item) => {
      if (item.geometry) resources.add(item.geometry);
      if (item.material) resources.add(item.material);
    });
    for (const resource of resources) resource.dispose();
    renderer.dispose();
    canvas.remove();
  }
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    dispose();
    onContextLost();
  }, listenOptions);
  window.addEventListener('pagehide', (event) => { if (!event.persisted) dispose(); }, listenOptions);
  reset();

  function focus(x, y, scale) {
    const point = new Vector3(x, y, 0);
    camera.position.add(point.clone().sub(controls.target));
    controls.target.copy(point);
    zoom(Math.max(camera.zoom, scale));
  }

  return {
    objects,
    lods: parser.lods,
    dispose,
    reset,
    zoomBy(factor) { zoom(camera.zoom * factor); },
    setLod(lod) {
      material.showLod = parser.lods.indexOf(lod);
      render();
    },
    setSemantics(enabled) {
      material.showSemantics = enabled;
      render();
    },
    setContext(visible, layer) {
      baseMap.visible = visible;
      trees.visible = visible;
      activeOverlay = visible ? layer : 'none';
      for (const [name, group] of Object.entries(overlays)) group.visible = name === activeOverlay;
      render();
    },
    setBudget(budget) {
      for (const [rank, { marker }] of markers) marker.visible = rank <= budget;
      render();
    },
    setSelection(selection) {
      if (selectedTree) selectedTree.material = leaf;
      selectedTree = selection?.kind === 'tree' ? markers.get(selection.rank)?.canopy : null;
      if (selectedTree) selectedTree.material = highlight;
      material.selectSurface = selection?.kind === 'building' && selection.boundary !== undefined;
      material.highlightedObject = selection?.kind === 'building' ? {
        objectIndex: objectIndexes.get(selection.id), geometryIndex: selection.geometry, boundaryIndex: selection.boundary,
      } : null;
      render();
    },
    focusBuilding(id) {
      const footprint = objects[id].geometry.find(({ lod }) => lod === '0');
      if (!footprint) return;
      const vertices = footprint.boundaries.flat(2).map((index) => model.vertices[index]);
      const x = vertices.map((vertex) => vertex[0]);
      const y = vertices.map((vertex) => vertex[1]);
      focus((Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2, 3.8);
    },
    focusTree(site) { focus(...site.xy, 2.8); },
  };
}
