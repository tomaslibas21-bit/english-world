import { addAdStandColliders } from "../ads/stands";
// Builds the outdoor town of Maple Harbor from layout.ts: ground, sea, buildings, props, colliders, doors.
import type { AddPhotoSpot, PhotoSpot } from "../../content/townQuests";
import * as THREE from "three";
import { BOARD, makeNoticeboard } from "../noticeboard/prop";
import { finishBank, finishHydrant, finishPlazaBench, finishPoliceEntry, finishPoolHallDoor, finishPostOffice, finishRentalDisplay, finishSalonFront, finishStreetBench, finishStreetBin, finishThreadsDisplay } from "./townFinishes";
import { markTownBoat } from "./boatRide";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { mergeCollisionRanges, visualOnly } from "../collisionGeometry";
import { STREET_MARKINGS, BUILDINGS, VISITOR_BENCH, ROADS, SIDEWALK, WORLD, STALLS, BUS_STOP, FOUNTAIN, LIGHTHOUSE, PARK, SQUARE, BEACH_Z, SEA_Z, PARKED_CARS, PARKING_LOTS, TAXI, CONVERTIBLE, CEDAR_DRIVE, SPROUTLY_LOT, GAS_FORECOURT, type BuildingDef, type Road } from "./layout";
import { townHallLintel } from "./townHallPrint";
import { Merger, mat, boxGeo, cylGeo, textTexture, signFaceClearance, rand, Colliders, roundRect, colourMerge, bakedMaterial } from "./util";
import { chamferBox, mumHead } from "./shapes";
import { carParts } from "./car";
import type { CarPlacement } from "./carModels";
import { STYLED, IS_REAL, grade } from "../style";
import { SHORE, DECKS, POOLS, FLOORS, sandY, SAND_GLSL, SHORE_GLSL, SWELL_GLSL } from "../water";
import { islandGroundY, LIGHTHOUSE_ISLAND, TOWER_FOOT } from "./island";
import { addMapleDecor, FALL } from "./maple";
import { approachLaneZ, batchExitSigns, blendTownSurface, clearRoadside, bendPoint, exitAsphalt, EXIT_DASH_GAP, EXIT_DASH_LENGTH, frameFor, markTownSurface, secondaryExitGeometry, EXIT_HAZE, EXIT_MEADOW, EXIT_PREVIEW_LENGTH, EXIT_VERGE, exitToTown, makeCoastalRidge, makeExitSign, shapeExitHill } from "./roadExit";
import { HARBOR_SURF, SURF_SPOT } from "./surf";
import { ROAD_EDGES, ROAD_EDITION } from "../../content/road";
import { makeGateSilhouette } from "../road/gates";
import { FIRST_GATE } from "../road/run";
import { Track, type RoadOpening } from "../road/track";
import { LOCATIONS } from "../../content/locations";
import { ParkedFleet } from "./parkedFleet";
import { THEME } from "./theme";
import { addSlateCoveColliders, inSlateCove, RING_MAPLES } from "./slateCovePlan";
import { GROUND_BLOCKS, MAPLE_BLOCKS, groundPalette, groundExtras, groundMaterial, seaMaterial, trunkGeometry, canopyGeometry, canopyMaterial, bushGeometry, bushMaterial, outlineInstanced, cloudMaterial, cloudPuff } from "./styled";

export interface Door { loc: string; bid: string; x: number; z: number; face: "n" | "s" | "e" | "w"; name: string; outX: number; outZ: number; rot: number }

/** A place to sit (the café chairs and the benches): the seat's top `y`, facing `rot`; a café chair's table. */
export interface Seat { x: number; z: number; rot: number; y: number; table?: [number, number] }

export interface ParkedCars {
  group: THREE.Group;
  fleet: ParkedFleet;
  placements: readonly CarPlacement[];
  taxi?: StandTaxi;
}

export interface StandTaxi {
  root: THREE.Group;
  instance?: THREE.Group;
}

export interface Town {
  group: THREE.Group;
  colliders: Colliders;
  doors: Door[];
  photoSpots: PhotoSpot[];
  noticeboard: ReturnType<typeof makeNoticeboard>;
  parkedCars: ParkedCars;
  /** Where townspeople can sit (Ambient seats some of them). */
  seats: Seat[];
  groundCanvas: HTMLCanvasElement;
  sea: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  roadOpening?: RoadOpening;
  roadSigns: Map<string, THREE.Object3D>;
  exitHills?: THREE.Mesh;
  update(t: number, dt: number): void;
  walkableAt(x: number, z: number): boolean;
}

export { buildTownLedges } from "../townCollision";

const PPM = 6; // ground texture pixels per metre
const GW = WORLD.maxX - WORLD.minX, GD = WORLD.maxZ - SEA_Z + 2;
const G0Z = SEA_Z - 2;
const OUTER_GRASS = "#7fb85e";
const OUTER_GRASS_ORIGIN = { x: 35, z: SEA_Z + 1 + 320 };
// Keep both surfaces beyond the town haze when the camera looks down the crest's shallow slope.
const WEST_BACKDROP_EXTENSION = ROAD_EDITION.enabled ? 160 : 0;
const CROSSING_APPROACH = 1.8;
const MAIN_CROSSINGS = [-50, 22, 100];
const MAIN_CROSSING_HALF = 1.6;
const PARK_BEND = ROAD_EDGES.find(({ id }) => id === "main-east")!;
const BASIN_RADIUS = 3.6;
const APRON_RADIUS = BASIN_RADIUS + 0.55;
/** Open grass between the town's west edge and the foot of the hills beyond it (m). */
const WEST_MEADOW = 40;
/** The letters' colour on a building's printed sign: its trim, or a dark one when the trim is too pale to read on the
 *  cream board (Maple Street Apartments' cream trim; Correos, Departamentos Las Palmas). */
function signInk(b: BuildingDef) {
  const ink = b.trim ?? "#333";
  const c = new THREE.Color(ink);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b > 0.6 ? b.awning ?? "#3a2f2a" : ink;
}
/** The museum's frieze over its columns (they reach 7.1 m), which carries its name: centre height, height, and how far
 *  its front stands out of the facade (m). */
const MUSEUM_FRIEZE = { y: 7.85, h: 1.7, out: 3.4 };
const BANK_ENTABLATURE = { y: 5.245, height: 0.35, depth: 0.79, offset: 0.52, reveal: 0.921 };
const BLOCK_WALL_COLORS: Readonly<Record<string, string>> = { bank: "#eddbbc", pier: "#f5f0e4" };
const DOOR_TRIM_OFFSET = 0.08;
const TERMINAL_CANOPY_TOP = 5.6;
const TERMINAL_CANOPY_DEPTH = 8;
const TERMINAL_FASCIA_HEIGHT = 1.1;
const WEST_TREE_CURB = [[-74.06, -48.6], [-72.7, -48.2], [-71.25, -47.3],
  [-70.95, -46], [-71.35, -44.7], [-72.75, -43.8], [-74.06, -43.5]] as const;
/** The follow camera can stand 22 m behind a player at any boundary. Keep the backdrop beyond that arm,
 *  including south of Station Road and behind the airport, where a 6 m gap looked like a green wall. */
export const HILL_MARGIN = 40;
/** How far a hill's footprint (centre, half-sizes) stays from the town's ground; negative when it reaches onto it. */
function hillGap(x: number, z: number, fx: number, fz: number) {
  const gx = Math.max(WORLD.minX - (x + fx), x - fx - WORLD.maxX), gz = Math.max(G0Z - (z + fz), z - fz - WORLD.maxZ);
  return gx > 0 && gz > 0 ? Math.hypot(gx, gz) : Math.max(gx, gz);
}

/** Moves only distant scenery, preserving the random sequence used for the town's other details. */
export function backgroundHillPosition(x: number, z: number, fx: number, fz: number) {
  const ox = x - 35, oz = z - 30, gap = x < WORLD.minX ? WEST_MEADOW : HILL_MARGIN;
  let k = 1;
  while (hillGap(x, z, fx, fz) < gap && k < 4) { k += 0.02; x = 35 + ox * k; z = 30 + oz * k; }
  return { x, z };
}

export function buildTown(): Town { const w = townInParts(); for (;;) { const q = w.next(); if (q.done) return q.value; } }
/** The same town with pauses between its parts, for whoever makes it while something else is on the screen (townSlot.ts). It is written into the lists of this module: no two at a time. */
export function* townInParts(): Generator<void, Town> {
  const group = new THREE.Group();
  group.name = "town";
  const colliders = new Colliders();
  const doors: Door[] = [];
  const M = new Merger({ directBake: true });
  const r = rand(7);
  sprays.length = 0; // a new game builds a new town
  DECKS.length = 0;
  POOLS.length = 0;
  FLOORS.length = 0;
  seats.length = 0;
  details.length = 0;
  lamps.length = 0;
  treeSpots.length = 0;
  displays.length = 0;
  displayGlass.length = 0;

  // --- ground -------------------------------------------------------------
  const groundCanvas = drawGround();
  const gtex = new THREE.CanvasTexture(groundCanvas);
  gtex.colorSpace = THREE.SRGBColorSpace;
  gtex.anisotropy = 8;
  const ground = new THREE.Mesh(groundGeometry(), STYLED ? groundMaterial(gtex) : withGrain(new THREE.MeshLambertMaterial({ map: gtex })));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(WORLD.minX + GW / 2, 0, G0Z + GD / 2);
  ground.receiveShadow = true;
  ground.name = "ground";
  group.add(ground);

  yield;
  // outer grass beyond the playable area + hills
  const outer = new THREE.Mesh(outerGeometry(), mat(OUTER_GRASS));
  outer.name = "outer-grass";
  outer.rotation.x = -Math.PI / 2;
  // the outer grass stops at the shore, so the sea near the beach is not hidden under it
  outer.position.set(OUTER_GRASS_ORIGIN.x, EXIT_MEADOW.y, OUTER_GRASS_ORIGIN.z);
  outer.receiveShadow = true;
  group.add(outer);
  const hillColors = MAPLE_BLOCKS ? ["#79ad5a", "#72a656", "#69a065"] : ["#79ad5a"];
  const hillMats = hillColors.map((color) => mat(color, { flat: true }));
  const westHills: [THREE.BufferGeometry, string][] = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 1.2 - 0.1;
    let hx = 35 + Math.cos(a) * (230 + r() * 60), hz = 30 + Math.sin(a) * (170 + r() * 50);
    if (hz < SEA_Z + 10) continue;
    const s = 30 + r() * 40;
    // west of the town a hill stands back behind a meadow, so the ends of Main Street, Oak Avenue and the other streets
    // look out over grass to the hills instead of into a slope: it moves further out along the arc (the random numbers
    // stay the same, and so does everything after them)
    // elsewhere the camera also needs room between the playable ground and the distant scenery
    {
      const p = backgroundHillPosition(hx, hz, 1.6 * s, 1.2 * s);
      hx = p.x; hz = p.z;
    }
    const g = new THREE.IcosahedronGeometry(s, 1);
    // Low rolling hills leave sky above them in the narrow phone view, rather than a tall flat green face.
    g.scale(1.6, 0.28 + r() * 0.12, 1.2);
    g.translate(hx, -s * 0.15, hz);
    const distance = MAPLE_BLOCKS ? Math.hypot(hx - 35, hz - 30) : 0;
    const band = distance < 235 ? 0 : distance <= 275 ? 1 : 2;
    if (ROAD_EDITION.enabled) shapeExitHill(g, hx, hz, 1.6 * s, 1.2 * s);
    if (ROAD_EDITION.enabled && hx < WORLD.minX) {
      westHills.push([g, hillColors[band]]);
    } else M.add("hills", hillMats[band], g, false, true);
  }
  let exitHills: Town["exitHills"];
  if (ROAD_EDITION.enabled) {
    westHills.push([makeCoastalRidge(), hillColors[0]]);
    // The town and road views share this mesh. Vertex colours keep the hills in one draw call.
    if (MAPLE_BLOCKS) {
      exitHills = new THREE.Mesh(colourMerge(westHills), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    } else {
      const geometries = westHills.map(([hill]) => hill);
      exitHills = new THREE.Mesh(mergeGeometries(geometries, false)!, hillMats[0]);
      geometries.forEach((hill) => hill.dispose());
    }
    exitHills.name = "exit-hills";
    exitHills.receiveShadow = true;
    group.add(exitHills);
  }

  yield;
  // --- sea ------------------------------------------------------------------
  const mapleBay = ROAD_EDITION.id === "maple-harbor";
  const seaMat = STYLED ? seaMaterial() : new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uBayOffset: { value: new THREE.Vector3() }, uFog: { value: new THREE.Color(THEME.light.haze) } },
    vertexShader: `varying vec2 vUv; varying vec3 vW; uniform float uTime; uniform vec3 uBayOffset;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); w.xyz += uBayOffset;
        w.y += ${SWELL_GLSL}; vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(w.xyz - uBayOffset, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform float uTime; uniform vec3 uBayOffset; uniform vec3 uFog;
      ${SAND_GLSL}
      void main(){
        float shore = ${mapleBay
          ? `smoothstep(0.0, 15.0, ${(SEA_Z + 1).toFixed(1)} - vW.z)`
          : `smoothstep(${(SEA_Z + 1).toFixed(1)}, ${(SEA_Z - 14).toFixed(1)}, vW.z)`};
        vec3 deep = ${mapleBay ? "vec3(0.18, 0.515, 0.625)" : "vec3(0.13, 0.47, 0.62)"};
        vec3 shallow = ${mapleBay ? "vec3(0.36, 0.76, 0.76)" : "vec3(0.35,0.78,0.80)"};
        vec3 c = mix(shallow, deep, shore);
        float w = sin(vW.x*0.35 + uTime*1.3 + sin(vW.z*0.2)) * sin(vW.z*0.42 - uTime*1.1);
        c += ${mapleBay ? "vec3(0.065, 0.080, 0.072)" : "vec3(0.09)"} * smoothstep(0.5, 1.0, w);
        c -= vec3(0.05, 0.06, 0.05) * smoothstep(0.45, 1.0, -w);
        float chop = sin(vW.x*1.1 - uTime*1.7 + sin(vW.z*0.9)) * sin(vW.z*1.3 + uTime*1.4);
        c += ${mapleBay ? "vec3(0.032)" : "vec3(0.04)"} * chop;
        float glint = ${mapleBay
          ? "smoothstep(0.70, 0.94, w) * smoothstep(0.32, 0.84, chop)"
          : "pow(max(0.0, sin(vW.x*2.1 + uTime*2.4) * sin(vW.z*1.7 - uTime*2.0) * sin(vW.x*0.5 - vW.z*0.6 + uTime)), 18.0)"};
        c += ${mapleBay ? "vec3(0.59, 0.55, 0.43)" : "vec3(0.55)"} * glint * (0.4 + 0.6 * shore);
        // the sand under the shallows, the foam along the waterline as it washes up and down the beach (water.ts)
        ${mapleBay ? SHORE_GLSL("vec3(0.95, 0.96, 0.89)", "vec3(0.72, 0.62, 0.46)") : SHORE_GLSL()}
        float dist = length(vW.xz - (cameraPosition + uBayOffset).xz);
        c = mix(c, uFog, smoothstep(160.0, 420.0, dist));
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(900 + WEST_BACKDROP_EXTENSION, 320, 90 + WEST_BACKDROP_EXTENSION / 10, 32), seaMat);
  sea.renderOrder = 2;
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(35 - WEST_BACKDROP_EXTENSION / 2, -0.25, SEA_Z - 158);
  group.add(sea);

  const photoSpots: PhotoSpot[] = [];
  const photo: AddPhotoSpot = (id, x, y, z, anchor) => {
    photoSpots.push(anchor ? {
      id,
      get x() { return anchor.x; },
      get y() { return anchor.y + y; },
      get z() { return anchor.z; },
    } : { id, x, y, z });
  };
  // --- buildings --------------------------------------------------------------
  const signs: THREE.Mesh[] = [];
  for (const b of BUILDINGS) { yield; buildBuilding(b, M, colliders, doors, signs, group, b.seed !== undefined ? rand(b.seed) : r, photo); }

  yield;
  batchOakSigns(group, signs);

  // --- street furniture & nature -----------------------------------------------
  yield;
  addStreetProps(M, colliders, photo);
  yield;
  const parkedCars = makeParkedCars();
  group.add(parkedCars.group);
  const roadSigns = new Map<string, THREE.Group>();
  yield;
  const meadow = grade(OUTER_GRASS);
  const roadOpening = ROAD_EDITION.enabled ? Track.opening(meadow) : undefined;
  yield;
  const secondaryDetail = roadOpening && Track.secondaryDetail(roadOpening[0]);
  const otherExits: THREE.BufferGeometry[] = [];
  const local = frameFor(ROAD_EDITION.edge).toLocal;
  for (const edge of ROAD_EDGES) {
    yield;
    const sign = makeExitSign(edge, colliders);
    roadSigns.set(edge.id, sign);
    if (edge === ROAD_EDITION.edge) continue;
    const matrix = local.clone().multiply(frameFor(edge).toTown);
    for (const piece of [...secondaryExitGeometry(edge), makeGateSilhouette(FIRST_GATE), ...(secondaryDetail ? [secondaryDetail.clone()] : [])]) {
      otherExits.push(visualOnly(markTownSurface(piece, edge).applyMatrix4(matrix)));
    }
  }
  secondaryDetail?.dispose();
  group.add(batchExitSigns([...roadSigns.values()], group));
  yield;
  if (roadOpening) {
    const parts = [...Track.previewParts(roadOpening, meadow), makeGateSilhouette(FIRST_GATE)];
    const all = [...parts.map((part) => markTownSurface(part, ROAD_EDITION.edge)), ...otherExits];
    for (const part of all) {
      const weights = new Float32Array(part.getAttribute("position").count);
      if (part.userData.collisionRanges === undefined) weights.fill(1);
      part.setAttribute("meadowFogWeight", new THREE.BufferAttribute(weights, 1));
    }
    const geometry = mergeGeometries(all, false)!;
    mergeCollisionRanges(geometry, all);
    all.forEach((part) => part.dispose());
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = `attribute float meadowFogWeight; varying vec2 vExitGround; varying float vMeadowFog;\n${shader.vertexShader}`.replace("#include <begin_vertex>",
        "#include <begin_vertex>\nvExitGround = vec2(position.x, -position.z); vMeadowFog = meadowFogWeight;");
      shader.fragmentShader = `varying vec2 vExitGround; varying float vMeadowFog;\n${shader.fragmentShader}`.replace("#include <fog_fragment>", `
        #ifdef USE_FOG
          float flank = vExitGround.x > 0.0 ? smoothstep(${EXIT_MEADOW.coastVerge}.0, ${EXIT_MEADOW.coastBlend}.0, vExitGround.x)
            : smoothstep(${EXIT_VERGE}.0, ${EXIT_MEADOW.blend}.0, -vExitGround.x);
          float meadow = max(flank, smoothstep(${EXIT_PREVIEW_LENGTH}.0, ${EXIT_MEADOW.blendEnd}.0, vExitGround.y));
          float roadFog = smoothstep(${EXIT_HAZE.near}.0, ${EXIT_HAZE.far}.0, vFogDepth);
          float meadowFog = smoothstep(fogNear, fogFar, vFogDepth);
          // From above, the short driving fog paints bright patches on the much darker meadow.
          float aerial = smoothstep(10.0, 28.0, cameraPosition.y);
          float townFogWeight = max(aerial, max(meadow * vMeadowFog, vTownSurface));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, mix(roadFog, meadowFog, townFogWeight));
        #endif
      `);
    };
    blendTownSurface(material, ground.material);
    const preview = new THREE.Mesh(geometry, material);
    preview.name = "desert-road-crest";
    preview.applyMatrix4(exitToTown);
    group.add(preview);

  }
  yield;
  addTrees(group, colliders, r, photo);
  yield;
  addSquareAndMarket(M, colliders, group, r, photo);
  yield;
  const noticeboard = makeNoticeboard();
  group.add(noticeboard.mesh);
  const { min, max } = noticeboard.footprint;
  colliders.addBox(BOARD.x, BOARD.z, max.x - min.x, max.z - min.z, "sign");
  yield;
  addHarbor(M, colliders, group, r, photo);
  yield;
  const island = LIGHTHOUSE_ISLAND;
  const tower = island?.center ?? LIGHTHOUSE;
  photo("lighthouse", tower.x, (island?.y ?? 0) + 10, tower.z);
  if (island) {
    const { center, jetty, cottage, bench, keeper } = island;
    DECKS.push(jetty);
    colliders.addCircle(center.x, center.z, TOWER_FOOT);
    colliders.addBox(cottage.x, cottage.z, cottage.w, cottage.d, "building");
    colliders.addBox(bench.x, bench.z, 0.65, 1.6);
    colliders.addCircle(keeper.x, keeper.z, 0.28);
  }
  yield;
  addTransport(M, colliders, group, photo);
  yield;
  addBackyard(M, colliders, group);
  addMaggiesCar(M, colliders, group);
  // the fall: leaves, bunting, baskets and banners, pumpkins, the truck, the lighthouse's lantern, the harbor's gear
  yield;
  const fall = addMapleDecor({ M, col: colliders, group, lamps, trees: treeSpots, wind, photo });

  // world bounds
  // (the north one lies out in the sea: like the sea itself, it stops everyone but the player, who swims on out to the
  // bay's own edge, water.ts BAY)
  colliders.addBox((WORLD.minX + WORLD.maxX) / 2, WORLD.minZ - 1, WORLD.maxX - WORLD.minX + 4, 2, "sea");
  colliders.addBox((WORLD.minX + WORLD.maxX) / 2, WORLD.maxZ + 1, WORLD.maxX - WORLD.minX + 4, 2, "town-edge");
  addSlateCoveColliders(colliders);
  colliders.addBox(WORLD.maxX + 1, 0, 2, 220, "edge").roadBoundary = true;
  // the sea on both sides of the pier deck (x -41.3…-18.7); the deck has its own edges
  // ("sea": the passers-by and the way-finding stop at it; the player wades in to the shore's limit, Game.ts)
  colliders.addBox((WORLD.minX - 4 + -41.3) / 2, SEA_Z - 30, -41.3 - (WORLD.minX - 4), 60, "sea");
  colliders.addBox((-18.7 + WORLD.maxX + 4) / 2, SEA_Z - 30, WORLD.maxX + 4 - -18.7, 60, "sea");

  yield;
  if (!STYLED) { addMarkings(group, M); group.add(makeFlowers(rand(41))); }
  if (MAPLE_BLOCKS) {
    for (const [x, z] of [[103.6, -39.85], [111.4, -39.2]]) for (let i = 0; i < 4; i++) {
      const lean = (i - 1.5) * 0.14;
      const blade = [[-0.065, 0], [0.07, 0], [lean + 0.095, 0.32], [lean, 0.59 + (i % 2) * 0.23]];
      for (const side of [0, Math.PI]) {
        const g = outlineFace(side ? blade.map(([u, v]) => [-u, v]) : blade, 0)
          .rotateY(side + i * 0.56).translate(x + lean, 0.015, z + (i % 2) * 0.18);
        M.addVisual("pond-reed", mat(i % 2 ? "#929452" : "#777e47"), g, false);
      }
    }
  }
  if (details.length) {
    // the houses' flower boxes and the bikes in the gym's rack (one mesh)
    const m = new THREE.Mesh(colourMerge(details), new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.castShadow = true;
    group.add(m);
  }
  yield;
  if (displays.length) {
    // the shop windows' goods (one mesh) and their glass (one more, see-through)
    const goods = new THREE.Mesh(colourMerge(displays), displayMaterial());
    goods.receiveShadow = true;
    goods.name = "shop-windows";
    group.add(goods, new THREE.Mesh(mergeGeometries(displayGlass, false)!, displayGlassMaterial()));
  }
  yield;
  // (the pier's own meshes stay as they are: under water the town is put away but for them, Game.ts)
  M.build(group, { name: "town-solid", cell: 100, keep: /^(pier|gas-canopy)/ });
  if (MAPLE_BLOCKS) finishPierDeck(group.getObjectByName("pier") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>);
  // Keep the roof, trim and sign together. The follow camera looks through their overlapping pixels via cutout.ts.
  const gasCanopy = new THREE.Group();
  gasCanopy.name = "gas-canopy-assembly";
  gasCanopy.userData.thin = true;
  for (const o of group.children.filter((o) => /^gas-canopy(?:-trim|-sign)?(?:~\d+)?$/.test(o.name))) {
    gasCanopy.add(o);
  }
  group.add(gasCanopy);

  yield;
  const clouds = makeClouds(group, r);
  const boats = group.children.filter((o) => o.userData.boat);
  const gulls = STYLED ? [] : makeGulls(group);

  addAdStandColliders(colliders);
  return {
    group, colliders, doors, photoSpots, parkedCars, noticeboard, seats: [...seats], groundCanvas, sea, roadOpening, roadSigns, exitHills,
    update(t, dt) {
      seaMat.uniforms.uTime.value = t;
      wind.value = t;
      for (const s of sprays) s(t);
      fall(t, dt);
      for (const c of clouds) {
        c.position.x += dt * c.userData.v;
        if (c.position.x > 260) c.position.x = -200;
      }
      for (const b of boats) {
        if (!b.userData.boat) continue; // Rides took over this mesh.
        const { phase, rot } = b.userData.boat;
        b.position.y = Math.sin(t * 1.1 + phase) * 0.12;
        b.rotation.set(Math.sin(t * 0.9 + phase) * 0.035, rot, Math.sin(t * 1.3 + phase * 1.3) * 0.05);
      }
      for (const g of gulls) {
        const u = g.userData.gull;
        u.a += dt * u.w;
        g.position.set(u.cx + Math.cos(u.a) * u.r, u.h + Math.sin(t * 0.7 + u.cx) * 0.6, u.cz + Math.sin(u.a) * u.r);
        g.rotation.set(0, -u.a + (u.w > 0 ? 0 : Math.PI), u.w > 0 ? -0.25 : 0.25);
        // flap in bursts, then glide with the wings level
        const flap = Math.sin(t * 0.45 + u.cx) > 0.2 ? Math.sin(t * 9 + u.cx) : 0.35;
        g.scale.y = 1.2 * flap;
      }
    },
    walkableAt(x, z) {
      return (inSlateCove(x, z) || (x > WORLD.minX && x < WORLD.maxX && z > WORLD.minZ && z < WORLD.maxZ)) && !colliders.blocked(x, z, 0.3, island !== undefined && islandGroundY(island, x, z) !== undefined);
    },
  };
}

// ---------------------------------------------------------------------------

/** The ground: flat, but for its last metres at the sea, where the sand slopes down under the water (water.ts sandY:
 *  the sea then meets real sand, and its swell washes up and down it). A strip of small quads there, one big one for
 *  the rest; laid out as PlaneGeometry lays its own (the mesh is turned flat), with the same texture coordinates. */
function groundGeometry() {
  const zs = [WORLD.maxZ], x0 = WORLD.minX, z0 = G0Z;
  for (let z = SHORE.top + 0.9; z > z0 + 1e-3; z -= 0.45) zs.push(z);
  zs.push(z0);
  const nx = Math.round(GW / 3), pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const cx = x0 + GW / 2, cz = z0 + GD / 2;
  for (const z of zs) for (let i = 0; i <= nx; i++) {
    const x = x0 + (GW * i) / nx;
    pos.push(x - cx, -(z - cz), sandY(x, z));
    uv.push((x - x0) / GW, 1 - (z - z0) / GD);
  }
  for (let k = 0; k + 1 < zs.length; k++) for (let i = 0; i < nx; i++) {
    const a = k * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The grass beyond the town, cut back from the sea along the
 *  town's own beach, where the ground's sand slopes down below it (groundGeometry). */
function outerGeometry() {
  const back = 2.6, x0 = WORLD.minX + 1 - OUTER_GRASS_ORIGIN.x, x1 = WORLD.maxX - 1 - OUTER_GRASS_ORIGIN.x;
  const meadow = ROAD_EDITION.enabled ? meadowWithRoadOpening(back) : new THREE.PlaneGeometry(900, 640 - back).translate(0, -back / 2, 0);
  return mergeGeometries([
    meadow,
    new THREE.PlaneGeometry(x0 + 450 + WEST_BACKDROP_EXTENSION, back).translate((x0 - 450 - WEST_BACKDROP_EXTENSION) / 2, 320 - back / 2, 0),
    new THREE.PlaneGeometry(450 - x1, back).translate((x1 + 450) / 2, 320 - back / 2, 0),
  ], false)!;
}

/** Cut the part covered by the preview mesh. Its grass shoulders extend past the hole on every side. */
function meadowWithRoadOpening(back: number) {
  const top = 320 - back;
  const west = -450 - WEST_BACKDROP_EXTENSION;
  const shape = new THREE.Shape().moveTo(west, -320).lineTo(450, -320).lineTo(450, top).lineTo(west, top);
  const hole = new THREE.Path();
  const { cut, cutEnd } = EXIT_MEADOW;
  for (const [i, [side, distance]] of [[-cut, 0], [cut, 0], [cut, cutEnd], [-cut, cutEnd]].entries()) {
    const p = new THREE.Vector3(side, 0, -distance).applyMatrix4(exitToTown);
    const x = p.x - OUTER_GRASS_ORIGIN.x, y = OUTER_GRASS_ORIGIN.z - p.z;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  shape.holes.push(hole);
  const geometry = new THREE.ShapeGeometry(shape);
  const position = geometry.getAttribute("position"), uv = geometry.getAttribute("uv");
  for (let i = 0; i < position.count; i++) uv.setXY(i, (position.getX(i) + 450) / 900, (position.getY(i) + 320) / (640 - back));
  return geometry;
}

function toC(x: number, z: number): [number, number] { return [(x - WORLD.minX) * PPM, (z - G0Z) * PPM]; }

/** The town's clock for the shaders that move (the trees' wind, the clouds' shadows). */
const wind = { value: 0 };

/** The ground's colours times a fine tiling grain (specks and soft blotches around mid grey, 4 m a tile): up close the
 *  asphalt, sand and grass get texture instead of the blur of their 6 px/m map; far away it averages out. */
function withGrain(m: THREE.MeshLambertMaterial) {
  const S = 256, c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!, r = rand(11);
  x.fillStyle = "rgb(128,128,128)"; x.fillRect(0, 0, S, S);
  // drawn on every side of the tile too, so it repeats without seams
  const dot = (px: number, py: number, rad: number, v: number, a: number) => {
    x.fillStyle = `rgba(${v},${v},${v},${a})`;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { x.beginPath(); x.arc(px + ox, py + oy, rad, 0, Math.PI * 2); x.fill(); }
  };
  for (let i = 0; i < 70; i++) dot(r() * S, r() * S, 10 + r() * 26, r() < 0.5 ? 160 : 98, 0.2);
  for (let i = 0; i < 2600; i++) dot(r() * S, r() * S, 0.6 + r() * 1.3, r() < 0.5 ? 200 : 60, 0.45);
  const grain = new THREE.CanvasTexture(c);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.anisotropy = 8;
  // soft round clouds whose shadows drift over the town (110 m a tile, a metre and a bit a second)
  const C = 128, cc = document.createElement("canvas");
  cc.width = cc.height = C;
  const cx2 = cc.getContext("2d")!, cr = rand(23);
  for (let i = 0; i < 9; i++) {
    const px = cr() * C, py = cr() * C, rad = 12 + cr() * 22;
    for (const ox of [-C, 0, C]) for (const oy of [-C, 0, C]) {
      const g = cx2.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, rad);
      g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
      cx2.fillStyle = g; cx2.beginPath(); cx2.arc(px + ox, py + oy, rad, 0, Math.PI * 2); cx2.fill();
    }
  }
  const clouds = new THREE.CanvasTexture(cc);
  clouds.wrapS = clouds.wrapT = THREE.RepeatWrapping;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.grainMap = { value: grain };
    sh.uniforms.cloudMap = { value: clouds };
    sh.uniforms.uWind = wind;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vGrainUv;\nvarying float vWet;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvec4 grainW = modelMatrix * vec4(transformed, 1.0);\nvGrainUv = grainW.xz / 4.0;\nvWet = grainW.y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D grainMap;\nuniform sampler2D cloudMap;\nuniform float uWind;\nvarying vec2 vGrainUv;\nvarying float vWet;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        diffuseColor.rgb *= 0.78 + 0.44 * texture2D(grainMap, vGrainUv).r;
        // the sand going down to the water: wet, darker (the sea's own shader takes over under the surface)
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.80, 0.76, 0.69), smoothstep(-0.015, -0.19, vWet));
        float cloud = texture2D(cloudMap, (vGrainUv * 4.0 + vec2(uWind * 1.3, uWind * 0.55)) / 110.0).a;
        diffuseColor.rgb *= 1.0 - 0.17 * smoothstep(0.3, 0.85, cloud);`);
  };
  return m;
}

/** The wind in the trees: the crown sways a little, more towards the top, each tree in its own time (the instance's
 *  position sets the phase). The time (`wind`) comes from TownWorld.update. */
function swaying(m: THREE.MeshLambertMaterial) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uWind;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float sway = max(0.0, position.y - 2.2) * 0.055;
          vec2 ip = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
          transformed.x += sin(uWind * 1.1 + ip.x * 0.31 + ip.y * 0.17) * sway;
          transformed.z += cos(uWind * 0.85 + ip.x * 0.19 - ip.y * 0.23) * sway * 0.7;
        #endif`);
  };
  return m;
}

/** Road markings and the plaza's tile lines as thin flat geometry, sharp at any distance: the
 *  ground texture has 6 px a metre, so lines thinner than a pixel smeared. Lines stop short of the crossings. */
function addMarkings(group: THREE.Group, M: Merger) {
  const P = GROUND_BLOCKS, Y = 0.012;
  const parts: Record<string, THREE.BufferGeometry[]> = { center: [], white: [], plaza: [], curb: [] };
  const quad = (key: string, cx: number, cz: number, w: number, d: number) => parts[key].push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(cx, Y, cz));
  const vs = STREET_MARKINGS.filter((d) => d.x1 === d.x2), hs = STREET_MARKINGS.filter((d) => d.z1 === d.z2);
  // the crossings and their crosswalks: no lane lines there
  const cross: { x0: number; x1: number; z0: number; z1: number }[] = [];
  for (const v of vs) for (const h of hs) {
    if (v.x1 < h.x1 - 1 || v.x1 > h.x2 + 1 || h.z1 < v.z1 - 1 || h.z1 > v.z2 + 1) continue;
    cross.push({ x0: v.x1 - v.w / 2 - CROSSING_APPROACH, x1: v.x1 + v.w / 2 + CROSSING_APPROACH,
      z0: h.z1 - h.w / 2 - CROSSING_APPROACH, z1: h.z1 + h.w / 2 + CROSSING_APPROACH });
    for (let k = -v.w / 2 + 0.6; k < v.w / 2 - 0.4; k += 1.1) for (const dz of [-(h.w / 2 + 1.6), h.w / 2 + 0.4]) quad("white", v.x1 + k + 0.275, h.z1 + dz + 0.6, 0.55, 1.2);
    for (let k = -h.w / 2 + 0.6; k < h.w / 2 - 0.4; k += 1.1) for (const dx of [-(v.w / 2 + 1.6), v.w / 2 + 0.4]) quad("white", v.x1 + dx + 0.6, h.z1 + k + 0.275, 1.2, 0.55);
  }
  // the mid-block crosswalks on Main Street (café ↔ museum, bank ↔ square)
  for (const cx of MAIN_CROSSINGS) {
    cross.push({ x0: cx - MAIN_CROSSING_HALF, x1: cx + MAIN_CROSSING_HALF, z0: -13, z1: -3 });
    for (let k = -4.4; k < 4.6; k += 1.1) quad("white", cx, -8 + k + 0.275, 3, 0.55);
  }
  const free = (x: number, z: number) => !cross.some((c) => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1);
  for (const rd of STREET_MARKINGS) {
    const horiz = rd.z1 === rd.z2;
    const a = horiz ? Math.min(rd.x1, rd.x2) : Math.min(rd.z1, rd.z2), b = horiz ? Math.max(rd.x1, rd.x2) : Math.max(rd.z1, rd.z2);
    const at = (along: number, side: number): [number, number] => (horiz ? [along, rd.z1 + side] : [rd.x1 + side, along]);
    // a dashed yellow centre line: 2.5 m dashes, 2 m gaps
    for (let u = a + 1; u + 2.5 <= b; u += 4.5) {
      const [x0, z0] = at(u, 0), [x1, z1] = at(u + 2.5, 0);
      if (!free(x0, z0) || !free(x1, z1)) continue;
      const [cx, cz] = at(u + 1.25, 0);
      quad("center", cx, cz, horiz ? 2.5 : 0.18, horiz ? 0.18 : 2.5);
    }
    // a low kerb where the road meets the pavement (a sharp edge instead of the ground texture's blur), with gaps at
    // the crossings like kerb ramps
    for (const side of [-(rd.w / 2 + 0.06), rd.w / 2 + 0.06]) {
      let start: number | null = null;
      const flush = (end: number) => {
        if (start === null || end - start < 0.5) return;
        const [cx, cz] = at((start + end) / 2, side);
        parts.curb.push(new THREE.BoxGeometry(horiz ? end - start : 0.14, 0.07, horiz ? 0.14 : end - start).translate(cx, 0.035, cz));
      };
      for (let u = a; u <= b; u += 1) {
        const [px, pz] = at(Math.min(u + 0.5, b), side);
        const atTree = MAPLE_BLOCKS && rd.name === "West Street" && side < 0 && pz > -48.6 && pz < -43.5;
        if (free(px, pz) && !atTree) { if (start === null) start = u; } else { flush(u); start = null; }
      }
      flush(b);
    }
    // white edge lines half a metre in from each side, in 1 m pieces that leave out the crossings
    for (const side of [-(rd.w / 2 - 0.5), rd.w / 2 - 0.5]) {
      let start: number | null = null;
      const flush = (end: number) => {
        if (start === null || end - start < 0.5) return;
        const [cx, cz] = at((start + end) / 2, side);
        quad("white", cx, cz, horiz ? end - start : 0.12, horiz ? 0.12 : end - start);
      };
      for (let u = a; u <= b; u += 1) {
        const [px, pz] = at(Math.min(u + 0.5, b), side);
        const atTree = MAPLE_BLOCKS && rd.name === "West Street" && side < 0 && pz > -48.6 && pz < -43.5;
        const atRefuge = MAPLE_BLOCKS && rd.name === "Center Street" && side < 0 && pz >= -1 && pz < 0;
        if (free(px, pz) && !atTree && !atRefuge) { if (start === null) start = u; } else { flush(u); start = null; }
      }
      flush(b);
    }
  }
  // Clip the tile joints to the brick apron. Both halves bake into the square's existing non-casting mesh.
  const plazaLine = new THREE.Color(P.plaza).lerp(new THREE.Color(160 / 255, 140 / 255, 110 / 255), 0.35);
  const jointMat = new THREE.MeshLambertMaterial({ color: plazaLine });
  function joint(fixed: number, alongX: boolean) {
    const [lo, center, hi] = alongX ? [SQUARE.x1, FOUNTAIN.x, SQUARE.x2] : [SQUARE.z1, FOUNTAIN.z, SQUARE.z2];
    const offset = Math.max(0, Math.abs(fixed - (alongX ? FOUNTAIN.z : FOUNTAIN.x)) - 0.03);
    if (offset >= APRON_RADIUS) {
      const mid = (lo + hi) / 2;
      quad("plaza", alongX ? mid : fixed, alongX ? fixed : mid, alongX ? hi - lo : 0.06, alongX ? 0.06 : hi - lo);
      return;
    }
    const span = (a: number, b: number) => {
      const mid = (a + b) / 2;
      const strip = new THREE.PlaneGeometry(alongX ? b - a : 0.06, alongX ? 0.06 : b - a);
      M.add("plaza-joint", jointMat, strip.rotateX(-Math.PI / 2).translate(alongX ? mid : fixed, Y + 0.004, alongX ? fixed : mid), false);
    };
    const gap = Math.sqrt(APRON_RADIUS ** 2 - offset ** 2);
    span(lo, center - gap);
    span(center + gap, hi);
  }
  for (let gx = SQUARE.x1; gx <= SQUARE.x2; gx += 2) joint(gx, false);
  for (let gz = SQUARE.z1; gz <= SQUARE.z2; gz += 2) joint(gz, true);
  const colors: Record<string, THREE.ColorRepresentation> = { center: P.centerLine, white: "#f4f4f0", plaza: plazaLine, curb: "#cbc5b8" };
  if (MAPLE_BLOCKS) {
    for (let i = 1; i < WEST_TREE_CURB.length; i++) {
      const [ax, az] = WEST_TREE_CURB[i - 1], [bx, bz] = WEST_TREE_CURB[i];
      const dx = bx - ax, dz = bz - az;
      M.addVisual("west-tree-curb", mat("#e1d8c5"), new THREE.PlaneGeometry(Math.hypot(dx, dz), 0.075)
        .rotateY(Math.atan2(dx, dz) + Math.PI / 2).translate((ax + bx) / 2, 0.0375, (az + bz) / 2), false);
    }
  }
  // A shared offset keeps distant markings clear of the ground.
  const all: [THREE.BufferGeometry, THREE.ColorRepresentation][] = [];
  for (const [key, geos] of Object.entries(parts)) for (const g of geos) all.push([g, colors[key]]);
  if (MAPLE_BLOCKS) {
    // The 0.12 m edge ends at the sidewalk. The nose fits between the two crossing bars.
    const outer = [[-4.56, -1.37], [-2.22, -1.37], [-2.22, -1.74], [-1.75, -1.74],
      [-1.75, -1.31], [-1.57, -0.95], [-2.16, -0.52], [-4.56, -0.52]];
    const inner = [[-4.56, -1.25], [-2.10, -1.25], [-2.10, -1.62], [-1.87, -1.62],
      [-1.87, -1.28], [-1.72, -0.98], [-2.20, -0.64], [-4.56, -0.64]];
    const border: number[] = [];
    for (let i = 1; i < outer.length; i++) {
      const point = ([x, z]: number[]) => [x, Y, z];
      const a = point(outer[i - 1]), b = point(inner[i - 1]), c = point(inner[i]), d = point(outer[i]);
      border.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    const edge = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(border, 3));
    all.push([visualOnly(edge), "#938a79"], [visualOnly(outlineFace(inner.map(([x, z]) => [x, -z]), 0)
      .rotateX(-Math.PI / 2).translate(0, Y, 0)), "#c7bda7"]);
  }
  if (all.length) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const geometry = colourMerge(all);
    mergeCollisionRanges(geometry, all.map(([g]) => g));
    const mesh = new THREE.Mesh(geometry, m);
    mesh.name = "markings";
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    group.add(mesh);
  }
}

function drawGround(): HTMLCanvasElement {
  const P = groundPalette();
  const c = document.createElement("canvas");
  c.width = Math.round(GW * PPM); c.height = Math.round(GD * PPM);
  const x = c.getContext("2d")!;
  const r = rand(3);
  // grass with soft variation
  x.fillStyle = P.grass; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 2600; i++) {
    const px = r() * c.width, pz = r() * c.height, s = 6 + r() * 28;
    x.fillStyle = r() < 0.5 ? P.grassA : P.grassB;
    x.beginPath(); x.arc(px, pz, s, 0, Math.PI * 2); x.fill();
  }
  // beach
  const [, bz0] = toC(0, SEA_Z - 2), [, bz1] = toC(0, BEACH_Z + 1.5);
  const grad = x.createLinearGradient(0, bz0, 0, bz1);
  grad.addColorStop(0, P.beach[0]); grad.addColorStop(0.75, P.beach[1]); grad.addColorStop(1, P.beach[2]);
  x.fillStyle = grad; x.fillRect(0, bz0, c.width, bz1 - bz0);
  // park
  rectW(x, PARK.x1, PARK.z1, PARK.x2, PARK.z2, P.park);
  x.strokeStyle = P.path; x.lineWidth = 2.2 * PPM; x.lineCap = "round";
  x.beginPath();
  const [p1x, p1z] = toC(PARK.x1 + 2, PARK.z2 - 2), [p2x, p2z] = toC(PARK.x2 - 6, PARK.z1 + 4);
  x.moveTo(p1x, p1z); x.quadraticCurveTo(...toC(100, -20), p2x, p2z); x.stroke();
  x.beginPath(); x.moveTo(...toC(PARK.x1 + 2, PARK.z1 + 6)); x.quadraticCurveTo(...toC(96, -40), ...toC(PARK.x2 - 2, PARK.z2 - 4)); x.stroke();
  // pond
  x.fillStyle = P.pond; x.beginPath(); x.ellipse(...toC(108, -36), 7 * PPM, 4.5 * PPM, 0.3, 0, Math.PI * 2); x.fill();
  if (MAPLE_BLOCKS) {
    const [px, pz] = toC(108, -36);
    x.save(); x.translate(px, pz); x.rotate(0.3); x.scale(PPM, PPM);
    x.beginPath(); x.ellipse(0, 0, 7, 4.5, 0, 0, 2 * Math.PI); x.clip();
    x.fillStyle = "#55989c"; x.fillRect(-7, -4.5, 14, 9);
    x.fillStyle = "#8ab9ae"; x.beginPath(); x.ellipse(0, 0, 7, 4.5, 0, -0.2, 2.83);
    x.bezierCurveTo(-5.5, 0.8, -3.8, 3.2, -1.7, 2.42);
    x.bezierCurveTo(1.4, 1.75, 2.8, 3.92, 4.38, 2.2);
    x.quadraticCurveTo(5.6, 1.0, 6.8, -0.76); x.closePath(); x.fill();
    x.strokeStyle = "#ad9e79"; x.lineWidth = 0.65; x.lineCap = "round";
    for (const [a, b] of [[0.22, 0.92], [1.18, 1.73], [2.04, 2.74]]) {
      x.beginPath(); x.ellipse(0, 0, 6.82, 4.36, 0, a, b); x.stroke();
    }
    x.strokeStyle = "#6eada9"; x.lineWidth = 0.2;
    for (const [u, v] of [[-3.7, -1.1], [3.9, -1.4]]) {
      x.beginPath(); x.moveTo(u - 0.6, v); x.lineTo(u + 0.65, v); x.moveTo(u, v + 0.33); x.lineTo(u + 0.85, v + 0.33); x.stroke();
    }
    x.restore();
  } else {
    x.strokeStyle = P.pondEdge; x.lineWidth = 0.8 * PPM; x.stroke();
  }
  // square plaza
  rectW(x, SQUARE.x1, SQUARE.z1, SQUARE.x2, SQUARE.z2, P.plaza);
  x.strokeStyle = P.plazaLines; x.lineWidth = 1;
  // the plaza's tile lines (blocks style: drawn as geometry by addMarkings, sharp up close)
  if (STYLED) {
    for (let gx = SQUARE.x1; gx <= SQUARE.x2; gx += 2) { x.beginPath(); x.moveTo(...toC(gx, SQUARE.z1)); x.lineTo(...toC(gx, SQUARE.z2)); x.stroke(); }
    for (let gz = SQUARE.z1; gz <= SQUARE.z2; gz += 2) { x.beginPath(); x.moveTo(...toC(SQUARE.x1, gz)); x.lineTo(...toC(SQUARE.x2, gz)); x.stroke(); }
  }
  x.fillStyle = P.plazaCircle; x.beginPath(); x.arc(...toC(FOUNTAIN.x, FOUNTAIN.z), 8 * PPM, 0, Math.PI * 2); x.fill();
  // lots behind buildings / station forecourt / terminal forecourt
  rectW(x, 28, 45, 62, 48.5, P.lot);
  rectW(x, 126, -30, 134, 14, P.lot);
  rectW(x, 102, 1, 124, 12, P.gasLot); // gas forecourt
  rectW(x, SPROUTLY_LOT.x1, SPROUTLY_LOT.z1, SPROUTLY_LOT.x2, SPROUTLY_LOT.z2, P.lot); // Sproutly's forecourt
  for (const { x0, x1, z0, z1 } of PARKING_LOTS) rectW(x, x0, z0, x1, z1, P.road);
  // Flush limestone flags join Oak Avenue at the back edge of the existing sidewalk.
  const library = BUILDINGS.find((b) => b.loc === "library");
  if (library) {
    const z = library.z - library.d / 2;
    rectW(x, library.x - 1.1, z - 3.3, library.x + 1.1, z, "#d9cbb4");
    for (const offset of [1.1, 2.2]) rectW(x, library.x - 1.1, z - offset, library.x + 1.1, z - offset + 0.05, "#b5a892");
  }
  // sidewalks
  for (const rd of ROADS) roadRect(x, rd, rd.w / 2 + SIDEWALK, P.sidewalk);
  for (const rd of ROADS) roadRect(x, rd, rd.w / 2 + SIDEWALK - 0.25, P.sidewalkInner);
  // roads
  for (const rd of ROADS) roadRect(x, rd, rd.w / 2, P.road);
  const vs = ROADS.filter((d) => d.x1 === d.x2), hs = ROADS.filter((d) => d.z1 === d.z2);
  const junctions: { v: Road; h: Road }[] = [];
  for (const v of vs) for (const h of hs) {
    if (v.x1 < h.x1 - 1 || v.x1 > h.x2 + 1 || h.z1 < v.z1 - 1 || h.z1 > v.z2 + 1) continue;
    junctions.push({ v, h });
  }
  for (const edge of ROAD_EDGES) {
    if (!edge.bend) continue;
    const end = edge.x + Math.sign(edge.outward) * 2.3;
    const steps = Math.ceil(Math.abs(end - edge.bend.from) * 8);
    const xs = Array.from({ length: steps + 1 }, (_, i) => THREE.MathUtils.lerp(end, edge.bend!.from, i / steps));
    const outline = (half: number, paint: string) => {
      const a = xs.map((along) => toC(...bendPoint(edge, along, -half)));
      const b = xs.map((along) => toC(...bendPoint(edge, along, half))).reverse();
      x.beginPath();
      x.moveTo(...a[0]);
      for (const point of a.slice(1).concat(b)) x.lineTo(...point);
      x.closePath();
      x.fillStyle = paint;
      x.fill();
    };
    outline(edge.width / 2 + 1.3, P.sidewalk);
    outline(edge.width / 2, exitAsphalt());
    const line = (side: number, paint: string, width: number) => {
      x.beginPath();
      x.moveTo(...toC(...bendPoint(edge, xs[0], side)));
      for (const along of xs.slice(1)) x.lineTo(...toC(...bendPoint(edge, along, side)));
      x.strokeStyle = paint;
      x.lineWidth = width * PPM;
      x.stroke();
    };
    x.setLineDash([EXIT_DASH_LENGTH * PPM, EXIT_DASH_GAP * PPM]);
    x.lineDashOffset = -EXIT_DASH_GAP * PPM / 2;
    line(0, P.centerLine, 0.18);
    x.lineDashOffset = 0;
    x.setLineDash([]);
    for (const side of [-1, 1]) line(side * (edge.width / 2 - 0.5), P.edgeLine, 0.12);
  }
  if (!STYLED) for (const [i, rd] of ROADS.entries()) {
    const short = STREET_MARKINGS[i], horiz = rd.z1 === rd.z2;
    const extents = horiz ? [[rd.x1, short.x1], [short.x2, rd.x2]] : [[short.z2, rd.z2]];
    const point = (along: number, side: number) =>
      horiz ? toC(along, rd.z1 + side) : toC(rd.x1 + side, along);
    const line = (a: number, b: number, side: number, color: string, width: number) => {
      x.strokeStyle = color; x.lineWidth = width * PPM;
      x.beginPath(); x.moveTo(...point(a, side)); x.lineTo(...point(b, side)); x.stroke();
    };
    for (const [a, b] of extents) {
      if (b <= a) continue;
      x.setLineDash([2.5 * PPM, 2 * PPM]);
      x.lineDashOffset = -EXIT_DASH_GAP * PPM / 2;
      line(a === rd.x1 && horiz ? a : b, a === rd.x1 && horiz ? b : a, 0, P.centerLine, 0.18);
      x.lineDashOffset = 0;
      x.setLineDash([]);
      for (const side of [-1, 1]) line(a, b, side * (rd.w / 2 - 0.5), P.edgeLine, 0.12);
    }
  }
  // markings (blocks style: drawn as geometry by addMarkings, sharp up close)
  for (const rd of STYLED ? ROADS : []) {
    const horiz = rd.z1 === rd.z2;
    x.strokeStyle = P.centerLine; x.lineWidth = 0.18 * PPM; x.setLineDash([2.5 * PPM, 2 * PPM]);
    x.beginPath(); x.moveTo(...toC(rd.x1, rd.z1)); x.lineTo(...toC(rd.x2, rd.z2)); x.stroke();
    x.setLineDash([]);
    x.strokeStyle = P.edgeLine; x.lineWidth = 0.12 * PPM;
    for (const s of [-1, 1]) {
      x.beginPath();
      if (horiz) { x.moveTo(...toC(rd.x1, rd.z1 + s * (rd.w / 2 - 0.5))); x.lineTo(...toC(rd.x2, rd.z2 + s * (rd.w / 2 - 0.5))); }
      else { x.moveTo(...toC(rd.x1 + s * (rd.w / 2 - 0.5), rd.z1)); x.lineTo(...toC(rd.x2 + s * (rd.w / 2 - 0.5), rd.z2)); }
      x.stroke();
    }
  }
  // intersections (clear markings) + crosswalks
  for (const { v, h } of junctions) {
    rectW(x, v.x1 - v.w / 2, h.z1 - h.w / 2, v.x1 + v.w / 2, h.z1 + h.w / 2, P.road);
    if (!STYLED) continue;
    x.fillStyle = P.crosswalk;
    for (let k = -v.w / 2 + 0.6; k < v.w / 2 - 0.4; k += 1.1) {
      for (const dz of [-(h.w / 2 + 1.6), h.w / 2 + 0.4]) rectFill(x, v.x1 + k, h.z1 + dz, 0.55, 1.2);
    }
    for (let k = -h.w / 2 + 0.6; k < h.w / 2 - 0.4; k += 1.1) {
      for (const dx of [-(v.w / 2 + 1.6), v.w / 2 + 0.4]) rectFill(x, v.x1 + dx, h.z1 + k, 1.2, 0.55);
    }
  }
  // mid-block crosswalks on Main Street (café ↔ museum, bank ↔ square)
  for (const cx of STYLED ? MAIN_CROSSINGS : []) {
    x.fillStyle = P.crosswalk;
    for (let k = -4.4; k < 4.6; k += 1.1) rectFill(x, cx - 1.5, -8 + k, 3, 0.55);
  }
  if (MAPLE_BLOCKS) {
    const fillPath = (points: readonly (readonly [number, number])[], color: string) => {
      x.beginPath();
      points.forEach(([px, pz], i) => i === 0 ? x.moveTo(...toC(px, pz)) : x.lineTo(...toC(px, pz)));
      x.closePath(); x.fillStyle = color; x.fill();
    };
    fillPath(WEST_TREE_CURB, "#c4baa4");
    fillPath([[-73.55, -48.03], [-72.67, -47.68], [-71.67, -46.98], [-71.43, -46],
      [-71.84, -45.04], [-72.84, -44.23], [-73.55, -43.96]], "#685843");
    const lot = PARKING_LOTS[0];
    rectW(x, lot.x0, lot.z1 - 0.85, lot.x1, lot.z1, "#5b5d56");
    rectW(x, lot.x0, lot.z0, lot.x0 + 0.65, lot.z1, "#988e7d");
    for (const cx of [80.25, 84, 88]) {
      rectW(x, cx - 0.175, lot.z0 + 0.45, cx + 0.175, lot.z1 - 0.64, "#ddd4ba");
      rectW(x, cx - 0.725, lot.z1 - 0.64, cx + 0.175, lot.z1 - 0.24, "#ddd4ba");
      rectW(x, cx - 0.07, lot.z0 + 1.05, cx + 0.11, lot.z0 + 1.52, "#bbb39e");
    }
    const { z1, z2 } = CEDAR_DRIVE;
    rectW(x, CONVERTIBLE.x - 1.08, z1, CONVERTIBLE.x + 1.08, z2 - 2, "#cbbfa8");
    for (const side of [-1, 1]) {
      const cx = CONVERTIBLE.x + side * 0.78;
      rectW(x, cx - 0.24, z1, cx + 0.24, z2 - 2, "#968b78");
    }
  }
  // pier path from Harbor Road
  rectW(x, -32.2, BEACH_Z - 7, -27.8, -59.5, P.pierPath);
  // Worn sand from the promenade around the east side of Harbor Surf and on to the board rack.
  const { shack, approach } = HARBOR_SURF, boardX = SURF_SPOT.boards[0][0];
  const sideX = shack.x + shack.w / 2 + 1.05;
  x.save();
  x.strokeStyle = "#c6a781"; x.globalAlpha = 0.32; x.lineWidth = 1.45 * PPM; x.lineCap = "round"; x.lineJoin = "round";
  x.beginPath();
  x.moveTo(...toC(sideX, -62.9));
  x.lineTo(...toC(sideX, approach.z + 1.3));
  x.quadraticCurveTo(...toC(sideX, approach.z), ...toC(sideX - 1.6, approach.z));
  x.lineTo(...toC(approach.x, approach.z));
  x.lineTo(...toC(boardX + 1.4, SURF_SPOT.start.z + 0.5));
  x.stroke();
  x.restore();
  // footprints darkening (fake ambient occlusion)
  for (const b of BUILDINGS) {
    const [x0, z0] = toC(b.x - b.w / 2 - 0.8, b.z - b.d / 2 - 0.8);
    x.fillStyle = P.footprint;
    x.fillRect(x0, z0, (b.w + 1.6) * PPM, (b.d + 1.6) * PPM);
  }
  if (STYLED) groundExtras(x, toC, PPM);
  return c;

  function rectW(x: CanvasRenderingContext2D, ax: number, az: number, bx: number, bz: number, col: string) {
    const [x0, z0] = toC(Math.min(ax, bx), Math.min(az, bz)), [x1, z1] = toC(Math.max(ax, bx), Math.max(az, bz));
    x.fillStyle = col; x.fillRect(x0, z0, x1 - x0, z1 - z0);
  }
  function rectFill(x: CanvasRenderingContext2D, cx: number, cz: number, w: number, d: number) {
    const [x0, z0] = toC(cx, cz); x.fillRect(x0, z0, w * PPM, d * PPM);
  }
  function roadRect(x: CanvasRenderingContext2D, rd: Road, half: number, col: string) {
    rectW(x, Math.min(rd.x1, rd.x2) - (rd.x1 === rd.x2 ? half : 0), Math.min(rd.z1, rd.z2) - (rd.z1 === rd.z2 ? half : 0),
      Math.max(rd.x1, rd.x2) + (rd.x1 === rd.x2 ? half : 0), Math.max(rd.z1, rd.z2) + (rd.z1 === rd.z2 ? half : 0), col);
  }
}

// ---------------------------------------------------------------------------

function faceInfo(b: BuildingDef) {
  // outward normal and tangent of the door facade
  const n = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[b.face] as [number, number];
  const t: [number, number] = [-n[1], n[0]];
  const halfDepth = b.face === "n" || b.face === "s" ? b.d / 2 : b.w / 2;
  const halfWidth = b.face === "n" || b.face === "s" ? b.w / 2 : b.d / 2;
  return { n, t, halfDepth, halfWidth };
}

// These neighbouring signs share a single atlas and draw. The station retains its full 768 × 160 tile.
function batchOakSigns(group: THREE.Group, signs: THREE.Mesh[]) {
  type Sign = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  const named = (name: string) => (signs as Sign[]).find((s) => s.material.map?.name === name);
  const library = named(LOCATIONS.library.name), station = named(LOCATIONS.station.name);
  if (!library || !station) return;
  const canvas = document.createElement("canvas");
  canvas.width = 768; canvas.height = 190;
  const ctx = canvas.getContext("2d")!;
  const parts: THREE.BufferGeometry[] = [];
  const signQuads = [];
  let top = 0;
  for (const sign of [station, library]) {
    const map = sign.material.map!;
    const tile = map.image as HTMLCanvasElement;
    if (sign === library) { ctx.fillStyle = "#223b52"; ctx.fillRect(0, top, tile.width, tile.height); }
    ctx.drawImage(tile, 0, top);
    sign.updateMatrix();
    const { width: w, height: h } = sign.geometry.parameters;
    signQuads.push({ key: map.name, w, h, m: sign.matrix.toArray() });
    const g = sign.geometry.applyMatrix4(sign.matrix), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (0.5 + uv.getX(i) * (tile.width - 1)) / canvas.width,
        1 - (top + 0.5 + (1 - uv.getY(i)) * (tile.height - 1)) / canvas.height);
    }
    top += tile.height;
    parts.push(g);
    group.remove(sign);
    sign.material.dispose(); map.dispose();
  }
  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 16;
  const mesh = new THREE.Mesh(mergeGeometries(parts, false)!, new THREE.MeshBasicMaterial({ map: atlas, toneMapped: false }));
  mesh.name = "oak-civic-signs"; mesh.userData.signQuads = signQuads;
  group.add(mesh);
  parts.forEach((p) => p.dispose());
}

function cullPlanarSign(sign: THREE.Mesh<THREE.BufferGeometry>) {
  sign.geometry.computeBoundingBox();
  const visibleBox = sign.geometry.boundingBox!;
  const worldBox = new THREE.Box3(), face = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const worldFace = new THREE.Plane(), eye = new THREE.Vector3(), cross = new THREE.Vector3();
  sign.intersectsFrustum = (frustum) => {
    // Bound only the rendered panel. The old wall plane still serves occlusion sampling.
    if (!frustum.intersectsBox(worldBox.copy(visibleBox).applyMatrix4(sign.matrixWorld))) return false;
    if (!("planes" in frustum)) return true;
    const right = frustum.planes[0], left = frustum.planes[1], bottom = frustum.planes[2];
    // Perspective side planes meet at the eye. Skip the facing test for parallel projections.
    cross.crossVectors(left.normal, bottom.normal);
    const determinant = right.normal.dot(cross);
    if (Math.abs(determinant) < 1e-6) return true;
    eye.copy(cross).multiplyScalar(-right.constant)
      .addScaledVector(cross.crossVectors(bottom.normal, right.normal), -left.constant)
      .addScaledVector(cross.crossVectors(right.normal, left.normal), -bottom.constant)
      .divideScalar(determinant);
    return worldFace.copy(face).applyMatrix4(sign.matrixWorld).distanceToPoint(eye) >= 0;
  };
}

function keepSignSurface(sign: THREE.Mesh<THREE.BufferGeometry>, original: THREE.BufferGeometry) {
  const visible = sign.geometry;
  const parts = [visualOnly(visible), original];
  const geometry = mergeGeometries(parts, false)!;
  mergeCollisionRanges(geometry, parts);
  geometry.setDrawRange(0, visible.index!.count);
  visible.dispose();
  original.dispose();
  sign.geometry = geometry;
}

function buildBuilding(b: BuildingDef, M: Merger, col: Colliders, doors: Door[], signs: THREE.Mesh[], group: THREE.Group, r: () => number, photo: AddPhotoSpot) {
  // the details added later (roof kit, chimneys) draw from their own sequence, so `r`'s draws stay as they were
  const dr = rand([...b.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 100000 + 911);
  const wallMat = mat(MAPLE_BLOCKS ? BLOCK_WALL_COLORS[b.id] ?? b.color : b.color);
  const trimMat = mat(b.trim ?? "#6b6b6b");
  const glassMat = reflective(mat("#9ccbe6", { emissive: "#1b3a4c" }));
  const frameMat = mat("#f3eee4");
  const darkGlass = reflective(mat("#5f8fb0", { emissive: "#0e2233" }));
  const key = b.id;
  const library = b.loc === "library";
  const townHall = b.loc === "town-hall";
  const poolHall = b.loc === "pool-hall";
  const { n, t, halfDepth, halfWidth } = faceInfo(b);
  // walls
  M.add(`${key}-walls`, wallMat, boxGeo(b.w, b.h, b.d, b.x, b.h / 2, b.z));
  if (poolHall) {
    const seam = mat("#2c4738");
    for (let y = 0.64; y < b.h - 0.45; y += 0.29) {
      for (const side of [-1, 1]) {
        M.add("pool-hall-siding", seam, boxGeo(b.w, 0.022, 0.03, b.x, y, b.z + side * b.d / 2), false);
        M.add("pool-hall-siding", seam, boxGeo(0.03, 0.022, b.d, b.x + side * b.w / 2, y, b.z), false);
      }
    }
  }
  // plinth and cornice
  M.add(`trim-${b.trim}`, trimMat, boxGeo(b.w + 0.3, 0.5, b.d + 0.3, b.x, 0.25, b.z));
  if (b.roof !== "gable") M.add(`trim-${b.trim}`, trimMat, boxGeo(b.w + 0.5, 0.6, b.d + 0.5, b.x, b.h - 0.1, b.z));
  col.addBox(b.x, b.z, b.w, b.d, "building");

  if (MAPLE_BLOCKS && (b.id === "bank" || b.id === "salon" || b.id === "rental")) {
    const rear = b.id === "rental";
    const sides = rear ? [-1, 1] : [b.id === "bank" ? -1 : 1];
    const color = rear ? "#286d60" : b.id === "bank" ? "#a3a79c" : "#9a6578";
    for (const side of sides) {
      const atBase = (w: number, h: number, y: number, off: number) => new THREE.PlaneGeometry(w, h)
        .rotateY(side * Math.PI / 2)
        .translate(b.x + side * (b.w / 2 + 0.15 + off), y, b.z + (rear ? 1 : -1) * (b.d / 2 - w / 2 + 0.15));
      M.addVisual("frontage-inlay", mat(color), atBase(2.65, rear ? 0.5 : 0.37, 0.25, 0.006), false);
      if (!rear) M.addVisual("frontage-inlay", mat(b.id === "bank" ? "#797f74" : "#e1c6bb"),
        atBase(2.65, 0.045, 0.427, 0.009), false);
    }
    if (rear) {
      M.addVisual("frontage-inlay", mat(color), new THREE.PlaneGeometry(b.w + 0.312, 0.5)
        .translate(b.x, 0.25, b.z + b.d / 2 + 0.158), false);
    }
  }

  // roof
  if (b.style === "warehouse") {
    // a low front gable (the ridge runs back from the door facade), corrugated, with a skylight strip on each slope
    // (two sloping slabs, so the brick gable and its logo show under the overhang)
    const span = halfWidth * 2 + 0.8, rise = span * 0.2, len = halfDepth * 2 + 0.6;
    const slope0 = Math.atan2(rise, span / 2), half0 = Math.hypot(span / 2, rise);
    for (const s of [-1, 1]) {
      const g = boxGeo(half0 + 0.1, 0.18, len, 0, 0, 0);
      g.rotateZ(-s * slope0);
      g.translate(s * span / 4, rise / 2 + 0.05, 0);
      if (b.face === "e" || b.face === "w") g.rotateY(Math.PI / 2);
      M.add(`roof-${b.roofColor}`, mat(b.roofColor ?? "#5d676e", { flat: true }), g.translate(b.x, b.h, b.z));
    }
    // the gable triangles in the wall colour (the roof overhangs them a little)
    const tri = new THREE.Shape();
    const tw = halfWidth * 2;
    tri.moveTo(-tw / 2, 0); tri.lineTo(0, tw * 0.2); tri.lineTo(tw / 2, 0); tri.lineTo(-tw / 2, 0);
    const tg = new THREE.ExtrudeGeometry(tri, { depth: halfDepth * 2, bevelEnabled: false });
    tg.translate(0, 0, -halfDepth);
    if (b.face === "e" || b.face === "w") tg.rotateY(Math.PI / 2);
    tg.translate(b.x, b.h - 0.01, b.z);
    M.add(`${key}-walls`, wallMat, tg);
    // corrugation ribs and skylights along both slopes
    const slope = Math.atan2(rise, span / 2), half = Math.hypot(span / 2, rise);
    for (const s of [-1, 1]) {
      for (let j = -len / 2 + 0.4; j < len / 2; j += 0.8) {
        const rib = boxGeo(half, 0.05, 0.07, 0, 0, 0);
        rib.rotateZ(-s * slope);
        rib.translate(s * span / 4, rise / 2 + 0.17, j);
        if (b.face === "e" || b.face === "w") rib.rotateY(Math.PI / 2);
        M.add("roof-rib", mat("#4b545a"), rib.translate(b.x, b.h, b.z), false);
      }
      const sky = boxGeo(1.4, 0.06, len * 0.7, 0, 0, 0);
      sky.rotateZ(-s * slope);
      sky.translate(s * half * 0.45 * Math.cos(slope), rise - half * 0.45 * Math.sin(slope) + 0.19, 0);
      if (b.face === "e" || b.face === "w") sky.rotateY(Math.PI / 2);
      M.add("glass", glassMat, sky.translate(b.x, b.h, b.z), false);
    }
  } else if (b.roof === "gable") {
    const rw = (b.face === "n" || b.face === "s") ? b.w : b.d;
    const rd = (b.face === "n" || b.face === "s") ? b.d : b.w;
    const shape = new THREE.Shape();
    shape.moveTo(-rd / 2 - 0.5, 0); shape.lineTo(0, rd * 0.32); shape.lineTo(rd / 2 + 0.5, 0); shape.lineTo(-rd / 2 - 0.5, 0);
    const g = new THREE.ExtrudeGeometry(shape, { depth: rw + 0.8, bevelEnabled: false });
    g.translate(0, 0, -(rw + 0.8) / 2);
    g.rotateY(b.face === "n" || b.face === "s" ? Math.PI / 2 : 0);
    g.translate(b.x, b.h, b.z);
    M.add(`roof-${b.roofColor}`, mat(b.roofColor ?? "#6b4f3a", { flat: true }), g);
    // a ridge cap along the top, and on a house a brick chimney through one slope
    const alongX = b.face === "n" || b.face === "s", top = b.h + rd * 0.32;
    M.add("roof-ridge", mat("#4a3b30", { flat: true }), boxGeo(alongX ? rw + 0.9 : 0.26, 0.14, alongX ? 0.26 : rw + 0.9, b.x, top + 0.02, b.z), false);
    if (MAPLE_BLOCKS && b.id === "pier") {
      const cupola = (g: THREE.BufferGeometry, color: string) => M.addVisual("harbor-cupola", mat(color), g.translate(b.x, top, b.z), false);
      cupola(boxGeo(1.96, 1.07, 1.64, 0, 0.54, 0), "#e1d6bc");
      cupola(boxGeo(2.2, 0.11, 1.85, 0, 1.065, 0), "#426c70");
      cupola(new THREE.ConeGeometry(1.53, 0.49, 4).rotateY(Math.PI / 4).scale(1, 1, 0.84).translate(0, 1.355, 0), "#426c70");
      for (const side of [-1, 1]) {
        const seaward = side < 0;
        cupola(new THREE.PlaneGeometry(seaward ? 1.15 : 1.43, seaward ? 0.38 : 0.51)
          .rotateY(seaward ? Math.PI : 0).translate(0, seaward ? 0.645 : 0.66, side * 0.822), "#55747c");
        cupola(new THREE.PlaneGeometry(1.14, 0.51).rotateY(side * Math.PI / 2).translate(side * 0.982, 0.66, 0), "#55747c");
      }
    }
    if (library || b.style === "house") {
      const u = (dr() < 0.5 ? -1 : 1) * rw * 0.28, v = rd * 0.16, ch = rd * 0.32 + 1.1;
      const [cx, cz] = alongX ? [b.x + u, b.z + v] : [b.x + v, b.z + u];
      M.add("chimney", mat("#9a4f3c", { flat: true }), boxGeo(0.7, ch, 0.7, cx, b.h + ch / 2 - 0.2, cz));
      M.add("chimney-cap", mat("#5b5550"), boxGeo(0.86, 0.12, 0.86, cx, b.h + ch - 0.14, cz), false);
    }
  } else {
    M.add("roof-flat", mat("#8f8c86"), boxGeo(b.w - 0.4, 0.1, b.d - 0.4, b.x, b.h + 0.02, b.z), false);
    if (r() < 0.7 && b.h < 14) M.add("roof-box", mat("#a6a39c"), boxGeo(2.2, 1.2, 1.6, b.x + (r() - 0.5) * b.w * 0.5, b.h + 0.6, b.z + (r() - 0.5) * b.d * 0.4));
    // what a flat roof carries: a few vents, a hatch, an air-conditioning unit with its fan, and on a taller block a
    // water tank on legs (kept back from the edges)
    const spot = (m = 1.6): [number, number] => [b.x + (dr() - 0.5) * Math.max(0, b.w - 2 * m), b.z + (dr() - 0.5) * Math.max(0, b.d - 2 * m)];
    for (let k = 0; k < 2 + Math.floor(dr() * 3); k++) {
      const [vx, vz] = spot();
      M.add("roof-vent", mat("#8b9096"), cylGeo(0.16, 0.16, 0.6, vx, b.h + 0.36, vz, 8), false);
      M.add("roof-vent", mat("#8b9096"), cylGeo(0.26, 0.26, 0.08, vx, b.h + 0.7, vz, 8), false);
    }
    const [hx, hz] = spot(2);
    M.add("roof-box", mat("#a6a39c"), boxGeo(0.9, 0.3, 0.9, hx, b.h + 0.2, hz), false);
    if (b.w > 7 && b.d > 6) {
      const [ax, az] = spot(2.2);
      M.add("roof-box", mat("#a6a39c"), boxGeo(1.5, 0.8, 1.1, ax, b.h + 0.45, az));
      M.add("roof-fan", mat("#4b4f54"), cylGeo(0.42, 0.42, 0.04, ax, b.h + 0.87, az, 14), false);
    }
    if (b.h > 9 && dr() < 0.6) {
      const [tx2, tz2] = spot(2.4);
      for (const [lx, lz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) M.add("tank-legs", mat("#55595e"), cylGeo(0.05, 0.05, 1.2, tx2 + lx, b.h + 0.6, tz2 + lz, 5), false);
      M.add("tank", mat("#9b6b4a", { flat: true }), cylGeo(0.85, 0.85, 1.6, tx2, b.h + 2.0, tz2, 12));
      M.add("tank-top", mat("#6b4f3a", { flat: true }), new THREE.ConeGeometry(0.95, 0.6, 12).translate(tx2, b.h + 3.1, tz2));
    }
  }

  // door
  const doorOff = b.doorOffset ?? 0;
  const dx = b.x + n[0] * halfDepth + t[0] * doorOff, dz = b.z + n[1] * halfDepth + t[1] * doorOff;
  const doorW = b.doorWidth ?? (b.style === "terminal" || b.style === "station" || b.style === "museum" || b.style === "hotel" ? 3.4 : 1.8);
  const rotY = Math.atan2(n[0], n[1]);
  const doorMat = library ? mat("#845638") : b.style === "house" ? mat(b.trim === "#ffffff" ? "#8a5a44" : b.trim!) : darkGlass;
  M.add(`door-${key}`, doorMat, boxGeo(doorW, 2.5, 0.15, 0, 1.25, 0, 0).rotateY(rotY).translate(dx + n[0] * 0.05, 0, dz + n[1] * 0.05));
  M.add(`trim-${b.trim}`, trimMat, boxGeo(doorW + 0.4, 0.25, 0.25, 0, 2.62, 0).rotateY(rotY).translate(dx + n[0] * 0.08, 0, dz + n[1] * 0.08));
  const atDoor = (g: THREE.BufferGeometry) => g.rotateY(rotY).translate(dx + n[0] * DOOR_TRIM_OFFSET, 0, dz + n[1] * DOOR_TRIM_OFFSET);
  const inlay = (g: THREE.BufferGeometry, color: string) =>
    M.addVisual("frontage-inlay", mat(color), atDoor(g), false);
  if (b.id === "police") finishPoliceEntry(M, dx, dz, rotY, doorW);
  if (b.id === "salon" && !STYLED) finishSalonFront(M, dx, dz, rotY, b.w, doorW);
  for (const sd of [-1, 1]) M.add(`trim-${b.trim}`, trimMat, atDoor(boxGeo(0.14, 2.5, 0.22, sd * (doorW / 2 + 0.07), 1.25, 0)), false);
  if (b.style === "house") M.add("door-handle", mat("#c9a54a"), atDoor(boxGeo(0.07, 0.07, 0.1, doorW * 0.36, 1.05, 0.06)), false);
  else if (MAPLE_BLOCKS && (b.style === "terminal" || b.style === "hotel")) {
    const hotel = b.style === "hotel";
    for (const side of [-1, 1]) {
      inlay(new THREE.PlaneGeometry(doorW / 2 - 0.16, 2.26).translate(side * doorW / 4, 1.26, 0.050),
        hotel ? "#819ca9" : "#aacdde");
      inlay(new THREE.PlaneGeometry(hotel ? 0.07 : 0.56, hotel ? 0.44 : 0.072)
        .translate(side * (hotel ? 0.17 : doorW / 4), 1.08, 0.057), hotel ? "#bc9760" : "#546e7d");
    }
    inlay(new THREE.PlaneGeometry(0.08, 2.45).translate(0, 1.25, 0.052), hotel ? "#4f353a" : "#6a8394");
    if (hotel) inlay(new THREE.PlaneGeometry(doorW + 0.38, 0.22).translate(0, 2.62, 0.127), "#e9d7b4");
  } else if (MAPLE_BLOCKS && b.style === "office") {
    const underside = 2.915, threshold = 0.01;
    for (const side of [-1, 1]) inlay(boxGeo(0.25, underside - threshold, 0.20,
      side * (doorW / 2 + 0.125), (underside + threshold) / 2, 0.05), "#d9ccae");
    inlay(boxGeo(doorW + 0.50 + 0.24, 0.17, 0.20, 0, underside + 0.085, 0.05), "#d9ccae");
    inlay(new THREE.PlaneGeometry(doorW, underside - 2.5).translate(0, (underside + 2.5) / 2, 0.151), "#91b1bd");
    inlay(boxGeo(0.06, 0.52, 0.08, 0, 1.13, 0.075), "#bac3c5");
  } else M.add("door-handle", mat("#c9ced3"), atDoor(boxGeo(doorW * 0.7, 0.06, 0.08, 0, 1.05, 0.08)), false);
  if (b.style !== "terminal" && b.style !== "station") {
    M.add("wall-lamp", mat("#3a3d42"), atDoor(boxGeo(0.2, 0.3, 0.16, doorW / 2 + 0.5, 2.25, 0.06)), false);
    M.add("lamp-warm", mat("#ffe6b0", { emissive: "#9c7a2a" }), atDoor(boxGeo(0.14, 0.2, 0.06, doorW / 2 + 0.5, 2.25, 0.14)), false);
  }
  if (library) {
    // A suspended navy lintel and a little brass open book inlaid in the walnut door.
    const detail = (g: THREE.BufferGeometry, color: string) => details.push([atDoor(g), color]);
    detail(boxGeo(8.25, 0.72, 0.98, 0, 3.26, 0.44), "#223b52");
    detail(boxGeo(8.38, 0.09, 1.06, 0, 3.65, 0.44), "#354b57");
    detail(boxGeo(8.21, 0.035, 0.06, 0, 2.95, 0.92), "#c9a45c");
    for (const side of [-1, 1]) {
      detail(boxGeo(0.14, 0.32, 0.67, side * 3.38, 2.78, 0.27), "#70523d");
      for (const y of [1.47, 1.78])
        detail(boxGeo(0.24, 0.028, 0.022, 0, 0, 0).rotateZ(side * 0.19).translate(side * 0.12, y, 0.125), "#e0bf7a");
      detail(boxGeo(0.028, 0.33, 0.022, side * 0.24, 1.646, 0.125), "#e0bf7a");
    }
    detail(boxGeo(0.029, 0.33, 0.022, 0, 1.6, 0.125), "#e0bf7a");
    // A 2.8 × 1.5 m divided fanlight, centred at 4.9 m. It shares the town's vertex-colour detail batch.
    // Its painted glass and slender cream muntins echo the reading room's back-wall sashes.
    detail(boxGeo(2.8, 0.9, 0.09, 0, 4.6, 0.09), "#223b52");
    detail(new THREE.CircleGeometry(1, 20, 0, Math.PI).scale(1.4, 0.6, 1).translate(0, 5.05, 0.14), "#223b52");
    detail(new THREE.CircleGeometry(1, 20, 0, Math.PI).scale(1.29, 0.49, 1).translate(0, 5.05, 0.151), "#c2d5cc");
    for (const side of [-1, 1]) {
      detail(boxGeo(1.22, 0.73, 0.018, side * 0.665, 4.6, 0.145), "#c2d5cc");
      detail(boxGeo(1.22, 0.2, 0.012, side * 0.665, 4.335, 0.16), "#95b2ad");
      detail(boxGeo(1.22, 0.035, 0.028, side * 0.665, 4.62, 0.172), "#ebdec5");
      detail(boxGeo(0.035, 0.73, 0.028, side * 0.665, 4.6, 0.172), "#ebdec5");
    }
    for (const angle of [Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) {
      const x = 1.29 * Math.cos(angle), y = 0.49 * Math.sin(angle);
      detail(boxGeo(0.035, Math.hypot(x, y), 0.025, 0, 0, 0).rotateZ(-Math.atan2(x, y))
        .translate(x / 2, 5.05 + y / 2, 0.175), "#ebdec5");
    }
    detail(boxGeo(0.065, 0.9, 0.065, 0, 4.6, 0.15), "#223b52");
    detail(boxGeo(2.8, 0.065, 0.09, 0, 5.05, 0.16), "#223b52");
    detail(boxGeo(2.8, 0.09, 0.18, 0, 4.195, 0.15), "#bc9757");
  }
  if (b.loc) {
    const out = 2.2;
    doors.push({ loc: b.loc, bid: b.id, x: dx, z: dz, face: b.face, name: b.sign || LOCATIONS[b.loc]?.name || b.loc, outX: dx + n[0] * out, outZ: dz + n[1] * out, rot: Math.atan2(n[0], n[1]) });
    if (poolHall) {
      M.add("pool-hall-path", mat("#c9b89a"), boxGeo(2.3, 0.025, 2.24, 0, 0.013, 0)
        .rotateY(rotY).translate(dx + n[0] * 1.12, 0, dz + n[1] * 1.12), false);
      finishPoolHallDoor(M, dx, dz, rotY, doorW);
    }
    // welcome mat
    M.add("mat", mat("#7a4b36"), boxGeo(doorW + 0.4, 0.04, 1.1, 0, 0.02, 0).rotateY(rotY).translate(dx + n[0] * 0.7, 0, dz + n[1] * 0.7), false);
  }

  // windows on every facade
  const floors = Math.max(1, Math.floor((b.h - 1) / 3.2));
  let displayN = 0;
  const facades: [number, number][] = [[0, -1], [0, 1], [1, 0], [-1, 0]];
  for (const [fx, fz] of facades) {
    const along = fx === 0 ? b.w : b.d;
    const hd = fx === 0 ? b.d / 2 : b.w / 2;
    const isFront = fx === n[0] && fz === n[1];
    const tx = -fz, tz = fx;
    const rot = Math.atan2(fx, fz);
    const spacing = b.style === "office" || b.style === "terminal" ? 2.2 : 3;
    const count = Math.max(1, Math.floor((along - 2) / spacing));
    for (let f = 0; f < floors; f++) {
      const y = 1.9 + f * 3.2 + (b.style === "house" && f === 0 ? -0.1 : 0);
      if (y + 1 > b.h - 0.4) break;
      for (let i = 0; i < count; i++) {
        const o = -along / 2 + 1 + spacing / 2 + i * ((along - 2) / count);
        if (isFront && f === 0 && Math.abs(o - doorOff) < doorW / 2 + 1.1) continue;
        // the warehouse's loading door (warehouseExtras) takes the front wall's ground floor north of the entrance
        if (b.style === "warehouse" && isFront && f === 0 && Math.abs(o - WAREHOUSE_LOADING_U) < 2.4) continue;
        // …and the sign the middle of the first floor
        if (b.style === "warehouse" && isFront && f === 1 && Math.abs(o - doorOff) < 3) continue;
        const wx = b.x + fx * (hd + 0.04) + tx * o, wz = b.z + fz * (hd + 0.04) + tz * o;
        if (b.style === "warehouse") {
          // tall steel-framed factory windows: a grid of small panes
          const ww = 2, wh = 1.8;
          M.add("glass", glassMat, boxGeo(ww, wh, 0.08, 0, 0, 0).rotateY(rot).translate(wx, y + 0.1, wz));
          const steel = mat("#2f3a40");
          // Leave the steel ends inside the pane perimeter so their end faces clear the glass edges.
          for (const k of [-1, 0, 1]) M.add("window-steel", steel, boxGeo(0.06, wh - 0.012, 0.12, k * ww / 3, 0, 0).rotateY(rot).translate(wx, y + 0.1, wz), false);
          for (const k of [-1, 1]) M.add("window-steel", steel, boxGeo(ww - 0.012, 0.06, 0.12, 0, k * wh / 6, 0).rotateY(rot).translate(wx, y + 0.1, wz), false);
          M.add("sill-warehouse", mat("#d9cbb4"), boxGeo(ww + 0.25, 0.14, 0.18, 0, 0, 0).rotateY(rot).translate(wx, y + 0.1 - wh / 2 - 0.06, wz));
          continue;
        }
        const bigShop = isFront && f === 0 && (b.style === "shop" || b.style === "restaurant");
        const ww = b.style === "office" || b.style === "terminal" ? spacing - 0.3 : bigShop ? Math.min(2.6, spacing - 0.3) : 1.3;
        const wh = b.style === "office" || b.style === "terminal" ? 2.6 : bigShop ? 2.2 : 1.5;
        // a shop window clear of the door's frame (and of the lamp on its other side) stands out from the wall with the
        // shop's goods in it
        const fromDoor = o - doorOff;
        if (bigShop && !STYLED && GOODS[b.id] && Math.abs(fromDoor) > doorW / 2 + ww / 2 + (fromDoor > 0 ? 0.25 : 0.72)) {
          shopWindow(b, M, col, fx, fz, hd, o, ww, wh, y - 0.35 - wh / 2, trimMat, frameMat, displayN++);
          continue;
        }
        M.add("glass", b.style === "office" ? darkGlass : glassMat, boxGeo(ww, wh, 0.08, 0, 0, 0).rotateY(rot).translate(wx, y - (bigShop ? 0.35 : 0), wz));
        if (MAPLE_BLOCKS && isFront && f === 0 && (b.id === "salon" || poolHall)) {
          const atPane = (g: THREE.BufferGeometry, color: string) => M.addVisual("frontage-inlay", mat(color),
            g.rotateY(rot).translate(wx, y - 0.35, wz), false);
          if (b.id === "salon") {
            atPane(new THREE.CircleGeometry(1, 12).scale(0.48, 0.5, 1).translate(-0.24, 0.42, 0.046), "#76455c");
            atPane(new THREE.CircleGeometry(1, 12).scale(0.40, 0.42, 1).translate(-0.24, 0.42, 0.048), "#dfdaca");
            atPane(outlineFace([[-0.02, -0.25], [-0.08, 0.23], [0.04, 0.37], [0.44, 0.37], [0.57, 0.22], [0.51, -0.25]], 0.052), "#a86075");
            atPane(new THREE.PlaneGeometry(0.64, 0.15).translate(0.24, -0.29, 0.055), "#76455c");
            atPane(new THREE.PlaneGeometry(0.12, 0.38).translate(0.24, -0.55, 0.054), "#556573");
            atPane(new THREE.PlaneGeometry(0.39, 0.075).translate(0.24, -0.74, 0.054), "#556573");
          } else {
            const triangle = [[-0.59, -0.32], [0.59, -0.32], [0, 0.65]];
            atPane(outlineFace(triangle, 0.049), "#c29a64");
            atPane(outlineFace([[-0.47, -0.25], [0.47, -0.25], [0, 0.53]], 0.051), "#406c58");
            for (const [u, v, color] of [[0, 0.20, "#efe4c6"], [-0.18, -0.07, "#d5a04d"], [0.18, -0.07, "#85394a"]] as const)
              atPane(new THREE.CircleGeometry(0.153, 8).translate(u, v, 0.053), color);
          }
        }
        // Clipped evergreens in the hall's window boxes use the same street batches as its sill.
        if (townHall && isFront && f === 0) {
          const sill = (geo: THREE.BufferGeometry) => geo.rotateY(rot).translate(wx, y - wh / 2 - .18, wz);
          M.add("hall-window-box", mat("#8c6a48"), sill(boxGeo(ww + .18, .22, .30, 0, 0, .13)), false);
          M.add("hall-window-foliage", mat("#577257"), sill(new THREE.IcosahedronGeometry(1, 0)
            .scale(ww * .55, .17, .19).translate(0, .16, .13)), false);
        } else if (b.style === "house" && isFront && f === 0 && !STYLED) {
          const at = (g: THREE.BufferGeometry) => g.rotateY(rot).translate(wx, 0, wz);
          details.push([at(new THREE.BoxGeometry(ww + 0.14, 0.22, 0.26).translate(0, y - wh / 2 - 0.2, 0.15)), "#7a4b36"]);
          for (let k = 0; k < 6; k++) {
            const fx = -ww / 2 + 0.12 + k * ((ww - 0.24) / 5);
            details.push([at(new THREE.IcosahedronGeometry(0.11, 0).translate(fx, y - wh / 2 - 0.04, 0.16)), "#4c8c3c"]);
            details.push([at(new THREE.SphereGeometry(0.06, 6, 5).translate(fx + 0.03, y - wh / 2 + 0.04, 0.2)), ["#e84a5f", "#ffd166", "#f28fad", "#ffffff"][k % 4]]);
          }
        }
        if (b.style !== "office" && b.style !== "terminal") {
          const cy = y - (bigShop ? 0.35 : 0);
          M.add(`trim-${b.trim}`, trimMat, boxGeo(ww + 0.25, 0.14, 0.16, 0, 0, 0).rotateY(rot).translate(wx, cy - wh / 2 - 0.05, wz));
          // a painted frame round the glass, and the window's cross (a shop window keeps one big pane): flat strips
          // just in front of the glass (two triangles each; a town has hundreds of windows)
          const fr = (w: number, h: number, ox: number, oy: number) => M.add("window-frame", frameMat, new THREE.PlaneGeometry(w, h).translate(ox, oy, 0.05).rotateY(rot).translate(wx, cy, wz), false);
          fr(ww + 0.14, 0.09, 0, wh / 2 + 0.02);
          for (const s of [-1, 1]) fr(0.08, wh + 0.06, s * (ww / 2 + 0.02), 0);
          if (!bigShop) { fr(0.05, wh, 0, 0); fr(ww, 0.05, 0, wh * 0.12); }
        }
      }
    }
  }

  // awning over the entrance (narrower over an off-centre door, so it stays on the facade)
  if (b.awning) {
    const aw = Math.min(halfWidth * 2 - 1 - 2 * Math.abs(doorOff), b.style === "hotel" ? 7 : 9);
    const depth = poolHall ? 1.18 : 1.8;
    const ay = poolHall ? 3.08 : 3.15;
    const g = boxGeo(aw, 0.14, depth, 0, 0, 0);
    g.rotateX(0.32);
    g.rotateY(rotY);
    g.translate(dx + n[0] * depth / 2, ay, dz + n[1] * depth / 2);
    M.add(`awning-${b.awning}`, mat(b.awning), g);
    // stripes
    for (let i = -aw / 2 + 0.4; i < aw / 2; i += 0.9) {
      const s = boxGeo(0.42, 0.02, depth + 0.02, i, 0.08, 0);
      s.rotateX(0.32); s.rotateY(rotY); s.translate(dx + n[0] * depth / 2, ay, dz + n[1] * depth / 2);
      M.add("awning-stripe", mat("#fff8ec"), s, false);
    }
  }

  // sign
  // (its size, for what stands in front of the facade: nothing may cover its words, docs/SIGNS.md)
  let signW = 0, signH = 0, signY = 0;
  if (townHall) {
    townHallLintel(M, atDoor);
    signW = 5.1; signH = 1.07; signY = 4.25;
  } else if (b.sign) {
    const fascia = MAPLE_BLOCKS && b.style === "terminal";
    const police = MAPLE_BLOCKS && b.id === "police";
    const bank = MAPLE_BLOCKS && b.id === "bank";
    const sw = fascia ? 10 : police ? 6 : library ? 7.8 : poolHall ? 7.2 : Math.min(halfWidth * 2 - 1.5, Math.max(5, b.sign.length * 0.55));
    const tex = library ? textTexture(b.sign, { bg: "#223b52", fg: "#f2dba7", font: "Georgia, serif", w: 384, h: 30 })
      : textTexture(b.sign, { bg: fascia ? "#f4f6f8" : "#fffaf0", fg: fascia ? "#244d72" : signInk(b),
        border: fascia ? undefined : b.trim, w: 768, h: police ? 133 : 160 });
    if (fascia || police) {
      const brush = tex.image.getContext("2d") as CanvasRenderingContext2D;
      brush.fillStyle = fascia ? "#f4f6f8" : "#fffaf0";
      if (fascia) brush.fillRect(0, 0, 768, 160);
      else brush.fillRect(11, 11, 746, 111);
      if (police) {
        for (const [size, color] of [[1, "#2a3f66"], [0.69, "#c3a25a"]] as const) {
          brush.fillStyle = color;
          brush.beginPath();
          [[-33, -31], [33, -31], [29, 11], [0, 37], [-29, 11]].forEach(([x, y], i) => {
            if (i === 0) brush.moveTo(147 + x * size, 65 + y * size);
            else brush.lineTo(147 + x * size, 65 + y * size);
          });
          brush.closePath(); brush.fill();
        }
      }
      brush.fillStyle = fascia ? "#244d72" : "#2a3f66";
      brush.font = `800 ${fascia ? 108 : 69}px Nunito, Arial`;
      brush.textAlign = "center"; brush.textBaseline = "middle";
      brush.fillText(b.sign, police ? 433 : 384, police ? 66.5 : 80, fascia ? 698 : 440);
    }
    const sh = fascia ? TERMINAL_FASCIA_HEIGHT : sw * tex.image.height / tex.image.width;
    const sign = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>(
      new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    let sy = b.style === "house" ? 0 : b.style === "hotel" || b.style === "office" || b.style === "apartments" ? Math.min(b.h - 1.5, 8.2) : Math.min(b.h - 1.1, 4.8);
    if (library) sy = 3.26;
    if (poolHall) sy = 4.29;
    if (b.id === "post") sy = 6.25; // Clear the pennants on the approach from the square.
    if (bank) sy = BANK_ENTABLATURE.y + BANK_ENTABLATURE.height / 2 + 0.15 + sh / 2;
    // the terminal's name above its canopy (under it, the canopy hid it from the street)
    if (b.style === "terminal") sy = fascia ? TERMINAL_CANOPY_TOP + sh / 2
      : Math.min(b.h - 0.4 - sw * 80 / 768, TERMINAL_CANOPY_TOP + 0.25 + sw * 80 / 768);
    signW = sw; signH = sh; signY = sy;
    // centred on the facade (the same place as the door, unless the door is off-centre); the museum's on the frieze
    // over its columns (behind them, the columns cut its words)
    const clearance = signFaceClearance(sw);
    const out = fascia ? TERMINAL_CANOPY_DEPTH + clearance
      : bank ? DOOR_TRIM_OFFSET + Math.max(BANK_ENTABLATURE.reveal, BANK_ENTABLATURE.offset + BANK_ENTABLATURE.depth / 2) + Math.max(0.03, clearance)
      : library ? 1.01 + clearance : b.style === "museum" ? MUSEUM_FRIEZE.out + Math.max(0.03, clearance)
      : poolHall ? 0.305 + clearance : 0.2;
    if (poolHall) M.add("pool-hall-sign-board", trimMat, boxGeo(sw + 0.08, signH + 0.08, 0.31, b.x, sy, dz + 0.15));
    if (b.style === "museum" || fascia) sign.position.set(dx + n[0] * out, fascia ? sy : MUSEUM_FRIEZE.y, dz + n[1] * out);
    else sign.position.set(dx - t[0] * doorOff + n[0] * out, sy, dz - t[1] * doorOff + n[1] * out);
    sign.rotation.y = rotY;
    if (bank) {
      sign.name = "bank-nameboard";
      cullPlanarSign(sign);
      keepSignSurface(sign, new THREE.PlaneGeometry(sw, sh).translate(0, 4.8 - sy, 0.2 - out));
    }
    if (fascia) {
      cullPlanarSign(sign);
      const oldW = Math.min(halfWidth * 2 - 1.5, Math.max(5, b.sign.length * 0.55));
      const oldH = oldW * 160 / 768, oldY = TERMINAL_CANOPY_TOP + 0.25 + oldH / 2;
      const oldSign = new THREE.PlaneGeometry(oldW, oldH).translate(0, oldY - sy, 0.2 - out);
      keepSignSurface(sign, oldSign);
      sign.name = "terminal-fascia";
    }
    if (MAPLE_BLOCKS && b.style === "hotel") {
      // Share the upper sign's texture and draw with the name on the street-facing fascia.
      const canvas = tex.image as HTMLCanvasElement, original = document.createElement("canvas");
      original.width = 768; original.height = 160;
      original.getContext("2d")!.drawImage(canvas, 0, 0);
      canvas.height = 240;
      const brush = canvas.getContext("2d")!;
      brush.drawImage(original, 0, 0);
      // A backed valance keeps mipmapped letter edges intact at street distance.
      brush.fillStyle = "#783e43"; brush.fillRect(0, 160, 768, 80);
      brush.fillStyle = "#fff1ca"; brush.font = "800 93px Nunito, Arial";
      brush.textAlign = "center"; brush.textBaseline = "middle";
      brush.fillText("Harborview", 384, 200);
      tex.needsUpdate = true;
      const upperUV = sign.geometry.getAttribute("uv");
      for (let i = 0; i < upperUV.count; i++) upperUV.setY(i, (80 + upperUV.getY(i) * 160) / 240);
      const fasciaWidth = 4.24;
      const fascia = new THREE.PlaneGeometry(fasciaWidth, 0.54).translate(-doorOff, 3.30 - sy, 4 + signFaceClearance(fasciaWidth) - out);
      const fasciaUV = fascia.getAttribute("uv");
      for (let i = 0; i < fasciaUV.count; i++) fasciaUV.setY(i, fasciaUV.getY(i) / 3);
      const lettering = mergeGeometries([sign.geometry, fascia], false)!;
      // Keep the upper plane's authored dimensions available to the sign audit.
      sign.geometry.copy(lettering);
      lettering.dispose(); fascia.dispose();
      sign.material.alphaTest = 0.5;
      sign.name = "hotel-sign";
    }
    if (b.style !== "house") { group.add(sign); signs.push(sign); }
  }

  // style extras
  if (b.style === "museum") {
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      M.add("columns", mat("#f7f3ea"), cylGeo(0.45, 0.5, 6.5, dx + t[0] * i * 2.1 + n[0] * 1.6, 3.25 + 0.6, dz + t[1] * i * 2.1 + n[1] * 1.6, 12));
      col.addCircle(dx + t[0] * i * 2.1 + n[0] * 1.6, dz + t[1] * i * 2.1 + n[1] * 1.6, 0.5);
      if (MAPLE_BLOCKS) {
        inlay(new THREE.CylinderGeometry(0.52, 0.59, 0.21, 8, 1, true).translate(i * 2.1, 0.705, 1.52), "#b7ad97");
        const cap = boxGeo(1.03, 0.19, 1.03, i * 2.1, 6.91, 1.52);
        const indices = cap.index!.array;
        cap.setIndex([...indices.slice(0, 12), ...indices.slice(18)]); // The frieze covers the upper face.
        inlay(cap, "#ede5d2");
      }
    }
    M.add("steps", mat("#e3ddd0"), boxGeo(16, 0.3, 3.4, 0, 0.15, 0).rotateY(rotY).translate(dx + n[0] * 1.7, 0, dz + n[1] * 1.7));
    M.add("steps", mat("#e3ddd0"), boxGeo(16, 0.3, 2.4, 0, 0.45, 0).rotateY(rotY).translate(dx + n[0] * 1.2, 0, dz + n[1] * 1.2));
    // the frieze over the columns, tall enough to carry the museum's name (was 0.8 m, its name behind the columns)
    const frieze = boxGeo(16, MUSEUM_FRIEZE.h, 3.6, 0, MUSEUM_FRIEZE.y, 0);
    const atFrieze = (g: THREE.BufferGeometry) => g.rotateY(rotY).translate(dx + n[0] * 1.6, 0, dz + n[1] * 1.6);
    if (MAPLE_BLOCKS) {
      const shadow = 0.15, bottom = MUSEUM_FRIEZE.y - MUSEUM_FRIEZE.h / 2;
      const stone = frieze.clone(), indices = stone.index!.array;
      stone.setIndex([...indices.slice(0, 24), ...indices.slice(30)]); // Replace the street-facing +Z face.
      const upper = new THREE.PlaneGeometry(16, MUSEUM_FRIEZE.h - shadow)
        .translate(0, MUSEUM_FRIEZE.y + shadow / 2, 1.8);
      M.replaceVisual("pediment", mat("#f7f3ea"), atFrieze(mergeGeometries([stone, upper], false)!), atFrieze(frieze));
      M.addVisual("pediment", mat("#978d79"), atFrieze(new THREE.PlaneGeometry(16, shadow)
        .translate(0, bottom + shadow / 2, 1.8)));
    } else M.add("pediment", mat("#f7f3ea"), atFrieze(frieze));
    // (the words a line each down the banner, big enough to read from the street: one line across it was too small)
    const banner = textTexture("The Colors of the Night", { bg: "#2b2d6e", fg: "#ffd166", w: 256, h: 512, lines: 4 });
    for (const s of [-1, 1]) {
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.2), new THREE.MeshBasicMaterial({ map: banner }));
      // (hung clear of the upper windows' sills, which crossed its words)
      bm.position.set(dx + t[0] * s * 9.5 + n[0] * 0.2, 5.2, dz + t[1] * s * 9.5 + n[1] * 0.2);
      bm.rotation.y = rotY;
      group.add(bm);
    }
  }
  if (b.style === "hotel") {
    const atCanopy = (g: THREE.BufferGeometry) => g.rotateY(rotY).translate(dx + n[0] * 2, 0, dz + n[1] * 2);
    if (MAPLE_BLOCKS) {
      M.add("hotel-canopy", mat("#823d43"), atCanopy(boxGeo(7.96, 0.21, 3.96, 0, 3.47, 0)));
      M.add("hotel-canopy-edge", mat("#ead8b5"), atCanopy(chamferBox(8, 0.13, 4, 0.04).translate(0, 3.31, 0)));
      M.add("hotel-canopy-soffit", mat("#50363a"), atCanopy(boxGeo(7.86, 0.07, 3.86, 0, 3.264, 0)));
      // Warmth from the doorway across the recessed underside.
      M.add("hotel-canopy-reflection", mat("#aa8153"), atCanopy(new THREE.PlaneGeometry(3.8, 2.4)
        .rotateX(Math.PI / 2).translate(0, 3.225, -0.64)));
    } else {
      M.add("canopy", mat("#8a2f3b"), atCanopy(boxGeo(8, 0.35, 4, 0, 3.4, 0)));
    }
    for (const s of [-1, 1]) {
      const px = dx + t[0] * s * 3.7 + n[0] * 3.8, pz = dz + t[1] * s * 3.7 + n[1] * 3.8;
      const radius = MAPLE_BLOCKS ? 0.065 : 0.08;
      M.add("canopy-post", mat(MAPLE_BLOCKS ? "#70584a" : "#c8a86a"), cylGeo(radius, radius, 3.4, px, 1.7, pz, 6));
      if (MAPLE_BLOCKS) M.add("hotel-canopy-collar", mat("#bd9860"), cylGeo(0.08, 0.08, 0.25, px, 3.11, pz, 6));
      col.addCircle(dx + t[0] * s * 3.7 + n[0] * 3.8, dz + t[1] * s * 3.7 + n[1] * 3.8, 0.15);
      // flags
      M.add("flagpole", mat("#dddddd"), cylGeo(0.06, 0.06, 9, dx + t[0] * s * 7 + n[0] * 0.8, 9.5, dz + t[1] * s * 7 + n[1] * 0.8, 6));
      col.addCircle(dx + t[0] * s * 7 + n[0] * 0.8, dz + t[1] * s * 7 + n[1] * 0.8, 0.12);
      const flag = (angle: number) => boxGeo(1.6, 1, 0.04, 0, 0, 0).rotateY(rotY + angle)
        .translate(dx + t[0] * (s * 7 + 0.8) + n[0] * 0.8, 13.4, dz + t[1] * (s * 7 + 0.8) + n[1] * 0.8);
      const cloth = mat(s < 0 ? "#b22234" : "#3c3b6e");
      if (MAPLE_BLOCKS) M.replaceVisual("flag", cloth, flag(0), flag(Math.PI / 2));
      else M.add("flag", cloth, flag(Math.PI / 2));
      if (MAPLE_BLOCKS) inlay(boxGeo(0.19, 0.18, 0.77, s * 7, 5.14, 0.35), "#9c7650");
    }
  }
  if (b.style === "station") {
    const clock = textTexture("🕒", { bg: "#fffaf0", fg: "#7a2e2e", w: 128, h: 128 });
    if (MAPLE_BLOCKS) {
      const brush = clock.image.getContext("2d") as CanvasRenderingContext2D;
      brush.fillStyle = "#682f32"; brush.fillRect(0, 0, 128, 128);
      brush.fillStyle = "#f3ead6"; brush.beginPath(); brush.arc(64, 64, 55, 0, Math.PI * 2); brush.fill();
      brush.fillStyle = "#682f32";
      brush.fillRect(61, 14, 6, 12); brush.fillRect(61, 102, 6, 12);
      brush.fillRect(14, 61, 12, 6); brush.fillRect(102, 61, 12, 6);
      brush.fillRect(61, 30, 6, 37); brush.fillRect(60, 60, 27, 8);
      for (const side of [-1, 1]) {
        for (const face of [-1, 1]) inlay(outlineFace([[-face * 0.09, 2.87], [-face * 1.67, 3.35], [-face * 0.09, 3.35]], 0)
          .rotateY(face * Math.PI / 2).translate(side * 4.8 + face * 0.078, 0, 0), "#633c36");
        inlay(new THREE.PlaneGeometry(0.156, Math.hypot(1.58, 0.48))
          .rotateX(Math.atan2(1.58, 0.48)).translate(side * 4.8, 3.11, 0.88), "#633c36");
      }
    }
    const cm = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), new THREE.MeshBasicMaterial({ map: clock }));
    cm.position.set(dx + n[0] * 0.12, 7.4, dz + n[1] * 0.12);
    cm.rotation.y = rotY;
    group.add(cm);
    M.add("canopy", mat("#7a2e2e"), boxGeo(12, 0.3, 3.2, 0, 3.5, 0).rotateY(rotY).translate(dx + n[0] * 1.6, 0, dz + n[1] * 1.6));
  }
  if (b.style === "terminal") {
    M.add("terminal-canopy", mat("#f4f6f8"), boxGeo(TERMINAL_CANOPY_DEPTH, 0.4, 20, dx - TERMINAL_CANOPY_DEPTH / 2, TERMINAL_CANOPY_TOP - 0.2, dz));
    if (MAPLE_BLOCKS) inlay(boxGeo(10, TERMINAL_FASCIA_HEIGHT + 0.08, 0.24, 0,
      TERMINAL_CANOPY_TOP + TERMINAL_FASCIA_HEIGHT / 2 - 0.04, TERMINAL_CANOPY_DEPTH - 0.20), "#f4f6f8");
    for (const oz of [-9, -3, 3, 9]) {
      const x = dx - 7.5, z = dz + oz;
      M.add("canopy-post", mat("#b8c2cc"), cylGeo(0.15, 0.15, 5.4, x, 2.7, z, 8));
      col.addCircle(x, z, 0.2);
      if (MAPLE_BLOCKS && oz > 0) {
        M.addVisual("pickup-post-inlay", mat("#2b5d8a"), new THREE.CylinderGeometry(0.152, 0.152, 0.65, 8, 1, true)
          .translate(x, 0.325, z));
        M.addVisual("pickup-post-inlay", mat("#ecd6ab"), new THREE.CylinderGeometry(0.154, 0.154, 0.12, 8, 1, true)
          .translate(x, 0.71, z));
      }
    }
    // control tower
    M.add("tower", mat("#dde6ee"), cylGeo(1.6, 2, 24, b.x + 12, 12, b.z + 16, 12));
    M.add("tower-top", darkGlass, cylGeo(3, 2.4, 3, b.x + 12, 25.5, b.z + 16, 12));
    M.add("tower-cap", mat("#2b5d8a"), cylGeo(3.3, 3.3, 0.5, b.x + 12, 27.2, b.z + 16, 12));
    // Park south of the extended Oak Avenue, with room for the wing and the exit sign.
    const planeZ = 60;
    buildPlane(M, 176, planeZ);
    col.addBox(176, planeZ, 22, 2.8);
  }
  if (b.style === "apartments") {
    for (let f = 1; f < 5; f++) for (const o of [-7, 0, 7]) {
      // (none across the building's name: the balconies and their rails covered its words)
      if (signW && Math.abs(o) - 1.6 < signW / 2 && f * 3.2 + 0.5 < signY + signH / 2 && f * 3.2 + 1.6 > signY - signH / 2) continue;
      M.add("balcony", mat("#f3e9dc"), boxGeo(3.2, 0.2, 1.2, b.x + o, f * 3.2 + 0.6, b.z - b.d / 2 - 0.55));
      const x = b.x + o, y = f * 3.2 + 1.1, z = b.z - b.d / 2 - 1.12;
      const original = boxGeo(3.2, 0.9, 0.06, x, y, z);
      if (!MAPLE_BLOCKS) M.add("balcony-rail", mat("#3b3b3b"), original);
      else {
        const rail = mat("#494a43");
        M.replaceVisual("balcony-rail", rail, boxGeo(3.2, 0.13, 0.06, x, y + 0.385, z), original);
        const face = (w: number, h: number, px: number, py: number, side: number) => M.addVisual("frontage-inlay",
          rail, new THREE.PlaneGeometry(w, h).rotateY(side < 0 ? Math.PI : 0).translate(px, py, z + side * 0.03), false);
        for (const side of [-1, 1]) {
          face(3.2, 0.11, x, y - 0.395, side);
          if (side < 0) for (const u of [-1.5, 0, 1.5]) face(0.14, 0.66, x + u, y - 0.01, side);
        }
        M.addVisual("frontage-inlay", rail, new THREE.PlaneGeometry(3.2, 0.06).rotateX(-Math.PI / 2)
          .translate(x, y - 0.34, z), false);
        M.addVisual("frontage-inlay", mat("#aa977d"), new THREE.PlaneGeometry(3.2, 0.085).rotateY(Math.PI)
          .translate(x, y - 0.5575, z - 0.031), false);
        if (o !== 0) {
          const end = x + Math.sign(o) * 1.56;
          for (const side of [-1, 1]) M.addVisual("frontage-inlay", rail, new THREE.PlaneGeometry(1.12, 0.13)
            .rotateY(side * Math.PI / 2).translate(end + side * 0.03, y + 0.385, z + 0.59), false);
          M.addVisual("frontage-inlay", rail, new THREE.PlaneGeometry(0.12, 0.65)
            .rotateY(Math.sign(o) * Math.PI / 2).translate(end + Math.sign(o) * 0.03, y - 0.005, z + 0.75), false);
          M.addVisual("frontage-inlay", mat("#aa977d"), new THREE.PlaneGeometry(1.2, 0.085)
            .rotateY(Math.sign(o) * Math.PI / 2).translate(x + Math.sign(o) * 1.601, y - 0.5575, z + 0.57), false);
        }
      }
    }
  }
  if (b.style === "house") {
    // porch
    M.add("porch", mat("#e8e2d6"), boxGeo(6, townHall ? 0.02 : 0.35, 2.6, 0, townHall ? 0.01 : 0.17, 0).rotateY(rotY).translate(dx + n[0] * 1.3, 0, dz + n[1] * 1.3));
    M.add("porch-roof", mat(b.roofColor ?? "#6b4f3a"), boxGeo(6.4, 0.2, 2.8, 0, 3.1, 0).rotateY(rotY).translate(dx + n[0] * 1.3, 0, dz + n[1] * 1.3));
    for (const s of [-1, 1]) M.add("porch-post", mat("#ffffff"), cylGeo(0.1, 0.1, 2.8, dx + t[0] * s * 2.8 + n[0] * 2.5, 1.55, dz + t[1] * s * 2.8 + n[1] * 2.5, 6));
    for (const s of [-1, 1]) col.addCircle(dx + t[0] * s * 2.8 + n[0] * 2.5, dz + t[1] * s * 2.8 + n[1] * 2.5, 0.14);
    M.add("chimney", mat("#9a5b46"), boxGeo(1, 3, 1, b.x + b.w * 0.28, b.h + 1.8, b.z + 1.5));
    if (MAPLE_BLOCKS && b.id === "dan") {
      inlay(boxGeo(1.8, 1.0, 0.12, 0, 4.86, 0.02), "#eee3cd");
      for (const side of [-1, 1]) {
        inlay(new THREE.PlaneGeometry(0.75, 0.80).translate(side * 0.42, 4.86, 0.082), "#86a8ac");
        inlay(new THREE.PlaneGeometry(0.75, 0.048).translate(side * 0.42, 4.94, 0.085), "#eee3cd");
      }
      inlay(boxGeo(1.92, 0.13, 0.20, 0, 4.35, 0.05), "#784736");
    }
    // mailbox
    M.add("mailbox-post", mat("#6b4f3a"), boxGeo(0.12, 1.1, 0.12, dx + t[0] * 4.5 + n[0] * 5, 0.55, dz + t[1] * 4.5 + n[1] * 5));
    M.add("mailbox", mat("#4a6fa5"), boxGeo(0.35, 0.3, 0.55, dx + t[0] * 4.5 + n[0] * 5, 1.2, dz + t[1] * 4.5 + n[1] * 5));
    col.addCircle(dx + t[0] * 4.5 + n[0] * 5, dz + t[1] * 4.5 + n[1] * 5, 0.22);
    // picket fence along the front
    for (let i = -b.w / 2; i <= b.w / 2; i += 0.5) {
      if (Math.abs(i) < 1.4) continue;
      M.add("fence", mat("#ffffff"), boxGeo(0.1, 0.9, 0.06, dx + t[0] * i + n[0] * 5.6, 0.45, dz + t[1] * i + n[1] * 5.6));
    }
    if (!townHall && b.id !== "dan") M.add("fence", mat("#ffffff"), boxGeo(b.w, 0.1, 0.06, 0, 0.7, 0).rotateY(rotY).translate(dx + n[0] * 5.6, 0, dz + n[1] * 5.6));
    // the fence blocks on both sides of its gate
    for (const sd of [-1, 1]) {
      const len = b.w / 2 - 1.4, u = sd * (1.4 + len / 2), fx = dx + t[0] * u + n[0] * 5.6, fz = dz + t[1] * u + n[1] * 5.6;
      if (townHall || b.id === "dan") {
        const rail = boxGeo(len, 0.1, 0.06, 0, 0.7, 0).rotateY(rotY).translate(fx, 0, fz);
        if (b.id === "dan" && sd === -1) M.replaceVisual("fence", mat("#ffffff"), rail,
          boxGeo(b.w, 0.1, 0.06, 0, 0.7, 0).rotateY(rotY).translate(dx + n[0] * 5.6, 0, dz + n[1] * 5.6));
        else if (b.id === "dan") M.addVisual("fence", mat("#ffffff"), rail);
        else M.add("fence", mat("#ffffff"), rail);
      }
      col.addBox(fx, fz, Math.abs(t[0]) * len + Math.abs(n[0]) * 0.16, Math.abs(t[1]) * len + Math.abs(n[1]) * 0.16);
    }
  }
  if (b.style === "office") {
    for (let f = 1; f <= 6; f++) M.add("office-band", mat("#34495e"), boxGeo(b.w + 0.2, 0.25, b.d + 0.2, b.x, f * 3.2 + 0.5, b.z));
  }
  if (b.style === "restaurant" && b.id === "trattoria") {
    for (const s of [-1, 1]) {
      M.add("planter", mat("#8a5a3c"), boxGeo(1.6, 0.6, 0.6, dx + t[0] * s * 4.5 + n[0] * 1.2, 0.3, dz + t[1] * s * 4.5 + n[1] * 1.2));
      M.add("plants", mat("#4c8c3c", { flat: true }), new THREE.IcosahedronGeometry(0.55, 0).translate(dx + t[0] * s * 4.5 + n[0] * 1.2, 0.9, dz + t[1] * s * 4.5 + n[1] * 1.2));
      col.addBox(dx + t[0] * s * 4.5 + n[0] * 1.2, dz + t[1] * s * 4.5 + n[1] * 1.2, Math.abs(t[0]) * 1.7 + Math.abs(n[0]) * 0.7, Math.abs(t[1]) * 1.7 + Math.abs(n[1]) * 0.7);
    }
    for (const s of [-1, 1]) cafeTable(M, col, dx + t[0] * s * 3 + n[0] * 3.2, dz + t[1] * s * 3 + n[1] * 3.2, "#2e6b3a");
  }
  if (b.id === "cafe") {
    for (const s of [-1, 1]) cafeTable(M, col, dx + t[0] * s * 3.4 + n[0] * 3.2, dz + t[1] * s * 3.4 + n[1] * 3.2, "#e8743b");
    const boardX = dx + t[0] * 1.8 + n[0] * 1.6, boardZ = dz + t[1] * 1.8 + n[1] * 1.6;
    cafeChalkboard(M, boardX, boardZ, rotY);
    col.addBox(boardX, boardZ, Math.abs(t[0]) * 0.9 + Math.abs(n[0]) * 0.45, Math.abs(t[1]) * 0.9 + Math.abs(n[1]) * 0.45);
  }
  if (b.id === "bank") {
    // the columns either side of the door, outside the bank's name (at 2.2 m they stood in front of its first and last
    // letters); the ATM next to the door, beyond them
    const cu = Math.max(2.2, signW / 2 + 0.75), au = Math.max(4, cu + 1.25);
    M.add("atm", mat("#34495e"), boxGeo(1, 2, 0.5, 0, 1, 0).rotateY(rotY).translate(dx + t[0] * au + n[0] * 0.3, 0, dz + t[1] * au + n[1] * 0.3));
    M.add("atm-screen", glassMat, boxGeo(0.6, 0.45, 0.04, 0, 1.5, 0).rotateY(rotY).translate(dx + t[0] * au + n[0] * 0.57, 0, dz + t[1] * au + n[1] * 0.57));
    col.addBox(dx + t[0] * au + n[0] * 0.3, dz + t[1] * au + n[1] * 0.3, Math.abs(t[0]) * 1.05 + Math.abs(n[0]) * 0.6, Math.abs(t[1]) * 1.05 + Math.abs(n[1]) * 0.6);
    for (const s of [-1, 1]) M.add("columns", mat("#f7f3ea"), cylGeo(0.35, 0.4, 5, dx + t[0] * s * cu + n[0] * 0.6, 2.5, dz + t[1] * s * cu + n[1] * 0.6, 10));
    finishBank(M, dx, dz, rotY, b.w, doorW, cu);
    if (MAPLE_BLOCKS) {
      const { y, height, depth, offset, reveal } = BANK_ENTABLATURE;
      inlay(boxGeo(2 * cu + 0.84, height, depth, 0, y, offset), "#d8ccb2");
      inlay(new THREE.PlaneGeometry(2 * cu + 0.84, 0.08).translate(0, 5.03, reveal), "#797f74");
      inlay(new THREE.PlaneGeometry(0.87, 0.70).translate(-au, 1.5, 0.476), "#dfd4bb");
    }
  }
  if (b.id === "post") {
    finishPostOffice(M, dx, dz, rotY, b.w, doorW);
    // Place the mailbox at the west end of the frontage, clear of the SUV at the curb.
    const mailboxX = dx - t[0] * 7 + n[0] * 2;
    const mailboxZ = dz - t[1] * 7 + n[1] * 2;
    photo("mailbox", mailboxX, 1.15, mailboxZ);
    const atMailbox = (geo: THREE.BufferGeometry) => geo.rotateY(rotY).translate(mailboxX, 0, mailboxZ);
    const profile = new THREE.Shape().moveTo(0.4, 0.24).lineTo(0.4, 1.34)
      .absarc(0, 1.34, 0.4, 0, Math.PI, false).lineTo(-0.4, 0.24).closePath();
    const body = new THREE.ExtrudeGeometry(profile, { depth: 0.7, bevelEnabled: false, curveSegments: 6 });
    const blue = mat("#1f4e9c");
    M.add("mailbox-blue", blue, atMailbox(body.translate(0, 0, -0.35)));
    for (const side of [-1, 1]) {
      M.add("mailbox-blue", blue, atMailbox(boxGeo(0.13, 0.27, 0.68, side * 0.29, 0.135, 0)));
    }
    M.add("mailbox-slot", mat("#102238"), atMailbox(boxGeo(0.56, 0.1, 0.035, 0, 1.34, 0.36)));
    M.add("mailbox-lip", mat("#6496ce"), atMailbox(boxGeo(0.62, 0.055, 0.1, 0, 1.42, 0.37)));
    col.addBox(mailboxX, mailboxZ, 0.9, 0.8);
    M.add("flagpole", mat("#dddddd"), cylGeo(0.06, 0.06, 9, dx - t[0] * 6 + n[0] * 1.2, 4.5, dz - t[1] * 6 + n[1] * 1.2, 6));
    col.addCircle(dx - t[0] * 6 + n[0] * 1.2, dz - t[1] * 6 + n[1] * 1.2, 0.12);
    const flagX = dx - t[0] * 6 + n[0] * 1.2, flagZ = dz - t[1] * 6 + n[1] * 1.2;
    M.add("flag", mat("#b22234"), boxGeo(1.8, 1.1, 0.04, flagX + 0.9, 8.3, flagZ));
    if (MAPLE_BLOCKS) for (const side of [-1, 1]) {
      const paint = (w: number, h: number, x: number, y: number, off: number, color: string) => M.addVisual("flag-inlay",
        mat(color), new THREE.PlaneGeometry(w, h).rotateY(side < 0 ? Math.PI : 0).translate(flagX + x, y, flagZ + side * off), false);
      for (let i = 0; i < 4; i++) paint(1.8, 0.126, 0.9, 7.8875 + 0.275 * i, 0.021, "#f4ead5");
      paint(0.72, 0.57, 0.36, 8.565, 0.024, "#293f66");
    }
  }
  if (b.id === "market" || b.id === "clinic" || b.id === "gym") frontExtras(b.id, M, col, group, dx, dz, n, t, rotY);
  if (b.style === "warehouse") warehouseExtras(b, M, col, group, dx, dz, n, t, rotY);
}

// --------------------------------------------------------------------------- shop windows

/** The shop windows' insides and goods (merged into one vertex-coloured mesh) and their panes, gathered while the
 *  town is built. */
const displays: [THREE.BufferGeometry, THREE.ColorRepresentation][] = [];
const displayGlass: THREE.BufferGeometry[] = [];

/** The goods lit from inside the shop: some of each one's own colour glows. */
function displayMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n      totalEmissiveRadiance += vColor.rgb * 0.3;");
  };
  return m;
}
/** Shop window glass: nearly clear looking straight in, the sky in it at a slant. */
function displayGlassMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: "#e2f2f8", transparent: true, opacity: 0.16, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      float slant = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
      totalEmissiveRadiance += vec3(0.55, 0.68, 0.8) * pow(slant, 2.0) * 0.7;
      diffuseColor.a = mix(0.13, 0.72, pow(slant, 1.6));`);
  };
  return m;
}

/** A shop window that stands out half a metre from the wall: a riser under it, the shop's colour round it, a lit back
 *  wall and a display floor inside, the goods (GOODS) on show, and clear glass in front. `o` is the window's place
 *  along the facade, `y0` its sill; `k` counts the shop's display windows (they alternate what they show). */
/** The café's unlettered A-frame. The slate and chalk shapes bake with the street geometry. */
function cafeChalkboard(M: Merger, x: number, z: number, rotY: number) {
  const place = (geo: THREE.BufferGeometry) => geo.translate(0, 0.55, 0).rotateX(0.2).rotateY(rotY).translate(x, 0, z);
  const slateWidth = 0.70;
  M.add("board", mat("#65432f"), place(boxGeo(0.8, 1, 0.1, 0, 0, 0)));
  M.addVisual("cafe-chalk-slate", mat("#233440"), place(new THREE.PlaneGeometry(slateWidth, 0.87).translate(0, 0, 0.051)));

  const cup = new THREE.Shape().moveTo(0, -26).lineTo(40, -26)
    .quadraticCurveTo(38, -55, 20, -55).quadraticCurveTo(2, -55, 0, -26).closePath();
  cup.holes.push(new THREE.Path().moveTo(4, -30).lineTo(36, -30)
    .quadraticCurveTo(34, -51, 20, -51).quadraticCurveTo(6, -51, 4, -30).closePath());
  const handle = new THREE.Shape().moveTo(39, -28).bezierCurveTo(63, -21, 62, -49, 34, -46)
    .lineTo(36, -42).bezierCurveTo(55, -44, 57, -27, 39, -32).closePath();
  const steam = new THREE.Shape().moveTo(18, -17).bezierCurveTo(29, -9, 10, -8, 23, 0)
    .quadraticCurveTo(26, 1, 26, -3).bezierCurveTo(15, -9, 34, -10, 20, -21)
    .quadraticCurveTo(16, -22, 18, -17).closePath();
  const chalk = new THREE.ShapeGeometry([cup, handle, steam], 5);
  chalk.computeBoundingBox();
  const { min, max } = chalk.boundingBox!;
  const scale = slateWidth / (2 * (max.x - min.x));
  chalk.translate(-(min.x + max.x) / 2, -(min.y + max.y) / 2, 0).scale(scale, scale, 1).translate(0, 0, 0.052);
  M.addVisual("cafe-chalk-cup", mat("#edc66f"), place(chalk));
}

function shopWindow(b: BuildingDef, M: Merger, col: Colliders, fx: number, fz: number, hd: number, o: number, ww: number, wh: number, y0: number, trimMat: THREE.Material, frameMat: THREE.Material, k: number) {
  const D = 0.5, tx = -fz, tz = fx, rot = Math.atan2(fx, fz);
  const px = b.x + fx * hd + tx * o, pz = b.z + fz * hd + tz * o;
  const at = (g: THREE.BufferGeometry) => g.rotateY(rot).translate(px, 0, pz);
  const y1 = y0 + wh, trim = `trim-${b.trim}`;
  M.add(trim, trimMat, at(boxGeo(ww + 0.16, y0, D, 0, y0 / 2, D / 2)));
  for (const s of [-1, 1]) M.add(trim, trimMat, at(boxGeo(0.08, wh, D, s * (ww / 2 + 0.04), y0 + wh / 2, D / 2)));
  M.add(trim, trimMat, at(boxGeo(ww + 0.28, 0.16, D + 0.08, 0, y1 + 0.08, D / 2 + 0.02)));
  displayGlass.push(at(new THREE.PlaneGeometry(ww, wh).translate(0, y0 + wh / 2, D - 0.03)));
  // a painted frame round the glass
  const fr = (w: number, h: number, ox: number, oy: number) => M.add("window-frame", frameMat, at(new THREE.PlaneGeometry(w, h).translate(ox, oy, D - 0.02)), false);
  fr(ww + 0.06, 0.07, 0, y1 - 0.02); fr(ww + 0.06, 0.07, 0, y0 + 0.02);
  for (const s of [-1, 1]) fr(0.07, wh, s * (ww / 2 - 0.02), y0 + wh / 2);
  // inside: goods stand on the display floor (y 0 there), between the back wall (z 0) and the glass (z 0.47)
  const add: Add = (g, c) => { displays.push([at(g.translate(0, y0 + 0.06, 0)), c]); };
  add(new THREE.BoxGeometry(ww, wh - 0.06, 0.02).translate(0, (wh - 0.06) / 2 - 0.06, 0.01), b.id === "threads" && k === 1 ? "#52465c" : new THREE.Color(b.color).lerp(new THREE.Color("#fff8ec"), 0.6));
  add(new THREE.BoxGeometry(ww, 0.06, D - 0.04).translate(0, -0.03, D / 2 - 0.02), "#c9a57a");
  GOODS[b.id](add, k);
  if (b.id === "rental") finishRentalDisplay(M, px, pz, rot, ww, wh, y0);
  if (b.id === "threads") finishThreadsDisplay(M, px, pz, rot, ww, y0);
  col.addBox(px + fx * D / 2, pz + fz * D / 2, Math.abs(tx) * (ww + 0.3) + Math.abs(fx) * D, Math.abs(tz) * (ww + 0.3) + Math.abs(fz) * D);
}

type Add = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => void;
function outlineFace(points: readonly (readonly number[])[], depth: number) {
  return new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))).translate(0, 0, depth);
}
// shapes standing on the display floor at (x, y, z): a box, a cylinder (r at the top, r2 at the bottom), a ball (by its
// centre), a ring lying flat or (upright) facing the street
const gB = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const gC = (r: number, h: number, x: number, y: number, z: number, seg = 10, r2 = r) => new THREE.CylinderGeometry(r, r2, h, seg).translate(x, y + h / 2, z);
const gS = (r: number, x: number, y: number, z: number) => new THREE.SphereGeometry(r, 8, 6).translate(x, y, z);
const gT = (r: number, tube: number, x: number, y: number, z: number, flat = true, arc = Math.PI * 2) => {
  const g = new THREE.TorusGeometry(r, tube, 6, 16, arc);
  if (flat) g.rotateX(Math.PI / 2);
  return g.translate(x, y, z);
};
/** A bottle: the body, its shoulder and neck, a label. */
function bottle(add: Add, x: number, y: number, z: number, c: string, h = 0.26, label = "#f4efe2") {
  add(gC(0.045, h * 0.68, x, y, z), c);
  add(gC(0.016, h * 0.32, x, y + h * 0.68, z, 8, 0.045), c);
  add(gC(0.047, h * 0.22, x, y + h * 0.2, z), label);
}

/** Little flags on a string across the top of a window, in the shop's colours. */
function bunting(add: Add, colors: string[], outer = 0) {
  const n = outer ? 4 : 13, sag = outer ? 0.04 : 0.12, y = 1.92, z = 0.32;
  const along = (u: number) => outer ? outer * 0.82 + u * 0.28 : u * 1.12;
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1, x = along(u), yy = y - sag * (1 - u * u);
    add(new THREE.ConeGeometry(0.07, 0.16, 3).rotateX(Math.PI).translate(x, yy - 0.08, z), colors[i % colors.length]);
  }
  for (let i = 0; i < n - 1; i++) {
    const u0 = (i / (n - 1)) * 2 - 1, u1 = ((i + 1) / (n - 1)) * 2 - 1;
    const a = new THREE.Vector3(along(u0), y - sag * (1 - u0 * u0), z), b = new THREE.Vector3(along(u1), y - sag * (1 - u1 * u1), z);
    const len = a.distanceTo(b), g = new THREE.BoxGeometry(len, 0.01, 0.01);
    g.rotateZ(Math.atan2(b.y - a.y, b.x - a.x)).translate((a.x + b.x) / 2, (a.y + b.y) / 2, z);
    add(g, "#ece6dc");
  }
}
/** A shelf across the window at height y (the things on it stand on y + 0.03). */
const shelf = (add: Add, y: number) => add(gB(2.3, 0.03, 0.26, 0, y, 0.16), "#e8e2d6");
/** A mug with its handle. */
function mug(add: Add, x: number, y: number, z: number, c: string) {
  add(gC(0.05, 0.1, x, y, z, 10), c);
  add(new THREE.TorusGeometry(0.03, 0.01, 4, 8).translate(x + 0.055, y + 0.05, z), c);
}

/** What each shop shows in its windows. */
const GOODS: Record<string, (add: Add, k: number) => void> = {
  // Sunny Cup: a cake on a stand and donuts, or tiers of cupcakes and a cookie jar; bags of coffee beans
  cafe: (add, k) => {
    if (k % 2 === 0) {
      add(gC(0.03, 0.26, -0.55, 0, 0.24), "#e8e2d6");
      add(gC(0.24, 0.02, -0.55, 0.26, 0.24, 16), "#f4f1ea");
      add(gC(0.18, 0.15, -0.55, 0.28, 0.24, 16), "#e9b98a");
      add(gC(0.186, 0.04, -0.55, 0.42, 0.24, 16), "#fff4ec");
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(gS(0.026, -0.55 + Math.cos(a) * 0.12, 0.48, 0.24 + Math.sin(a) * 0.12), "#d62839"); }
      ["#f28fad", "#6b3e26", "#f3c04f", "#f28fad", "#6b3e26"].forEach((c, i) => add(gT(0.055, 0.03, -0.05 + (i % 3) * 0.16, 0.03 + Math.floor(i / 3) * 0.06, 0.2 + (i % 2) * 0.08), c));
    } else {
      for (const [y, r] of [[0, 0.3], [0.32, 0.22], [0.6, 0.15]]) {
        add(gC(0.022, 0.32, -0.45, y, 0.24), "#c9a54a");
        add(gC(r, 0.02, -0.45, y + 0.3, 0.24, 14), "#f4f1ea");
        const n = Math.round(r * 18);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2, x = -0.45 + Math.cos(a) * r * 0.68, z = 0.24 + Math.sin(a) * r * 0.68;
          add(gC(0.035, 0.05, x, y + 0.32, z, 8, 0.028), "#e9b07a");
          add(gS(0.04, x, y + 0.39, z), ["#f7b2c4", "#fff1d6", "#b8e0d2", "#c9a0dc"][i % 4]);
        }
      }
      add(gC(0.11, 0.26, 0.2, 0, 0.24, 14), "#e8d5b5");
      add(gC(0.115, 0.04, 0.2, 0.26, 0.24, 14), "#b5651d");
    }
    for (let i = 0; i < 3; i++) { add(gB(0.13, 0.22, 0.08, 0.62 + i * 0.17, 0, 0.2), "#7a4b2a"); add(gB(0.132, 0.06, 0.082, 0.62 + i * 0.17, 0.09, 0.2), "#f4e3c3"); }
    shelf(add, 1.05);
    ["#f4f1ea", "#2a9d8f", "#e8743b", "#f4f1ea", "#f3c04f", "#2a9d8f"].forEach((c, i) => mug(add, 0.2 + i * 0.16, 1.08, 0.16, c));
    bunting(add, ["#e8743b", "#fff4ec", "#b5651d"]);
  },
  // Lucia's: wine, jars of pasta, a wheel of cheese, a basket of tomatoes, the Italian colours on the back wall
  trattoria: (add, k) => {
    bunting(add, ["#2e6b3a", "#f4f1ea", "#c8102e"], k === 0 ? 1 : -1);
    add(gB(2.3, 0.048, 0.27, 0, 0.95, 0.16), "#f4e7cb");
    for (let i = 0; i < 3; i++) bottle(add, -0.9 + i * 0.27, 0.998, 0.16, "#284f39", 0.40 + i * 0.045, "#cdb991");
    for (let i = 0; i < 2; i++) { add(gC(0.08, 0.3, -0.18 + i * 0.2, 0, 0.22, 12), "#f1e3b0"); add(gC(0.085, 0.04, -0.18 + i * 0.2, 0.3, 0.22, 12), "#8a1f2a"); }
    if (k % 2 === 0) {
      add(gC(0.245, 0.11, 0.52, 0.998, 0.16, 14).translate(-0.52, -1.053, -0.16)
        .rotateX(0.85).translate(0.52, 1.175, 0.205), "#e4b84f");
      add(gC(0.253, 0.05, 0.52, 0.998, 0.16, 14), "#bf8a39");
    } else add(gB(0.4, 0.2, 0.18, 0.45, 0, 0.24), "#7a5a3a");
    add(gB(0.34, 0.08, 0.22, 0.9, 0, 0.24), "#9c6b43");
    for (let i = 0; i < 7; i++) add(gS(0.055, 0.78 + (i % 4) * 0.08, 0.11 + Math.floor(i / 4) * 0.06, 0.2 + (i % 2) * 0.07), "#d62828");
  },
  // Threads: two mannequins in the new season's tops, and a stack of folded shirts
  threads: (add, k) => {
    const tops = k % 2 ? ["#8e6bb0", "#e9c46a"] : ["#e76f51", "#2a9d8f"], bottoms = k % 2 ? ["#2b2d42", "#5c4b3a"] : ["#264653", "#3d405b"];
    [-0.65, 0.2].forEach((x, i) => {
      add(gC(0.17, 0.03, x, 0, 0.24, 14), "#3a3d42");
      add(gC(0.022, 0.6, x, 0.03, 0.24), "#3a3d42");
      const skirt = k === 1 && i === 1;
      add(gC(skirt ? 0.12 : 0.15, 0.26, x, 0.6, 0.24, 14, skirt ? 0.26 : 0.16)
        .translate(-x, 0, -0.24).scale(1, 1, skirt ? 0.54 : 1).translate(x, 0, 0.24), skirt ? "#8e6bb0" : bottoms[i]);
      const jacket = k === 1 && i === 0;
      add(new THREE.CapsuleGeometry(0.17, 0.26, 4, 12).scale(1, 1, 0.72).translate(x, 1.08, 0.24),
        jacket ? "#e9c46a" : skirt ? "#ded1c4" : tops[i]);
      if (jacket) {
        const cut = [[-0.24, 0.90], [-0.27, 1.16], [-0.22, 1.29], [-0.09, 1.37], [0.09, 1.37],
          [0.22, 1.29], [0.27, 1.16], [0.24, 0.90], [0.14, 0.91], [0.13, 0.86], [-0.13, 0.86], [-0.14, 0.91]];
        add(outlineFace(cut, 0.364).translate(x, 0, 0), "#e9c46a");
        add(outlineFace([[-0.097, 1.35], [0, 1.19], [0.10, 1.35], [0, 1.29]], 0.366).translate(x, 0, 0), "#a1743e");
      }
      // A warm dress form against a cool backing keeps the head and neckline together through the glass.
      add(new THREE.PlaneGeometry(0.70, 1.59).translate(x, 0.89, 0.032), k === 1 ? "#52465c" : "#908395");
      add(gC(0.06, 0.135, x, 1.325, 0.24), "#c6b899");
      add(gS(0.11, x, 1.54, 0.24), "#ece6dc");
    });
    add(gB(0.5, 0.3, 0.3, 0.85, 0, 0.24), "#f4f1ea");
    ["#457b9d", "#f2cc8f", "#81b29a", "#e07a5f"].forEach((c, i) => add(gB(0.34, 0.045, 0.22, 0.85, 0.3 + i * 0.047, 0.24), c));
    add(gB(0.6, 0.03, 0.24, 0.85, 1.05, 0.16), "#e8e2d6");
    for (const [x, c] of [[0.68, "#c8a272"], [1.0, "#2b2d42"]] as [number, string][]) { add(gC(0.13, 0.015, x, 1.08, 0.16, 16), c); add(gC(0.07, 0.09, x, 1.095, 0.16, 12, 0.075), c); }
    bunting(add, k % 2 ? ["#6b4a8a", "#f4f1ea"] : ["#e76f51", "#f4f1ea"]);
  },
  // the pharmacy: a green cross on the back wall, shelves of boxes and bottles
  pharmacy: (add, k) => {
    if (k === 0) {
      add(new THREE.PlaneGeometry(0.8, 0.22).translate(0, 1.55, 0.033), "#2e8b57");
      for (const sign of [-1, 1]) add(new THREE.PlaneGeometry(0.22, 0.29).translate(0, 1.55 + sign * 0.255, 0.033), "#2e8b57");
    }
    for (const y of [0, 0.5]) {
      add(gB(2.3, 0.05, 0.28, 0, y + 0.40, 0.16), "#78988b");
      if (y === 0) add(gB(2.3, 0.42, 0.04, 0, 0, 0.3), "#e3ebe6");
      for (const i of [-1, 1]) {
        add(gB(0.23, 0.21 + i * 0.025, 0.13, -0.74 + i * 0.12, y + 0.45, 0.19), "#f4efe2");
        bottle(add, i * 0.075, y + 0.45, 0.18, "#b97132", 0.24 + i * 0.03, "#dfc08a");
        add(gB(0.21, 0.25 - i * 0.03, 0.12, 0.72 + i * 0.115, y + 0.45, 0.19), "#408477");
      }
    }
  },
  // the car rental: a model car on a turntable, keys on a hook board
  rental: (add, k) => {
    add(new THREE.CylinderGeometry(0.66, 0.66, 0.12, 24).scale(1, 1, 0.30).translate(-0.2, 0.06, 0.24), "#45665e");
    // A two-colour coastal road print sets off the silhouette of the dealer's model.
    add(new THREE.PlaneGeometry(1.32, 0.86).translate(-0.29, 0.82, 0.031), "#87afb0");
    add(new THREE.CircleGeometry(0.13, 16).translate(-0.67, 1.01, 0.036), "#f6d698");
    const hill = new THREE.Shape().moveTo(-0.95, 0.39).lineTo(0.37, 0.39).lineTo(0.37, 0.81)
      .quadraticCurveTo(0.01, 0.82, -0.34, 0.62).quadraticCurveTo(-0.61, 0.53, -0.95, 0.60).closePath();
    add(new THREE.ShapeGeometry(hill, 4).translate(0, 0, 0.038), "#557c71");
    for (const [g, c] of carParts(k % 2 ? "#4a7bb7" : "#e45b4f")) {
      add(g.rotateY(Math.PI / 2).scale(0.29, 0.28, 0.179).translate(-0.2, 0.12, 0.24), c);
    }
    add(new THREE.BoxGeometry(0.5, 0.36, 0.02).translate(0.8, 1.2, 0.03), "#1f8a70");
    for (const x of [0.68, 0.90]) {
      add(new THREE.RingGeometry(0.023, 0.056, 8).translate(x, 1.29, 0.078), "#c3a25a");
      add(outlineFace([[-0.018, 1.25], [0.018, 1.25], [0.018, 1.17], [0.047, 1.17],
        [0.047, 1.14], [0.018, 1.14], [0.018, 1.105], [-0.018, 1.105]], 0.078).translate(x, 0, 0), "#c3a25a");
    }
    bunting(add, ["#1f8a70", "#f4f1ea", "#e8c547"]);
  },
  // Gas & Go: cold drinks on two shelves, bags of chips
  gas: (add) => {
    for (const y of [0, 0.45]) {
      add(gB(2.3, 0.03, 0.26, 0, y + 0.4, 0.16), "#e8e2d6");
      for (let i = 0; i < 12; i++) bottle(add, -1.05 + i * 0.19, y + 0.43, 0.16, ["#d62828", "#2b6cb0", "#2a9d8f", "#f77f00"][i % 4], 0.22, "#ffffff");
    }
    ["#f3c04f", "#e63946", "#4a7bb7", "#6a994e", "#f3c04f", "#e63946"].forEach((c, i) => add(gB(0.2, 0.28, 0.07, -0.9 + i * 0.36, 0, 0.28).rotateZ(0.1 * ((i % 2) * 2 - 1)), c));
  },
  // Harbor Fitness: dumbbells on a rack, kettlebells, rolled yoga mats
  gym: (add, k) => {
    if (k % 2 === 0) bunting(add, ["#1f7f8c", "#f0883e"]);
    add(gB(1.1, 0.04, 0.26, -0.45, 0.32, 0.2), "#3a3d42");
    for (const x of [-0.9, 0]) add(gB(0.05, 0.32, 0.22, x, 0, 0.2), "#3a3d42");
    for (const x of [-0.72, -0.19]) {
      add(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 6).rotateZ(Math.PI / 2).translate(x, 0.449, 0.2), "#b8c5c4");
      for (const e of [-0.16, 0.16]) add(new THREE.CylinderGeometry(0.089, 0.089, 0.088, 6)
        .rotateZ(Math.PI / 2).translate(x + e, 0.449, 0.2), "#305960");
    }
    for (const [x, c] of [[0.35, "#2b2d42"], [0.6, "#f0883e"]] as [number, string][]) { add(gS(0.11, x, 0.11, 0.22), c); add(gT(0.06, 0.018, x, 0.24, 0.22, false, Math.PI), c); }
    ["#8e6bb0", "#2a9d8f", "#f28fad"].forEach((c, i) => add(new THREE.CylinderGeometry(0.07, 0.07, 0.62, 12).translate(0.95 - i * 0.03, 0.31, 0.12 + i * 0.12), c));
  },
  // The Pier: a life ring and a ship's wheel on the back wall, coils of rope, a lantern
  pier: (add, k) => {
    const ringScale = k === 1 ? 1.48 : k === 2 ? 0.76 : 0.83;
    const wheelScale = k === 2 ? 1.67 : k === 1 ? 0.85 : 0.82;
    for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(0.28, 0.065, 6, 8, Math.PI / 2)
      .rotateZ((i * Math.PI) / 2).scale(ringScale, ringScale, 1).translate(k === 1 ? -0.30 : -0.56, 1.2, 0.087),
    i % 2 ? "#f4f1ea" : k === 1 ? "#d62828" : "#af6c5c");
    const wheelX = k === 2 ? 0.33 : 0.53;
    add(gT(0.22 * wheelScale, 0.025, wheelX, 1.25, 0.064, false), "#7a4b2a");
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      add(new THREE.CylinderGeometry(0.015, 0.015, 0.52 * wheelScale, 5).rotateZ(a).translate(wheelX, 1.25, 0.065), "#7a4b2a");
    }
    for (let i = 0; i < 3; i++) add(gT(0.13 - i * 0.02, 0.03, k % 2 ? 0.6 : -0.6, 0.03 + i * 0.05, 0.24), "#d6c08f");
    add(gB(0.16, 0.22, 0.16, k % 2 ? -0.5 : 0.5, 0, 0.24), "#3a3d42");
    add(gB(0.12, 0.16, 0.12, k % 2 ? -0.5 : 0.5, 0.03, 0.24), "#ffd27a");
  },
};

/** Where the warehouse's roll-up loading door sits along the front, from the entrance (metres along the facade). */
const WAREHOUSE_LOADING_U = 4;

/** Sproutly's old brick warehouse: a green roll-up loading door (half open, plants and a pallet inside), a steel
 *  canopy over the entrance with two hanging plants, the leaf logo in the gable, crates of seedlings, a bike rack. */
function warehouseExtras(b: BuildingDef, M: Merger, col: Colliders, group: THREE.Group, dx: number, dz: number, n: [number, number], t: [number, number], rotY: number) {
  const P = (u: number, v: number): [number, number] => [dx + t[0] * u + n[0] * v, dz + t[1] * u + n[1] * v];
  const box = (key: string, m: THREE.Material, w: number, h: number, d: number, u: number, y: number, v: number, cast = true) => {
    const [x, z] = P(u, v);
    M.add(key, m, boxGeo(w, h, d, 0, y, 0).rotateY(rotY).translate(x, 0, z), cast);
  };
  const block = (u: number, v: number, a: number, bb: number) => {
    const [x, z] = P(u, v);
    col.addBox(x, z, Math.abs(t[0]) * a + Math.abs(n[0]) * bb, Math.abs(t[1]) * a + Math.abs(n[1]) * bb);
  };
  const green = mat(b.trim ?? "#2f7a4a"), steel = mat("#2f3a40"), wood = mat("#b8895a"), leaf = mat("#4c8c3c", { flat: true }), leaf2 = mat("#6fae4f", { flat: true });
  // the loading door: a dark opening, the roll-up door half way up (slats), a frame, a pallet of plant pots inside
  const U = WAREHOUSE_LOADING_U, LW = 3.6, LH = 3.6;
  box("loading-dark", mat("#2a2622"), LW, LH, 0.06, U, LH / 2, 0.02, false);
  for (let i = 0; i < 6; i++) box("loading-door", green, LW, 0.3, 0.1, U, LH - 0.15 - i * 0.29, 0.07);
  box("loading-frame", steel, LW + 0.3, 0.2, 0.16, U, LH + 0.1, 0.06);
  for (const s of [-1, 1]) box("loading-frame", steel, 0.15, LH, 0.16, U + s * (LW / 2 + 0.07), LH / 2, 0.06);
  // a low step in front of the loading door, and on it a pallet of potted plants waiting to go in
  box("loading-step", mat("#9c9a94"), LW, 0.12, 0.6, U, 0.06, 0.3, false);
  box("pallet", wood, 1.2, 0.15, 1, U + 0.7, 0.08, 0.75, false);
  for (const [pu, pv] of [[0.4, 0.5], [1, 0.5], [0.4, 1], [1, 1]]) {
    box("pot-sproutly", mat("#c56f4c"), 0.3, 0.28, 0.3, U + pu, 0.3, pv, false);
    const [x, z] = P(U + pu, pv);
    M.add("leaves-sproutly", leaf2, new THREE.IcosahedronGeometry(0.22, 0).translate(x, 0.58, z), false);
  }
  block(U + 0.7, 0.75, 1.3, 1.1);
  // a steel canopy over the entrance with a hanging plant at each end
  box("canopy-sproutly", steel, 2.8, 0.1, 1.4, 0, 3.05, 0.7);
  for (const s of [-1, 1]) {
    const [hx, hz] = P(s * 1.15, 1.1);
    M.add("hanging-cord", mat("#3b3b3b"), cylGeo(0.012, 0.012, 0.5, hx, 2.75, hz, 4), false);
    M.add("pot-sproutly", mat("#e8e2d6"), cylGeo(0.2, 0.15, 0.24, hx, 2.4, hz, 10), false);
    M.add("leaves-sproutly", leaf, new THREE.IcosahedronGeometry(0.26, 0).scale(1, 0.7, 1).translate(hx, 2.58, hz), false);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      M.add("leaves-trail", leaf2, boxGeo(0.07, 0.5 + (k % 2) * 0.25, 0.07, 0, 0, 0).translate(hx + Math.cos(a) * 0.17, 2.1 - (k % 2) * 0.12, hz + Math.sin(a) * 0.17), false);
    }
  }
  // the leaf logo in the gable, above the sign
  const halfW = (b.face === "n" || b.face === "s" ? b.w : b.d) / 2;
  const logo = canvasLogo();
  const [lx, lz] = P(0, 0.12);
  const lm = new THREE.Mesh(new THREE.CircleGeometry(Math.min(1, halfW * 0.4 * 0.36), 32), new THREE.MeshBasicMaterial({ map: logo, toneMapped: false }));
  lm.position.set(lx, b.h + halfW * 0.4 * 0.42, lz); lm.rotation.y = rotY;
  group.add(lm);
  // crates of seedlings south of the door, and a green cargo bike leaning on the wall
  for (const [cu, cv, ch] of [[-3.2, 0.7, 0], [-4.2, 0.75, 0], [-3.7, 0.7, 0.62]] as [number, number, number][]) {
    box("crate", wood, 0.9, 0.6, 0.7, cu, ch + 0.3, cv);
    for (const s of [-0.22, 0.22]) {
      const [x, z] = P(cu + s, cv);
      M.add("leaves-sproutly", leaf2, new THREE.IcosahedronGeometry(0.2, 0).translate(x, ch + 0.7, z), false);
    }
  }
  block(-3.7, 0.72, 2, 0.8);
  box("bike", green, 1.3, 0.08, 0.06, -5.55, 0.55, 1.7);
  box("bike", green, 0.06, 0.5, 0.06, -5.9, 0.8, 1.7);
  box("bike", steel, 0.5, 0.05, 0.06, -6.0, 1.06, 1.7);
  box("crate", wood, 0.5, 0.35, 0.45, -4.95, 0.8, 1.7);
  for (const s of [-0.6, 0.6]) {
    const [x, z] = P(-5.55 + s, 1.7);
    M.add("wheel", mat("#222"), cylGeo(0.3, 0.3, 0.06, 0, 0, 0, 12).rotateX(Math.PI / 2).rotateY(rotY).translate(x, 0.3, z), false);
  }
  block(-5.55, 1.7, 1.8, 0.5);
}

/** Sproutly's logo: a two-leaf sprout in a cream circle. */
function canvasLogo() {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256;
  const x = cv.getContext("2d")!;
  x.fillStyle = "#fffaf0"; x.beginPath(); x.arc(128, 128, 124, 0, Math.PI * 2); x.fill();
  x.lineWidth = 10; x.strokeStyle = "#2f7a4a"; x.stroke();
  x.strokeStyle = "#2f7a4a"; x.lineWidth = 12; x.lineCap = "round";
  x.beginPath(); x.moveTo(128, 200); x.lineTo(128, 120); x.stroke();
  x.fillStyle = "#4c9c4f";
  x.beginPath(); x.moveTo(128, 130); x.bezierCurveTo(100, 70, 60, 80, 52, 96); x.bezierCurveTo(70, 132, 110, 140, 128, 130); x.fill();
  x.fillStyle = "#6fbf5a";
  x.beginPath(); x.moveTo(128, 118); x.bezierCurveTo(150, 52, 196, 50, 206, 66); x.bezierCurveTo(192, 110, 156, 126, 128, 118); x.fill();
  x.fillStyle = "#8a5a3c"; x.fillRect(84, 196, 88, 10);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

/** Things in front of the Harbor Market, the clinic and the gym. `u` runs along the facade from the
 *  door, `v` out from the wall (the same maths as the other buildings' extras). */
function frontExtras(id: string, M: Merger, col: Colliders, group: THREE.Group, dx: number, dz: number, n: [number, number], t: [number, number], rotY: number) {
  const P = (u: number, v: number): [number, number] => [dx + t[0] * u + n[0] * v, dz + t[1] * u + n[1] * v];
  const box = (key: string, m: THREE.Material, w: number, h: number, d: number, u: number, y: number, v: number, cast = true) => {
    const [x, z] = P(u, v);
    M.add(key, m, boxGeo(w, h, d, 0, y, 0).rotateY(rotY).translate(x, 0, z), cast);
  };
  /** A collider box of `a` metres along the facade and `b` out from it. */
  const block = (u: number, v: number, a: number, b: number) => {
    const [x, z] = P(u, v);
    return col.addBox(x, z, Math.abs(t[0]) * a + Math.abs(n[0]) * b, Math.abs(t[1]) * a + Math.abs(n[1]) * b);
  };
  /** A flat notice on the facade (or on a window), facing the street. */
  const notice = (text: string, bg: string, fg: string, u: number, y: number, w: number, h: number, v = 0.12) => {
    const [x, z] = P(u, v);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textTexture(text, { bg, fg, w: 512, h: Math.round(512 * h / w), lines: 2 }), toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = rotY;
    group.add(m);
  };
  const metal = mat("#b9c2c9");
  if (id === "market") {
    // three nested shopping carts left of the door
    for (let i = 0; i < 3; i++) {
      const u = -6.6 + i * 0.36;
      box("rack", metal, 0.9, 0.42, 0.56, u, 0.86, 1.1);
      box("rack", metal, 0.72, 0.05, 0.5, u + 0.05, 0.3, 1.1);
      for (const s of [-0.22, 0.22]) box("rack", metal, 0.05, 0.95, 0.05, u - 0.42, 0.55, 1.1 + s);
      box("cart-handle", mat("#d9452b"), 0.07, 0.07, 0.62, u - 0.47, 1.12, 1.1);
      for (const [a, c] of [[-0.36, -0.22], [-0.36, 0.22], [0.36, -0.22], [0.36, 0.22]]) box("wheel", mat("#222"), 0.12, 0.12, 0.06, u + a, 0.07, 1.1 + c, false);
    }
    block(-6.25, 1.1, 1.8, 0.7);
    // a fruit stand right of the door
    box("stall-table", mat("#9c6b43"), 2.6, 0.75, 0.8, 5.6, 0.375, 0.75);
    const fruit = ["#e63946", "#f4a261", "#ffbe0b", "#8ab17d"];
    for (let i = 0; i < 14; i++) {
      const col7 = fruit[Math.floor((i % 7) / 2) % 4];
      const [x, z] = P(4.55 + (i % 7) * 0.35, 0.55 + Math.floor(i / 7) * 0.38);
      M.add("goods-" + col7, mat(col7, { flat: true }), new THREE.SphereGeometry(0.15, 6, 5).translate(x, 0.88, z), false);
    }
    block(5.6, 0.75, 2.7, 0.9);
    // posters in the windows
    notice("2 for $5 · Weekly Deals", "#ffd23f", "#b3261e", -3.6, 1.95, 2.1, 0.5);
    notice("Harbor Rewards · Save more", "#ffffff", "#23704a", -7, 1.95, 2.1, 0.5);
  } else if (id === "clinic") {
    // a bench by the window, and a low sign on the lawn with a medical cross
    streetBench(M, col, ...P(-2.6, 1.1), rotY);
    const [backX, backZ] = P(3, 1.25);
    const backing = (h: number) => boxGeo(1.9, h, 0.24, 0, h / 2, 0).rotateY(rotY).translate(backX, 0, backZ);
    M.replaceVisual("plinth", mat("#d8d2c4"), backing(1.45), backing(1.18));
    block(3, 1.25, 2, 0.4);
    const cv = document.createElement("canvas"); cv.width = 384; cv.height = 284;
    const x = cv.getContext("2d")!;
    x.fillStyle = "#fffaf0"; roundRect(x, 4, 4, 376, 276, 22); x.fill();
    x.lineWidth = 7; x.strokeStyle = "#29769f"; x.stroke();
    x.fillStyle = "#29769f"; roundRect(x, 22, 20, 62, 62, 10); x.fill();
    x.fillStyle = "#fffaf0"; x.fillRect(47, 30, 12, 42); x.fillRect(32, 45, 42, 12);
    x.fillStyle = "#344c57"; x.font = "800 44px Nunito, Arial";
    x.textAlign = "left"; x.textBaseline = "middle";
    x.fillText("Family Clinic", 102, 51, 265);
    x.font = "800 76px Nunito, Arial"; x.textAlign = "center";
    x.fillText("Walk-ins", 192, 136);
    x.fillText("welcome", 192, 221);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const [px, pz] = P(3, 1.25 + 0.14);
    const panel = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>(
      new THREE.PlaneGeometry(1.8, 1.33), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    panel.position.set(px, 0.75, pz); panel.rotation.y = rotY;
    keepSignSurface(panel, new THREE.PlaneGeometry(1.8, 1.02).translate(0, 0.64 - 0.75, 0));
    group.add(panel);
  } else if (id === "gym") {
    // a bike rack right of the door, opening hours and an offer in the window
    for (const u of [4.4, 5, 5.6]) {
      for (const s of [-0.28, 0.28]) box("rack", metal, 0.05, 0.75, 0.05, u, 0.375, 1 + s);
      box("rack", metal, 0.05, 0.05, 0.61, u, 0.75, 1);
    }
    // two bikes parked in it, their front wheels in the rack
    for (const [u, c] of [[4.7, "#e45b4f"], [5.3, "#2a9d8f"]] as [number, string][]) {
      const [x, z] = P(u, 1.05);
      const at = (g: THREE.BufferGeometry) => g.rotateY(rotY).translate(x, 0, z);
      if (!STYLED) {
        for (const v of [-0.48, 0.48]) details.push([at(new THREE.TorusGeometry(0.31, 0.035, 6, 18).rotateY(Math.PI / 2).translate(0, 0.33, v)), "#26292e"]);
        details.push([at(new THREE.BoxGeometry(0.04, 0.04, 0.9).translate(0, 0.62, 0)), c]);
        details.push([at(new THREE.BoxGeometry(0.04, 0.36, 0.04).rotateX(0.35).translate(0, 0.48, -0.15)), c]);
        details.push([at(new THREE.BoxGeometry(0.04, 0.42, 0.04).rotateX(-0.3).translate(0, 0.5, 0.36)), c]);
        details.push([at(new THREE.BoxGeometry(0.14, 0.05, 0.24).translate(0, 0.78, -0.22)), "#26292e"]);
        details.push([at(new THREE.BoxGeometry(0.48, 0.035, 0.035).translate(0, 0.86, 0.42)), "#26292e"]);
      }
    }
    block(5, 1, 1.6, 0.7).vault = 0.775;
    if (!STYLED) {
      // Only the saddles and handlebars are this high. The wheels and frame leave more time to clear the bikes.
      block(5, 1.05, 1.1, 1.65).vault = 0.675;
      block(5, 0.83, 0.74, 0.24).vault = 0.805;
      block(5, 1.47, 1.08, 0.12).vault = 0.8775;
    }
    notice("Open 5 AM – 11 PM", "#ffffff", "#245e65", -2.2, 1.75, 1.8, 0.65);
    notice("First session FREE!", "#f0883e", "#ffffff", 6.33, 1.95, 2.1, 0.5);
  }
}

/** A park bench (its back towards -z before turning by `rot`). */
function streetBench(M: Merger, col: Colliders, x: number, z: number, rot: number) {
  const seat = (height: number, y: number) => boxGeo(1.8, height, 0.5, 0, y, 0).rotateY(rot).translate(x, 0, z);
  const back = boxGeo(1.8, 0.5, 0.08, 0, 0.8, -0.22).rotateY(rot).translate(x, 0, z);
  const wood = mat("#9c6b43");
  // Leave 4 mm between the seat's base and its slats. Keep the original seat for collision.
  M.replaceVisual("bench", wood, seat(0.098, 0.499), seat(0.1, 0.5));
  M.add("bench", wood, back);
  for (const s of [-0.75, 0.75]) M.add("bench-leg", mat("#333"), boxGeo(0.08, 0.5, 0.4, s, 0.25, 0).rotateY(rot).translate(x, 0, z));
  finishStreetBench(M, x, z, rot);
  col.addBox(x, z, Math.abs(Math.cos(rot)) * 1.9 + 0.3, Math.abs(Math.sin(rot)) * 1.9 + 0.3);
  for (const u of [-0.45, 0.45]) seats.push({ x: x + Math.cos(rot) * u, z: z - Math.sin(rot) * u, rot, y: 0.55 });
}

function cafeTable(M: Merger, col: Colliders, x: number, z: number, umbrella: string) {
  M.add("table", mat("#f2efe8"), cylGeo(0.5, 0.5, 0.06, x, 0.75, z, 12));
  M.add("table-leg", mat("#555"), cylGeo(0.05, 0.05, 0.75, x, 0.37, z, 6));
  M.add("umbrella", mat(umbrella, { flat: true }), new THREE.ConeGeometry(1.4, 0.6, 8).translate(x, 2.4, z));
  M.add("umbrella-pole", mat("#ddd"), cylGeo(0.03, 0.03, 2.2, x, 1.2, z, 5));
  for (const a of [0, Math.PI]) {
    const cx = x + Math.cos(a) * 0.8, cz = z + Math.sin(a) * 0.8;
    M.add("chair", mat("#3b5b4a"), boxGeo(0.45, 0.5, 0.45, cx, 0.25, cz));
    seats.push({ x: cx, z: cz, rot: Math.atan2(x - cx, z - cz), y: 0.5, table: [x, z] });
  }
  col.addCircle(x, z, 0.9);
}

function buildPlane(M: Merger, x: number, cz: number) {
  const white = mat("#f4f6f8"), blue = mat("#2b5d8a");
  const body = cylGeo(1.4, 1.2, 22, 0, 0, 0, 14).rotateZ(Math.PI / 2).translate(x, 2.6, cz);
  const wing = boxGeo(3, 0.3, 20, x, 2.4, cz);
  const fin = boxGeo(2.5, 3.2, 0.3, x + 10, 4.2, cz);
  const stabilizer = boxGeo(1.4, 0.2, 6, x + 10, 3, cz);
  if (!MAPLE_BLOCKS) {
    M.add("plane", white, body); M.add("plane", white, wing);
    M.add("plane-tail", blue, fin); M.add("plane", white, stabilizer);
    return;
  }
  const rings = [[-11, 0.22, 0.33, -0.32], [-10.05, 0.79, 0.85, -0.13], [-8.6, 1.31, 1.29, 0.02],
    [6.7, 1.09, 1.08, 0.04], [11, 0.24, 0.30, 0.34]];
  const point = (i: number, j: number) => {
    const [u, ry, rz, dy] = rings[i], a = j * Math.PI / 5;
    return [x + u, 2.6 + dy + Math.cos(a) * ry, cz + Math.sin(a) * rz];
  };
  const skin: number[] = [], glass: number[] = [];
  for (let j = 0; j < 10; j++) {
    skin.push(x - 11, 2.28, cz, ...point(0, j + 1), ...point(0, j));
    skin.push(x + 11, 2.94, cz, ...point(4, j), ...point(4, j + 1));
    for (let i = 0; i < 4; i++) {
      const [a, b, c, d] = [point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j)];
      const faces = i === 1 && (j < 2 || j >= 8) ? glass : skin;
      faces.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  const surface = (positions: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.computeVertexNormals();
    return g;
  };
  M.replaceVisual("plane", white, surface(skin), body);
  M.addVisual("aircraft-inlay", blue, surface(glass));
  const swept = new THREE.Shape([[-1.8, 0], [0.9, -9.89], [2.31, -9.89], [1.12, 0], [2.31, 9.89], [0.9, 9.89]]
    .map(([u, v]) => new THREE.Vector2(u, -v)));
  const wingSkin = new THREE.ExtrudeGeometry(swept, {
    depth: 0.15, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.105, bevelThickness: 0.07,
  }).rotateX(-Math.PI / 2);
  const wp = wingSkin.attributes.position, wn = wingSkin.attributes.normal;
  const wingTop: number[] = [], leading: number[] = [], underside: number[] = [];
  for (let i = 0; i < wp.count; i += 3) {
    const paint = wn.getX(i) < -0.1 && Math.abs(wn.getY(i)) < 0.98 ? leading : wn.getY(i) < -0.5 ? underside : wingTop;
    for (let j = i; j < i + 3; j++) {
      const span = wp.getZ(j), drop = Math.min(Math.abs(span) / 9.89, 1) * 0.15;
      paint.push(x + wp.getX(j), 2.325 + wp.getY(j) - drop, cz + span);
    }
  }
  wingSkin.dispose();
  M.replaceVisual("plane", white, surface(wingTop), wing);
  M.addVisual("plane", mat("#849ba6"), surface(leading));
  M.addVisual("plane", mat("#758b96"), surface(underside));
  const tail = new THREE.Shape([[4.92, 3.38], [8.93, 5.8], [10.06, 5.8], [10.82, 3.02]]
    .map(([u, v]) => new THREE.Vector2(u, v)));
  M.replaceVisual("plane-tail", blue, new THREE.ExtrudeGeometry(tail, { depth: 0.25, bevelEnabled: false })
    .translate(x, 0, cz - 0.125), fin);
  M.replaceVisual("plane", white, boxGeo(1.5, 0.19, 5.8, x + 9.55, 3.15, cz), stabilizer);
  for (const [u, v, radius, top] of [[-8.95, 0, 0.37, 2.0], [-0.35, -2.12, 0.54, 2.39], [-0.35, 2.12, 0.54, 2.39]]) {
    M.addVisual("aircraft-inlay", mat("#2f3a40"), new THREE.CylinderGeometry(radius, radius, 0.33, 6)
      .rotateX(Math.PI / 2).translate(x + u, radius, cz + v));
    for (const side of [-1, 1]) M.addVisual("aircraft-inlay", mat("#72828a"), new THREE.PlaneGeometry(0.17, top - radius)
      .rotateY(side < 0 ? Math.PI : 0).translate(x + u, (top + radius) / 2, cz + v + side * 0.081));
  }
}

// ---------------------------------------------------------------------------

function addStreetProps(M: Merger, col: Colliders, photo: AddPhotoSpot) {
  const lampPost = mat("#2f3a40");
  const lampGlass = mat("#fff4c4", { emissive: "#a08a3a" });
  const addLamp = (x: number, z: number) => {
    M.add("lamp", lampPost, cylGeo(0.08, 0.12, 4.2, x, 2.1, z, 6));
    M.add("lamp", lampPost, boxGeo(0.25, 0.25, 0.25, x, 4.3, z));
    M.add("lamp-glass", lampGlass, new THREE.SphereGeometry(0.28, 8, 6).translate(x, 4.55, z), false);
    col.addCircle(x, z, 0.18);
  };
  const lampAt = (x: number, z: number, horiz: boolean) => { addLamp(x, z); lamps.push([x, z, horiz]); };
  for (const rd of STREET_MARKINGS) {
    const horiz = rd.z1 === rd.z2;
    const len = horiz ? rd.x2 - rd.x1 : rd.z2 - rd.z1;
    for (let d = 12; d < len; d += 24) {
      for (const s of [-1, 1]) {
        const off = rd.w / 2 + SIDEWALK - 0.6;
        const x = horiz ? rd.x1 + d : rd.x1 + s * off;
        const z = horiz ? rd.z1 + s * off : rd.z1 + d;
        if (nearIntersection(x, z) || nearDoor(x, z) || inDrive(x, z, 1)) continue;
        // Leave a clear view of the library poster past this lamp and its hanging baskets.
        const lampX = horiz && rd.z1 === 38 && x === 28 && s === 1 ? x + 2 : x;
        // The park-side lamp follows its curb around the bend, keeping its baskets out of the billboard view.
        const parkSide = rd.name === PARK_BEND.street && s < 0 && x >= PARK_BEND.bend!.from;
        const lampZ = parkSide ? approachLaneZ(PARK_BEND, lampX, -off) : clearRoadside(lampX, z, 0.6);
        lampAt(lampX, lampZ, horiz);
      }
    }
  }
  // benches, hydrants, trash cans along Main Street
  const bench = (x: number, z: number, rot: number) => streetBench(M, col, x, z, rot);
  for (const [x, z, rot] of [[-75, -17.5, 0], [VISITOR_BENCH.x, VISITOR_BENCH.z, 0], [-6, -17.5, 0], [60, -40, 0], [-64, 2, Math.PI], [40, 2, Math.PI], [-84, 44.5, 0]] as [number, number, number][]) bench(x, z, rot);
  const hydrant = (x: number, z: number) => {
    photo("hydrant", x, 0.55, z);
    const red = mat("#d63b2f");
    const cylinder = cylGeo(0.18, 0.2, 0.7, x, 0.35, z, 8);
    if (MAPLE_BLOCKS) {
      const body = new THREE.CylinderGeometry(0.145, 0.2, 0.7, 8, 2);
      const p = body.attributes.position;
      for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) < 0.0001)
        p.setXYZ(i, p.getX(i) * 1.085, 0.195, p.getZ(i) * 1.085);
      body.computeVertexNormals();
      M.replaceVisual("hydrant", red, body.translate(x, 0.35, z), cylinder);
    } else M.add("hydrant", red, cylinder);
    M.add("hydrant", mat("#d63b2f"), new THREE.SphereGeometry(0.18, 8, 6).translate(x, 0.72, z));
    finishHydrant(M, x, z, MAPLE_BLOCKS);
    col.addCircle(x, z, 0.22);
  };
  for (const [x, z] of [[-68, -1.5], [-2, -1.5], [44, -14.5], [-78, 43], [66, 43]]) hydrant(x, z);
  const trash = (x: number, z: number) => {
    photo("trash_can", x, 0.5, z);
    M.add("trash", mat("#3f5a4a"), cylGeo(0.3, 0.28, 0.9, x, 0.45, z, 10));
    finishStreetBin(M, x, z);
    col.addCircle(x, z, 0.32);
  };
  for (const [x, z] of [[-45, -15], [8, -15], [-30, -1], [26, -1], [-14, 43]]) trash(x, z);
  // stop signs at a few corners
  const stop = (x: number, z: number) => {
    M.add("sign-pole", mat("#9aa5ad"), cylGeo(0.04, 0.04, 2.4, x, 1.2, z, 6));
    M.add("stop", mat("#c62828", { flat: true }), new THREE.CylinderGeometry(0.4, 0.4, 0.05, 8).rotateX(Math.PI / 2).translate(x, 2.45, z));
    col.addCircle(x, z, 0.1);
  };
  for (const [x, z] of [[-75, 32], [5, 32], [65, 32], [-5, -14], [75, -14]]) stop(x, z);
}

export function makeParkedCars(): ParkedCars {
  const group = new THREE.Group();
  group.name = "parked-cars";
  const fleet = new ParkedFleet(group);
  let taxi: StandTaxi | undefined;
  for (const spot of PARKED_CARS) {
    if (spot === TAXI) {
      const root = new THREE.Group();
      root.position.set(spot.x, 0, spot.z);
      root.rotation.y = spot.rot;
      group.add(root);
      taxi = { root };
    } else {
      fleet.add(spot);
    }
  }
  return { group, fleet, placements: PARKED_CARS, taxi };
}

function nearIntersection(x: number, z: number) {
  const vs = ROADS.filter((d) => d.x1 === d.x2), hs = ROADS.filter((d) => d.z1 === d.z2);
  for (const v of vs) for (const h of hs) if (Math.abs(x - v.x1) < v.w / 2 + 5 && Math.abs(z - h.z1) < h.w / 2 + 5) return true;
  return false;
}
/** In Maggie's drive on Cedar Lane (or within `margin` of it). */
function inDrive(x: number, z: number, margin = 0) {
  const d = CEDAR_DRIVE;
  return x > d.x1 - margin && x < d.x2 + margin && z > d.z1 - margin && z < d.z2 + margin;
}
function nearDoor(x: number, z: number) {
  for (const b of BUILDINGS) {
    const { n, t, halfDepth } = faceInfo(b);
    const off = b.doorOffset ?? 0; // the door itself (off-centre on the gym)
    const dx = b.x + n[0] * halfDepth + t[0] * off, dz = b.z + n[1] * halfDepth + t[1] * off;
    if (Math.abs(x - dx) < 4.5 && Math.abs(z - dz) < 6) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------

function addTrees(group: THREE.Group, col: Colliders, r: () => number, photo: AddPhotoSpot) {
  const spots: [number, number, number][] = [];
  const add = (x: number, z: number, s = 1) => { spots.push([x, clearRoadside(x, z, 1), s]); };
  // street trees along Oak Avenue and Harbor Road sidewalks
  for (let x = -96; x < 120; x += 14) {
    if (!nearIntersection(x, 44.5) && !nearDoor(x, 46)) {
      // (the same random draws as before, so every other tree keeps its place, size and colour)
      let tx = x + r() * 2;
      const tz = 44.8 + r() * 0.4;
      // (none at the bus stop: it stood in front of the BUS sign and, from the street, of Harbor Fitness's name)
      if (Math.abs(tx - BUS_STOP.x) < 4.5) tx = BUS_STOP.x + 4.6;
      // the one in Maggie's drive moves to the west of it, out of the conversation camera's view (it frames from the east)
      add(inDrive(tx, tz, 1.6) ? CEDAR_DRIVE.x1 - 3.2 : tx, tz, 0.9);
    }
    if (!nearIntersection(x, -61.5)) add(x + 5 + r() * 2, -61.8, 0.85);
  }
  // park
  for (let i = 0; i < 26; i++) {
    const x = PARK.x1 + 3 + r() * (PARK.x2 - PARK.x1 - 6), z = PARK.z1 + 3 + r() * (PARK.z2 - PARK.z1 - 6);
    if (Math.hypot(x - 108, z + 36) < 9) continue;
    const roadsideZ = clearRoadside(x, z, 1);
    // Keep park maples on the park side when the bend would push them out across the billboard sightline.
    const parkZ = roadsideZ > PARK.z2 ? approachLaneZ(PARK_BEND, x, -PARK_BEND.width / 2 - 1) : roadsideZ;
    spots.push([x, parkZ, 0.9 + r() * 0.6]);
  }
  // behind shops and around houses
  for (let x = -96; x < 64; x += 9) add(x + r() * 3, 22 + r() * 8, 0.8 + r() * 0.4);
  for (const [x, z] of [[-96, -48], [-72, -46], [-4, -46], [68, -46], [-100, 70], [-62, 70], [-16, 70], [8, 68], [70, 68], [100, 68], [120, 30], [128, 24], [-100, 28], [118, -60], [126, -40]]) add(x, z, 1 + r() * 0.3);
  // square
  for (const [x, z] of [[9, -18], [47, -18], [9, -46], [47, -46.5]]) add(x, z, 0.8);
  // old maples south of the Old Stone Ring (slateCovePlan.ts), on their own seed: the town's draws stay as they were
  const town = spots.length, ring = rand(40417);
  for (const [x, z, sc] of RING_MAPLES) add(x, z, sc);

  const n = spots.length;
  const branch = (x: number, y: number, z: number, fromY: number) => {
    const direction = new THREE.Vector3(x, y - fromY, z);
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
    return new THREE.CylinderGeometry(0.07, 0.16, direction.length(), 3, 1, true)
      .applyQuaternion(turn).translate(x / 2, (y + fromY) / 2, z / 2);
  };
  const trunkGeo = STYLED ? trunkGeometry() : mergeGeometries([
    new THREE.CylinderGeometry(0.18, 0.28, 2.2, 7).translate(0, 1.1, 0),
    branch(-0.8, 3.2, -0.1, 1.55), branch(0.95, 2.95, 0.45, 1.72),
  ], false)!;
  const mainLobe = () => {
    const g = new THREE.IcosahedronGeometry(1.6, 1).scale(0.75, 0.86, 0.98).translate(-0.415, 3.37, 0);
    if (MAPLE_BLOCKS) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i);
        const fork = THREE.MathUtils.smoothstep(x, -0.26, 0.58) * (1 - THREE.MathUtils.smoothstep(y, 3.06, 3.69));
        p.setXY(i, x - fork * 0.49, y + fork * 0.21);
      }
    }
    return g;
  };
  const lowLobe = () => {
    const g = new THREE.IcosahedronGeometry(0.95, 0).scale(1, 0.65, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      if (MAPLE_BLOCKS && x < 0) {
        p.setX(i, x * 0.47);
        p.setY(i, p.getY(i) - 0.085 * x);
      }
    }
    return g.translate(1, MAPLE_BLOCKS ? 3.23 : 3.03, 0.5);
  };
  const leafGeo = STYLED ? canopyGeometry() : mergeGeometries([
    mainLobe(),
    new THREE.IcosahedronGeometry(1.05, 1).scale(0.78, 0.94, 0.92).translate(-0.45, 4.45, -0.2),
    new THREE.IcosahedronGeometry(0.9, 0).scale(0.76, 1.04, 0.86).translate(0.92, 4.34, 0.02),
    lowLobe(),
  ], false)!;
  const trunks = new THREE.InstancedMesh(trunkGeo, mat(STYLED ? "#7a5236" : "#70543e"), n);
  const leaves = new THREE.InstancedMesh(leafGeo, STYLED ? canopyMaterial() : swaying(new THREE.MeshLambertMaterial({ flatShading: true })), n);
  trunks.name = "maple-trunks"; leaves.name = "maple-crowns";
  // maples in their fall colours (one in eight has not turned yet)
  const palette = STYLED ? ["#d9542b", "#e8833a", "#f2b440", "#c8402f", "#7fae4a", "#5f9e46", "#e0692c", "#b8d05a"] : FALL;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  spots.forEach(([x, z, sc], i) => {
    const own = i >= town, rr = own ? ring : r;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rr() * Math.PI);
    m4.compose(v.set(x, own ? RING_MAPLES[i - town][3] - 0.08 : 0, z), q, s.set(sc, sc * (0.9 + rr() * 0.3), sc));
    trunks.setMatrixAt(i, m4);
    leaves.setMatrixAt(i, m4);
    // (the ring's maples have all turned: they stand against the slate, not among the street's greens)
    const leafCol = own ? FALL[Math.floor(rr() * 7)] : palette[Math.floor(r() * palette.length)];
    leaves.setColorAt(i, STYLED ? grade(leafCol) : new THREE.Color(leafCol));
    if (own) { col.addCircle(x, z, 0.35 * sc); return; }
    treeSpots.push({ x, z, s: sc, color: leafCol });
    if (["#d9542b", "#c8402f", "#b5382c", "#e0692c"].includes(leafCol)) photo("maple", x, 3.2 * s.y, z);
    col.addCircle(x, z, 0.35 * sc);
  });
  trunks.castShadow = leaves.castShadow = true;
  trunks.receiveShadow = leaves.receiveShadow = true;
  group.add(trunks, leaves);
  if (STYLED) { outlineInstanced(trunks, "#7a5236", 0.03, "trunk"); outlineInstanced(leaves, "#3f6b2a", 0.045, "canopy"); }
  // bushes
  const bushGeo = STYLED ? bushGeometry() : new THREE.IcosahedronGeometry(0.7, 0);
  bushGeo.computeBoundingBox();
  const bushTop = 0.35 + 0.8 * bushGeo.boundingBox!.max.y;
  const bushes = new THREE.InstancedMesh(bushGeo, STYLED ? bushMaterial() : new THREE.MeshLambertMaterial({ color: "#4f8f3f", flatShading: true }), 60);
  let k = 0;
  for (const b of BUILDINGS) {
    if (k >= 58) break;
    if (b.style === "office" || b.style === "terminal") continue;
    const { n: nn, t, halfDepth } = faceInfo(b);
    for (const sgn of [-1, 1]) {
      const off = (b.face === "n" || b.face === "s" ? b.w : b.d) / 2 - 0.8;
      const x = b.x + nn[0] * (halfDepth + 0.6) + t[0] * sgn * off, z = b.z + nn[1] * (halfDepth + 0.6) + t[1] * sgn * off;
      m4.compose(v.set(x, 0.35, z), q.identity(), s.set(1, 0.8, 1));
      bushes.setMatrixAt(k++, m4);
      col.addCircle(x, z, 0.62).vault = bushTop;
    }
  }
  bushes.count = k;
  bushes.castShadow = true;
  group.add(bushes);
  if (STYLED) outlineInstanced(bushes, "#2f5f2a", 0.03, "bush");
}

function addSquareAndMarket(M: Merger, col: Colliders, group: THREE.Group, r: () => number, photo: AddPhotoSpot) {
  // fountain
  const { x, z } = FOUNTAIN;
  photo("fountain", x, 1.65, z);
  // Sharp brick headers survive the phone crop. Four broad joints face the walks, and the stone covers the inner edge.
  const brick = ["#c6906b", "#cf9971", "#c6906b", "#c18b65"];
  const angle = Math.PI / 10;
  for (let i = 0; i < 20; i++) {
    const from = i * angle + (i % 5 === 0 ? 0.045 : 0.008);
    const to = (i + 1) * angle - ((i + 1) % 5 === 0 ? 0.045 : 0.008);
    const corners = [[BASIN_RADIUS - 0.10, from], [APRON_RADIUS, from], [BASIN_RADIUS - 0.10, to], [APRON_RADIUS, to]];
    const header = new THREE.BufferGeometry();
    header.setAttribute("position", new THREE.Float32BufferAttribute(corners.flatMap(([radius, a]) =>
      [x + Math.cos(a) * radius, 0.018, z + Math.sin(a) * radius]), 3));
    header.setIndex([0, 2, 1, 2, 3, 1]);
    header.computeVertexNormals();
    M.add("fountain-apron", mat(brick[i % brick.length]), header, false);
  }
  // Warm, pale stone and sunlit water keep the basin bright in the narrow phone view.
  const granite = "#e3d5b8", cut = "#ede2c8", wet = "#beb498", teal = "#89c7c0";
  // Each course follows the exposed stone from the foot up and over the cut edge into the water.
  const course = (color: string, sides: number, ...profile: [radius: number, height: number][]) => {
    const points = profile.map(([radius, height]) => new THREE.Vector2(radius, height));
    M.add("fountain", mat(color, { flat: true }), new THREE.LatheGeometry(points, sides).translate(x, 0, z));
  };
  const pool = (color: string, radius: number, y: number, sides: number) => {
    M.add("fountain-water", mat(color, { emissive: "#0f3034" }),
      new THREE.CircleGeometry(radius, sides).rotateX(-Math.PI / 2).translate(x, y, z), false);
  };
  course(granite, 24, [BASIN_RADIUS, 0], [3.43, 0.60]);
  course(wet, 24, [3.43, 0.60], [3.43, 0.78]);
  course(cut, 24, [3.43, 0.78], [3.48, 0.82], [3.48, 0.88], [3.20, 0.88]);
  course(wet, 24, [3.20, 0.88], [3.02, 0.81]);
  pool(teal, 3.02, 0.81, 24);
  // Broken glints at the spray's landing, low enough to sit beneath the inner lip.
  for (const [radius, start, arc] of [[1.92, 0.25, 0.92], [2.12, 0.59, 0.70], [2.18, 2.22, 1.32], [2.34, 4.38, 1.14]]) {
    M.addVisual("fountain-ripple", mat("#9ac8c3"), new THREE.RingGeometry(radius, radius + 0.048, 7, 1, start, arc)
      .rotateX(-Math.PI / 2).translate(x, 0.818, z), false);
  }
  // A splayed foot and narrow neck open into the upper bowl. Its level rim is the second landing.
  course(granite, 16, [0.72, 0.81], [0.62, 1.03], [0.38, 1.16], [0.29, 2.22], [0.40, 2.32]);
  course(granite, 16, [0.40, 2.32], [0.88, 2.42], [1.20, 2.66]);
  course(cut, 16, [1.20, 2.66], [1.20, 2.75], [0.94, 2.75]);
  pool(teal, 0.94, 2.75, 16);
  // The existing droplets leave at radius 0.55, y = 3.05, just above this flat, sky-lit spring.
  course(wet, 16, [0.67, 2.75], [0.60, 3.02]);
  pool("#afe0dc", 0.60, 3.02, 16);
  col.addRoof(x, z, 2.5, 2.5); // (the top bowl's rim: from the basin, the second jump)
  col.addCircle(x, z, 3.7);
  if (!STYLED) group.add(makeSpray(x, z));
  // stalls
  for (const s of STALLS) {
    M.add("stall-table", mat("#9c6b43"), boxGeo(4, 0.9, 1.6, s.x, 0.45, s.z));
    // Painted board aprons sit inside the blocking envelope, leaving the old timber as their frame.
    // All 36 added triangles per stall join the counter's existing opaque shadow bucket.
    for (const side of [-1, 1]) {
      const apron = (w: number, h: number, y: number, short: boolean) => new THREE.PlaneGeometry(w, h)
        .rotateY(short ? side * Math.PI / 2 : side === 1 ? 0 : Math.PI)
        .translate(s.x + (short ? side * 2.006 : 0), y, s.z + (short ? 0 : side * 0.806));
      for (const short of [false, true]) {
        const w = short ? 1.28 : 3.68;
        M.addVisual("market-apron", mat("#768577"), apron(w, 0.54, 0.46, short));
        for (const y of [0.37, 0.55]) {
          const joint = apron(w, 0.016, y, short);
          joint.translate(short ? side * 0.003 : 0, 0, short ? 0 : side * 0.003);
          M.addVisual("market-joint", mat("#596c60"), joint);
        }
      }
    }
    M.addVisual("market-cap", mat("#c69b6e"), boxGeo(4.012, 0.08, 1.612, s.x, 0.864, s.z));
    for (const [dx, dz] of [[-1.9, -0.7], [1.9, -0.7], [-1.9, 0.7], [1.9, 0.7]]) M.add("stall-pole", mat("#e8e2d6"), cylGeo(0.05, 0.05, 2.6, s.x + dx, 1.3, s.z + dz, 5));
    // the roof tilted about its own middle, then set on the poles' tops (tilted after the move, it turned about the
    // world's origin and hung about 3 m above the stall)
    const roof = boxGeo(4.4, 0.12, 2.2, 0, 0, 0).rotateX(0.08).translate(s.x, 2.6, s.z);
    M.add("stall-roof-" + s.color, mat(s.color), roof);
    col.addRoof(s.x, s.z, 4.4, 2.2); // (boards, not cloth: the second jump lands on it)
    const stock = (g: THREE.BufferGeometry, color: string) => M.addVisual("market-stock", mat(color, { flat: true }), g, false);
    const bouquet = [[0.17, 0.22, 1.19], [-0.12, 0.04, 1.26], [0.15, -0.02, 1.28],
      [0, -0.15, 1.38], [-0.13, 0.17, 1.15]];
    const originalColors = MAPLE_BLOCKS ? undefined : s.goods === "flowers" ? ["#e84a5f", "#ffd166", "#b56576", "#f7a072"]
      : s.goods === "fruit" ? ["#e63946", "#f4a261", "#ffbe0b"] : s.goods === "veg" ? ["#2a9d8f", "#e76f51", "#8ab17d"] : ["#d4a373", "#e9c46a"];
    for (let i = 0; i < 14; i++) {
      const radius = 0.16 + r() * 0.08;
      const px = s.x - 1.6 + (i % 7) * 0.53, pz = s.z - 0.35 + Math.floor(i / 7) * 0.5;
      const g = new THREE.SphereGeometry(radius, 6, 5);
      if (originalColors) {
        const color = originalColors[i % originalColors.length];
        if (s.goods === "bread") {
          g.scale(1.22, 0.68, 0.82).rotateY((i % 3 - 1) * 0.24);
          M.addVisual("loaf-score", mat("#f0d5a5"), new THREE.CircleGeometry(radius * 0.46, 4)
            .scale(0.35, 1, 1).rotateZ(-0.6).rotateX(-Math.PI / 2).translate(px, 1.023 + radius * 0.68, pz), false);
        }
        if (s.goods === "veg") g.scale(0.76, 0.70, 1.18).rotateY(i * 0.4);
        if (s.goods === "flowers") {
          g.scale(0.72, 0.58, 0.72);
          M.addVisual("market-flowers", mat(color, { flat: true }), mumHead(radius * 1.1).rotateY(i).translate(px, 1.08, pz), false);
        }
        if (s.goods === "fruit") M.addVisual("fruit-leaf", mat("#58754b"), new THREE.CircleGeometry(radius * 0.45, 4)
          .scale(1, 0.52, 1).rotateX(-1.12).translate(px + radius * 0.22, 1.016 + radius, pz), false);
        M.add("goods-" + color, mat(color, { flat: true }), g.translate(px, 1.02, pz), false);
        continue;
      }
      if (s.goods === "bread") {
        if (i >= 8) {
          if (i % 2) continue;
          const x = s.x + 0.09 + (i - 8) * 0.332, z = s.z - 0.01 + (i === 10 ? 0.09 : -0.05);
          const angle = -0.90 + (i - 8) * 0.05;
          const loaf = g.scale(2.42, 0.90, 0.93);
          const verts = loaf.attributes.position;
          const chestnut: number[] = [], honey: number[] = [], crumb: number[] = [];
          const triangles = loaf.index!;
          for (let j = 0; j < triangles.count; j += 3) {
            const ring = [triangles.getX(j), triangles.getX(j + 1), triangles.getX(j + 2)];
            // Replace the two middle facets on the aisle side of the honey/crust seam.
            const shoulder = ring.every(a => a % 7 === 1 || a % 7 === 2);
            if (shoulder && Math.min(...ring.map(a => Math.floor(a / 7))) >= 1
              && Math.max(...ring.map(a => Math.floor(a / 7))) <= 3) continue;
            const dest = ring.every((a) => verts.getY(a) > 0.04) ? honey : chestnut;
            for (const a of ring) dest.push(verts.getX(a), verts.getY(a), verts.getZ(a));
          }
          const shoulderPoint = (ring: number, u: number) => new THREE.Vector3().fromBufferAttribute(verts, ring * 7 + 1)
            .lerp(new THREE.Vector3().fromBufferAttribute(verts, ring * 7 + 2), u);
          const halfCut = Math.min(0.155, 0.055 / shoulderPoint(2, 0).distanceTo(shoulderPoint(2, 1)));
          for (const [row, dest] of [[1, honey], [3, chestnut]] as const) {
            const depth = Math.min(0.96, 0.09 / shoulderPoint(2, 0.5).distanceTo(shoulderPoint(row, 0.5)));
            const outline = [new THREE.Vector2(0, 0)];
            const emit = (target: number[], a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2) => {
              const ccw = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0;
              for (const p of ccw === (row === 1) ? [a, b, c] : [a, c, b]) {
                target.push(...shoulderPoint(2, p.x).lerp(shoulderPoint(row, p.x), p.y).toArray());
              }
            };
            for (const u of [0.17, 0.83]) {
              const left = new THREE.Vector2(u - halfCut, 0), tip = new THREE.Vector2(u, depth), right = new THREE.Vector2(u + halfCut, 0);
              outline.push(left, tip, right);
              emit(crumb, left, tip, right);
            }
            outline.push(new THREE.Vector2(1, 0), new THREE.Vector2(1, 1), new THREE.Vector2(0, 1));
            for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outline, [])) emit(dest, outline[a], outline[b], outline[c]);
          }
          const place = (geometry: THREE.BufferGeometry) => geometry.rotateY(angle).translate(x, 0.912 + radius * 0.70, z);
          for (const [pos, paint] of [[chestnut, "#ad7042"], [honey, "#d4a373"], [crumb, "#f0d5a5"]] as const) {
            const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
            g.computeVertexNormals(); stock(place(g), paint);
          }
        } else {
          const x = s.x - 1.53 + (i % 2) * 0.408 + (i > 5 ? 0.43 : 0);
          const z = s.z - 0.43 + Math.floor((i % 6) / 2) * 0.42;
          stock(g.scale(0.91, 0.66, 0.93).translate(x, 0.914 + radius * 0.59, z), i % 2 ? "#d4a373" : "#c48958");
        }
        continue;
      }
      if (s.goods === "veg") {
        const row = Math.floor(i / 7), u = i % 7;
        if (u < 3) {
          const x = s.x - 1.48 + u * 0.51;
          stock(g.scale(1.08, 0.64, 1.04).translate(x, 0.92 + radius * 0.58, pz), "#8ab17d");
          for (const side of [-1, 1]) {
            const leaf = outlineFace([[-0.16, 0], [-0.088, 0.10], [0.07, 0.12], [0.16, 0.02], [0, -0.04]], 0)
              .rotateX(-1.12).rotateY(side * 0.73 + i * 0.2).translate(x + side * 0.081, 1.04 + radius * 0.24, pz + 0.065);
            stock(leaf, side > 0 ? "#517657" : "#62845d");
          }
        } else {
          const pair = (u - 3) >> 1, x = s.x + 0.24 + pair * 0.71 + (u % 2 ? -0.11 : 0.09);
          const carrot = new THREE.ConeGeometry(0.082, 0.50 + (radius - 0.16) * 0.8, 6)
            .rotateX(-Math.PI / 2).rotateY(row ? -0.58 : -0.43).translate(x, 0.997, pz + (u % 2 ? 0 : 0.07));
          stock(carrot, "#df7846");
          if (!(u % 2)) {
            const fan = outlineFace([[-0.10, 0.07], [-0.082, 0.185], [-0.015, 0.139], [0.02, 0.211],
              [0.055, 0.13], [0.118, 0.17], [0.089, 0.044], [0, 0]], 0);
            stock(fan.rotateX(-0.63).rotateY(-0.34).translate(x - 0.126, 0.995, pz + 0.29), "#517657");
          }
        }
        continue;
      }
      if (s.goods === "fruit") {
        const pear = i % 7 >= 4, p = g.attributes.position;
        for (let j = 0; j < p.count; j++) {
          const y = p.getY(j), f = y / radius;
          const shape = pear ? 1.04 - Math.max(0, f + 0.15) * 0.59 : 1.12 + 0.08 * f;
          p.setXYZ(j, p.getX(j) * shape, pear ? y * 1.25 : Math.min(y, radius * 0.70) * 0.90, p.getZ(j) * shape);
        }
        g.computeVertexNormals();
        const y = 0.91 + radius * (pear ? 1.20 : 0.86);
        if ([8, 10, 12].includes(i)) stock(new THREE.CircleGeometry(radius * 0.68, 5)
          .scale(1, 0.54, 1).rotateZ(-0.46).rotateX(-0.78)
          .translate(px + radius * 0.35, y + radius * (pear ? 1.2 : 0.68), pz + 0.028), "#58754b");
        stock(g.translate(px, y, pz), pear ? "#e4b74e" : "#e63946");
        continue;
      }
      if (s.goods === "flowers") {
        const bunch = i % 3, slot = Math.floor(i / 3), cx = s.x + [-1.64, 0.68, 1.55][bunch];
        const [u, depth, height] = bouquet[slot];
        const cz = s.z - (bunch === 0 ? 0.32 : 0);
        const fx = cx + u * (bunch === 0 ? -1 : 1), fz = cz + depth;
        const y = height - (bunch === 1 ? 0.10 : bunch === 0 ? 0.035 : 0);
        const stem = new THREE.PlaneGeometry(0.033, y - 0.92).rotateY(i * 2.39).translate(fx, (y + 0.92) / 2, fz);
        M.addVisual("market-stem", mat("#526c4a"), stem, false);
        const bloom = bunch === 1 ? "#e7b75d" : slot === 0 ? "#e87473" : "#d98a91";
        M.addVisual("market-flowers", mat(bloom, { flat: true }),
          mumHead(radius * 0.76).rotateX(slot === 0 ? 0.60 : 0.29).rotateY(0.3 * slot).translate(fx, y, fz), false);
        // Let the short leaves spread out from the base while the blossoms break the outline.
        const leaf = g.getAttribute("position");
        for (let j = 0; j < leaf.count; j++) {
          const v = leaf.getY(j) / radius, spread = 0.11 + v * 0.03;
          leaf.setXYZ(j, leaf.getX(j) * spread / radius, v * 0.04, leaf.getZ(j) * 0.085 / radius);
        }
        g.computeVertexNormals();
        g.rotateY(i * 2.39).translate(cx + (fx - cx) * 0.33 - px, 0.944 - 1.02, cz + depth * 0.37 - pz);
      }
      g.translate(px, 1.02, pz);
      M.replaceVisual("goods-#526c4a", mat("#526c4a", { flat: true }), g,
        new THREE.SphereGeometry(radius, 6, 5).scale(0.72, 0.58, 0.72).translate(px, 1.02, pz), false);
    }
    col.addBox(s.x, s.z, 4.2, 1.8);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: textTexture({ flowers: "Flowers", fruit: "Fresh Fruit", veg: "Farm Veggies", bread: "Bakery" }[s.goods] || "", { bg: "#fffaf0", fg: "#5a3a25", w: 256, h: 64 }) }));
    sign.position.set(s.x, 2.2, s.z + 1.12);
    group.add(sign);
  }
  // benches around the fountain, their backs to it (Rosa sits on the south-west one, facing south)
  for (const [bx, bz, rot] of [[18, -23.2, Math.PI], [30, -22.6, Math.PI], [40, -30, -Math.PI / 2]] as [number, number, number][]) {
    M.add("bench", mat("#9c6b43"), boxGeo(1.8, 0.1, 0.5, 0, 0.5, 0).rotateY(rot).translate(bx, 0, bz));
    M.add("bench", mat("#9c6b43"), boxGeo(1.8, 0.5, 0.08, 0, 0.8, 0.22).rotateY(rot).translate(bx, 0, bz));
    finishPlazaBench(M, bx, bz, rot);
    col.addBox(bx, bz, Math.abs(Math.cos(rot)) * 1.9 + 0.3, Math.abs(Math.sin(rot)) * 1.9 + 0.3);
    // a place on each one facing away from the fountain (Rosa's bench is hers)
    if (bx !== 18) seats.push({ x: bx, z: bz, rot: rot + Math.PI, y: 0.55 });
  }
  // bandstand-ish gazebo
  photo("gazebo", 44, 2.4, -22);
  M.add("gazebo", mat("#ffffff"), cylGeo(3, 3, 0.4, 44, 0.2, -22, 8));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    M.add("gazebo", mat("#ffffff"), cylGeo(0.1, 0.1, 3, 44 + Math.cos(a) * 2.7, 1.7, -22 + Math.sin(a) * 2.7, 6));
  }
  M.add("gazebo-roof", mat("#2e6b3a", { flat: true }), new THREE.ConeGeometry(3.6, 1.8, 8).translate(44, 4.1, -22));
  col.addCircle(44, -22, 3.1);
}

/** The boats at anchor: x, z, heading, colour. */
export const BOATS: [number, number, number, string][] = [[-10, -84, 0.3, "#e45b4f"], [10, -90, -0.6, "#4a7bb7"], [30, -80, 1.2, "#f2c14e"], [-58, -86, 0.1, "#ffffff"], [60, -96, 2.4, "#6fbf73"]];

const coloured = colourMerge;

/** Glass that catches the sky when seen at a slant (brighter towards the edges of the view): windows read as glass. */
function reflective(m: THREE.Material) {
  if (STYLED || m.userData.reflective) return m;
  m.userData.reflective = true;
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      float slant = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
      totalEmissiveRadiance += vec3(0.5, 0.62, 0.74) * pow(slant, 2.5) * 0.55;`);
  };
  m.needsUpdate = true;
  return m;
}
let boatMat: THREE.MeshLambertMaterial | null = null;

/** Parked car fallbacks in their own colours as one mesh that casts shadows. */
export function makeBoats() {
  boatMat ??= new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  // the hull seen from above: square stern, pointed bow
  const shape = new THREE.Shape();
  shape.moveTo(-1.1, -3); shape.lineTo(1.1, -3); shape.lineTo(1.1, 1.2); shape.quadraticCurveTo(1.0, 2.4, 0, 3.2);
  shape.quadraticCurveTo(-1.0, 2.4, -1.1, 1.2); shape.lineTo(-1.1, -3);
  return BOATS.map(([bx, bz, rot, c], i) => {
    const hull = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: false, curveSegments: 6 }).rotateX(Math.PI / 2).translate(0, 0.55, 0);
    const deck = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false, curveSegments: 6 }).rotateX(Math.PI / 2).scale(0.9, 1, 0.9).translate(0, 0.62, 0);
    const stripe = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false, curveSegments: 6 }).rotateX(Math.PI / 2).scale(1.015, 1, 1.008).translate(0, 0.37, 0);
    const parts: [THREE.BufferGeometry, string][] = [
      [hull, c], [stripe, c === "#ffffff" ? "#2f6db5" : "#ffffff"], [deck, "#c9a27a"],
      [new THREE.BoxGeometry(0.85, 0.3, 0.43).translate(0, 0.77, -2.24), "#ad805b"],
      [new THREE.BoxGeometry(0.045, 0.045, 0.8).translate(0.05, 1.4, -2.5), "#55595e"], // stern tiller, in the helmsman’s grip
      [new THREE.BoxGeometry(1.4, 0.9, 1.8).translate(0, 1.05, -0.6), "#f4f6f8"],
      [new THREE.BoxGeometry(1.42, 0.3, 1.3).translate(0, 1.2, -0.45), "#5f8fb0"], // the cabin's windows
    ];
    if (i === 0) {
      const roof = new THREE.BoxGeometry(1.6, 0.08, 2).translate(0, 1.54, -0.6);
      // Replace the -Y face with the dark underside so the overhang reads from the stern.
      const faces = roof.index!.array;
      roof.setIndex([...faces.slice(0, 18), ...faces.slice(24)]);
      roof.clearGroups();
      parts.push(
        [new THREE.PlaneGeometry(0.9, 0.32).rotateY(Math.PI).translate(0, 1.2, -1.502), "#456778"],
        [roof, "#f4f1ea"],
        [new THREE.PlaneGeometry(1.6, 2).rotateX(Math.PI / 2).translate(0, 1.5, -0.6), "#365361"],
        [new THREE.CylinderGeometry(0.018, 0.029, 0.6, 5).translate(0, 1.88, 0.24), "#dddddd"],
      );
    } else {
      parts.push([new THREE.CylinderGeometry(0.05, 0.05, 5, 5).translate(0, 3, 0.4), "#dddddd"]);
    }
    const mesh = new THREE.Mesh(coloured(parts), boatMat!);
    mesh.position.set(bx, 0, bz);
    mesh.rotation.y = rot;
    mesh.castShadow = true;
    mesh.userData.boat = { phase: i * 1.7, rot };
    markTownBoat(mesh, hull, `anchored-${i + 1}`, c, 0.62, [-0.16, -2.16]);
    return mesh;
  });
}

/** The fountain's spray: droplets that leave the top bowl all round and fall into the basin (one instanced mesh,
 *  moved by `spray.update`). */
const sprays: ((t: number) => void)[] = [];
/** The places to sit, gathered while the town is built (Town.seats). */
const seats: Seat[] = [];
/** The street lamps (x, z, on an east–west street?) and the trees, gathered for the fall decor (maple.ts). */
const lamps: [number, number, boolean][] = [];
const treeSpots: { x: number; z: number; s: number; color: string }[] = [];
/** Small details in their own colours (flower boxes, bikes), merged into one mesh at the end. */
const details: [THREE.BufferGeometry, THREE.ColorRepresentation][] = [];
function makeSpray(x: number, z: number) {
  const N = 60;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 6, 4).scale(1, 1.6, 1), new THREE.MeshLambertMaterial({ color: "#eefaff", emissive: "#5aa6bd" }), N);
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  drops.frustumCulled = false;
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  sprays.push((t) => {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + (i % 3) * 0.7, u = (t / 1.3 + (i * 0.618) % 1) % 1;
      const r = 0.55 + 1.75 * u, y = 3.05 + 0.6 * u - 2.85 * u * u;
      p.set(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
      sc.setScalar(1 - u * 0.4);
      drops.setMatrixAt(i, m4.compose(p, q, sc));
    }
    drops.instanceMatrix.needsUpdate = true;
  });
  return drops;
}

/** Flowers in the park and in front of the houses: little coloured blooms in small clumps (one instanced mesh). */
function makeFlowers(r: () => number) {
  const spots: [number, number][] = [];
  const clump = (x: number, z: number, n: number, spread: number) => { for (let i = 0; i < n; i++) spots.push([x + (r() - 0.5) * spread, z + (r() - 0.5) * spread]); };
  for (let i = 0; i < 26; i++) {
    const x = PARK.x1 + 3 + r() * (PARK.x2 - PARK.x1 - 6), z = PARK.z1 + 3 + r() * (PARK.z2 - PARK.z1 - 6);
    if (Math.hypot(x - 108, z + 36) < 9) continue; // not in the pond
    clump(x, z, 7 + Math.floor(r() * 6), 1.6);
  }
  for (const b of BUILDINGS) {
    if (b.style !== "house") continue;
    const { n: nn, t, halfDepth, halfWidth } = faceInfo(b);
    for (const sd of [-1, 1]) {
      const off = sd * (halfWidth - 1.2), out = halfDepth + 1.1;
      clump(b.x + nn[0] * out + t[0] * off, b.z + nn[1] * out + t[1] * off, 6, 1.0);
    }
  }
  const palette = ["#e84a5f", "#f2c14e", "#ffffff", "#b07cd8", "#ff8fab", "#f08a3c"];
  const blooms = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.085, 0).translate(0, 0.16, 0), new THREE.MeshLambertMaterial({ flatShading: true }), spots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  spots.forEach(([x, z], i) => {
    blooms.setMatrixAt(i, m4.compose(p.set(x, 0, z), q, s.setScalar(0.8 + r() * 0.6)));
    blooms.setColorAt(i, new THREE.Color(palette[Math.floor(r() * palette.length)]));
  });
  return blooms;
}

/** A few gulls circling over the harbour, flapping now and then and gliding. */
function makeGulls(group: THREE.Group) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
  const wing = (s: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.18, s * 0.95, 0.35, 0, 0, 0, -0.16], 3));
    g.computeVertexNormals();
    return g;
  };
  const geo = coloured([
    [wing(1), "#f4f6f8"], [wing(-1), "#f4f6f8"],
    [new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0.72, 0.266, 0.05, 0.95, 0.35, 0, 0.75, 0.277, -0.06, -0.72, 0.266, 0.05, -0.95, 0.35, 0, -0.75, 0.277, -0.06], 3)), "#3a3f45"], // dark wing tips
    [new THREE.SphereGeometry(0.11, 6, 4).scale(1, 0.8, 2.2), "#ffffff"],
  ]);
  return Array.from({ length: 5 }, (_, i) => {
    const g = new THREE.Mesh(geo, m);
    g.userData.gull = { cx: -30 + i * 14, cz: -78 - (i % 2) * 8, r: 9 + i * 2.5, h: 10 + (i % 3) * 2.2, w: (i % 2 ? 1 : -1) * (0.22 + i * 0.03), a: i * 1.3 };
    g.scale.setScalar(1.2);
    group.add(g);
    return g;
  });
}

function finishPierDeck(deck: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>) {
  const original = deck.geometry, p = original.attributes.position, n = original.attributes.normal;
  const sides: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    if (n.getY(i) > 0.99) continue;
    for (let j = i; j < i + 3; j++) sides.push(p.getX(j), p.getY(j), p.getZ(j));
  }
  const edge = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(sides, 3));
  const parts: [THREE.BufferGeometry, THREE.ColorRepresentation][] = [[visualOnly(edge), "#ad8057"]];
  const plank = (x0: number, x1: number, d: number, z: number, color: string) =>
    parts.push([visualOnly(new THREE.PlaneGeometry(x1 - x0, d).rotateX(-Math.PI / 2)
      .translate((x0 + x1) / 2, 0.3, z)), color]);
  for (const [w, start, length] of [[4.4, -72, 10], [22, -88, 16]]) {
    const d = length / 16, x0 = -30 - w / 2, x1 = -30 + w / 2;
    for (let i = 0; i < 16; i++) {
      const z = start + d * (i + 0.5), color = i % 2 ? "#d6a370" : "#c59565";
      if (i % 4 === 1 && w === 4.4) {
        const joint = -30.9 + (i % 3) * 0.75;
        plank(x0, joint - 0.019, d, z, color);
        plank(joint - 0.019, joint + 0.019, d, z, "#ab7a52");
        plank(joint + 0.019, x1, d, z, color);
      } else plank(x0, x1, d, z, color);
    }
  }
  const drawCount = parts.reduce((n, [g]) => n + (g.index?.count ?? g.attributes.position.count), 0);
  parts.push([original, "#936f4d"]);
  const geometry = colourMerge(parts);
  mergeCollisionRanges(geometry, parts.map(([g]) => g));
  geometry.setDrawRange(0, drawCount);
  geometry.setAttribute("emi", new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3));
  deck.geometry = geometry;
  deck.material = bakedMaterial();
}

function addHarbor(M: Merger, col: Colliders, group: THREE.Group, r: () => number, photo: AddPhotoSpot) {
  // pier walkway and deck
  const wood = mat("#b8895a");
  M.add("pier", wood, boxGeo(4.4, 0.3, 14, -30, 0.15, -69));
  M.add("pier", wood, boxGeo(22, 0.3, 16, -30, 0.15, -80));
  // Coastal siding on the actual restaurant, distinct from the distant open-sea shore model.
  // Avoid pier-* keys: those are retained separately by M.build. These 72 triangles share town-solid buckets.
  const restaurant = BUILDINGS.find((b) => b.id === "pier")!;
  const shoreZ = restaurant.z - restaurant.d / 2;
  const siding = mat("#c3c1aa"), joints = mat("#a0a391");
  const seaward = (w: number, h: number, x: number, y: number, offset = 0) => new THREE.PlaneGeometry(w, h)
    .rotateY(Math.PI).translate(restaurant.x + x, y, shoreZ - 0.016 - offset);
  M.addVisual("harbor-siding", siding, seaward(restaurant.w, 2.6, 0, 1.8));
  for (const side of [-1, 1]) {
    const end = (h: number, y: number, offset = 0) => new THREE.PlaneGeometry(2, h).rotateY(side * Math.PI / 2)
      .translate(restaurant.x + side * (restaurant.w / 2 + 0.016 + offset), y, shoreZ + 1);
    M.addVisual("harbor-siding", siding, end(2.6, 1.8));
    for (const y of [0.60, 0.78, 0.96]) M.addVisual("harbor-siding-joint", joints, end(0.018, y, 0.003));
    M.addVisual("harbor-corner", mat("#d0b99b"), seaward(0.24, 5.1, side * (restaurant.w / 2 - 0.12), 3.05, 0.006));
  }
  for (const y of [0.60, 0.78, 0.96]) M.addVisual("harbor-siding-joint", joints, seaward(restaurant.w, 0.018, 0, y, 0.003));
  for (let y = 1.32; y < 5.7; y += 0.32) {
    const lower = y < 3.1;
    M.addVisual(lower ? "harbor-clapboard-lower" : "harbor-clapboard-upper", lower ? joints : mat("#cbd4d2"), seaward(restaurant.w, 0.018, 0, y, 0.003));
  }
  for (const y of [3.25, 5.78]) M.addVisual("harbor-trim", mat("#d0b99b"), seaward(restaurant.w, 0.12, 0, y, 0.006));
  if (MAPLE_BLOCKS) {
    for (const x of [-2.30, 0, 2.30]) {
      M.addVisual("harbor-dining", mat("#e1d6bc"), seaward(2.06, 1.48, x, 4.51, 0.012), false);
      M.addVisual("harbor-dining", mat("#7197a0"), seaward(1.83, 0.72, x, 4.79, 0.015), false);
      M.addVisual("harbor-dining", mat("#628790"), seaward(1.83, 0.47, x, 4.163, 0.016), false);
    }
    M.addVisual("harbor-dining", mat("#97795a"), seaward(6.91, 0.16, 0, 3.756, 0.018), false);
  }
  // The dock faces remain below its walking surface and inside its existing edge colliders.
  for (const [h, y, color] of [[0.14, 0.19, "#756b59"], [0.075, 0.048, "#52645f"]] as const) {
    M.addVisual("harbor-deck-" + color, mat(color), new THREE.PlaneGeometry(22, h).rotateY(Math.PI).translate(-30, y, -88.012));
    for (const side of [-1, 1]) M.addVisual("harbor-deck-" + color, mat(color), new THREE.PlaneGeometry(16, h)
      .rotateY(side * Math.PI / 2).translate(-30 + side * 11.012, y, -80));
  }
  // the posts: the row along the beach side stands up over the boards like mooring posts (one hops from post to post:
  // ledges.ts), the far row is cut off at the deck
  for (let i = -10; i <= 10; i += 2.5) {
    M.add("pier-post", mat("#7a5a3a"), cylGeo(0.2, 0.2, 2, -30 + i, -0.6, -88, 6));
    // (not the one in the middle of the boardwalk)
    if (i === 0) M.add("pier-post", mat("#7a5a3a"), cylGeo(0.2, 0.2, 2, -30, -0.72, -72, 6));
    else M.add("pier-post", mat("#7a5a3a"), cylGeo(0.22, 0.22, 2.4, -30 + i, -0.35, -72, 8));
  }
  for (const s of [-1, 1]) {
    const x = -30 + s * 2.15, ivory = mat("#f4f1ea");
    const slab = boxGeo(0.1, 1, 14, x, 0.8, -69);
    if (!MAPLE_BLOCKS) M.add("pier-rail", ivory, slab);
    else {
      M.replaceVisual("pier-rail", ivory, boxGeo(0.1, 0.15, 14, x, 1.225, -69), slab);
      M.addVisual("pier-rail", ivory, boxGeo(0.082, 0.11, 14, x, 0.60, -69));
      for (let i = 0; i < 6; i++)
        M.addVisual("pier-rail", ivory, boxGeo(0.1, 0.8498, 0.12, x, 0.7251, -75.94 + i * 13.88 / 5));
    }
  }
  // (each on its rail, and a ledge for the player: the rail's height is read there, and a jump from the boards gets
  // onto it and down to the beach beside the pier; from the sand it is too high: ledges.ts)
  // (the last of each, by the restaurant's front and under its awning, stays the wall it was)
  // Both sections are also used by the occupied-car clearance check on the boards.
  for (const rx of [-32.15, -27.85]) {
    col.addBox(rx, -67.5, 0.2, 11, "ledge").deckRail = true;
    col.addBox(rx, -74.5, 0.2, 3, "edge").deckRail = true;
  }
  // (one walks on the boards, not on the sand sloping away under them: water.ts)
  DECKS.push({ x0: -32.3, x1: -27.7, z0: -76.1, z1: -62, y: 0.3 }, { x0: -41.3, x1: -18.7, z0: -88.4, z1: -72, y: 0.3 });
  // pier deck area is walkable: remove the sea collider there by leaving a gap (see buildTown); add deck edges
  col.addBox(-41.2, -80, 0.3, 16, "edge"); col.addBox(-18.8, -80, 0.3, 16, "edge"); col.addBox(-30, -88.2, 22, 0.3, "edge");
  // (the beach side's edge is a wall for the passers-by and the way-finding, a ledge with its posts for the player:
  // one jumps up onto the boards from the sand and hops along the posts, ledges.ts)
  col.addBox(-37.5, -72.2, 7.6, 0.3, "ledge"); col.addBox(-22.5, -72.2, 7.6, 0.3, "ledge");
  if (!LIGHTHOUSE_ISLAND) {
    // lighthouse on rocks
    const { x, z } = LIGHTHOUSE;
    for (let i = 0; i < 9; i++) {
      const g = new THREE.DodecahedronGeometry(2 + r() * 2.5, 0).translate(x + (r() - 0.5) * 10, 0, z + (r() - 0.5) * 8);
      M.add("rocks", mat("#8d8f93", { flat: true }), g);
    }
    M.add("lighthouse", mat("#f5f5f0"), cylGeo(1.9, 2.6, 16, x, 9, z, 16));
    for (const y of [4, 10]) M.add("lighthouse-red", mat("#c8392f"), cylGeo(2.35 - y * 0.03, 2.45 - y * 0.03, 2.4, x, y, z, 16));
    M.add("lighthouse-top", mat("#fff2b0", { emissive: "#c9a53a" }), cylGeo(1.5, 1.5, 2, x, 18, z, 12));
    M.add("lighthouse-cap", mat("#c8392f", { flat: true }), new THREE.ConeGeometry(2, 2, 12).translate(x, 20, z));
  }
  // boats: each one mesh (a hull with a pointed bow, a deck, a cabin, a mast) that rocks on the water (see update)
  if (STYLED) {
    for (const [bx, bz, rot, c] of BOATS) {
      const hull = new THREE.BoxGeometry(2.2, 0.9, 6); hull.rotateY(rot); hull.translate(bx, 0.1, bz);
      M.add("boat-" + c, mat(c, { flat: true }), hull);
      M.add("boat-cabin", mat("#f4f6f8"), boxGeo(1.4, 0.9, 1.8, 0, 0, 0).rotateY(rot).translate(bx, 1, bz));
      M.add("boat-mast", mat("#ddd"), cylGeo(0.05, 0.05, 5, bx, 3, bz, 5));
    }
  } else for (const b of makeBoats()) group.add(b);
  // beach umbrellas and seagull-free calm
  for (const [ux, uz, c] of [[-80, -67, "#e45b4f"], [-60, -68, "#f2c14e"], [40, -67, "#4a7bb7"], [70, -68, "#e45b4f"]] as [number, number, string][]) {
    photo("umbrella", ux, 2.2, uz);
    M.add("umbrella", mat(c, { flat: true }), new THREE.ConeGeometry(1.6, 0.7, 8).translate(ux, 2.4, uz));
    M.add("umbrella-pole", mat("#ddd"), cylGeo(0.04, 0.04, 2.4, ux, 1.2, uz, 5));
    col.addCircle(ux, uz, 0.1);
    M.add("towel", mat("#ffffff"), boxGeo(1, 0.03, 1.9, ux + 1, 0.02, uz + 0.5), false);
  }
  void group;
}

/** A 4.5 × 0.75 m brick inset along the east–west cab. The cream curb line turns back at both end stones. */
function addTaxiPaving(M: Merger) {
  const paver = (along: number, across: number, w: number, d: number, color: string) => {
    const face = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
    M.add("taxi-paving", mat(color), face.translate(TAXI.x + along, 0.030, TAXI.z + 2.4 + across), false);
  };
  const half = 2.25, depth = 0.75, stone = 0.28, keyline = MAPLE_BLOCKS ? 0.18 : 0.10;
  const field = 2 * (half - stone - keyline);
  for (const end of [-1, 1]) {
    paver(end * (half - stone / 2), 0, stone, depth, "#52606a");
    paver(end * (field + keyline) / 2, 0, keyline, depth, "#ecd6ab");
  }
  paver(0, -(depth - keyline) / 2, field, keyline, "#ecd6ab");
  for (let i = 0; i < 6; i++) {
    // Narrow open joints reveal the brick walk 22 mm below the inset.
    paver(((i + 0.5) / 6 - 0.5) * field, keyline / 2, field / 6 - 0.025, depth - keyline,
      i % 3 === 1 ? "#b67741" : "#bb7942");
  }
}

function addTransport(M: Merger, col: Colliders, group: THREE.Group, photo: AddPhotoSpot) {
  addTaxiPaving(M);
  const taxiSign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshBasicMaterial({ map: textTexture("TAXI", { bg: "#f5c518", fg: "#222", w: 256, h: 96 }) }));
  // (on the street side of the airport canopy's last post: behind it, the post stood in front of its word)
  taxiSign.position.set(126.5, 2.4, 0.55); taxiSign.rotation.y = Math.PI;
  M.add("sign-pole", mat("#9aa5ad"), cylGeo(0.05, 0.05, 2.5, 126.5, 1.25, 0.6, 6));
  col.addCircle(126.5, 0.6, 0.1);
  group.add(taxiSign);
  // bus stop shelter
  const b = BUS_STOP;
  photo("bus_stop", b.x, 1.7, b.z);
  M.add("bus-shelter", mat("#2f3a40"), boxGeo(3.6, 0.12, 1.6, b.x, 2.6, b.z));
  // (a roof to stand on: the second jump reaches it, from the street or up through it from the bench: ledges.ts)
  col.addRoof(b.x, b.z, 3.6, 1.6);
  // the roof rests on two posts at the ends of the back glass (inside its collider, so the sidewalk stays open)
  for (const s of [-1, 1]) M.add("bus-shelter", mat("#2f3a40"), boxGeo(0.1, 2.55, 0.1, b.x + s * 1.75, 1.275, b.z + 0.75));
  M.add("bus-glass", mat("#bfe3f2", { transparent: 0.45 }), boxGeo(3.58, 2.2, 0.06, b.x, 1.4, b.z + 0.75), false);
  M.add("bench", mat("#9c6b43"), boxGeo(2.4, 0.1, 0.45, b.x, 0.5, b.z + 0.4));
  // solid, only its back half, so Frank's talk spot under the shelter's roof stays open
  col.addBox(b.x, b.z + 0.55, 2.4, 0.18);
  col.addBox(b.x, b.z + 0.75, 3.6, 0.2);
  const busSign = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: textTexture("BUS", { bg: "#1f6f78", fg: "#fff", w: 128, h: 128 }) }));
  // (clear of the shelter's roof, which cut its corner)
  busSign.position.set(b.x - 2.6, 2.6, b.z - 0.19);
  // read from the street too, a face either side of the pole (a plane shows one face: the street saw its back)
  const busBack = busSign.clone();
  busBack.position.z = b.z - 0.31; busBack.rotation.y = Math.PI;
  group.add(busBack);
  M.add("sign-pole", mat("#9aa5ad"), cylGeo(0.05, 0.05, 3, b.x - 2.6, 1.5, b.z - 0.25, 6));
  col.addCircle(b.x - 2.6, b.z - 0.25, 0.1);
  group.add(busSign);
  // rail tracks and a waiting train south of the station
  for (let tx = -104; tx < 126; tx += 1.2) M.add("sleeper", mat("#6b4f3a"), boxGeo(0.25, 0.12, 2.6, tx, 0.06, 86), false);
  for (const s of [-0.75, 0.75]) M.add("rail", mat("#9aa5ad"), boxGeo(230, 0.14, 0.12, 11, 0.16, 86 + s), false);
  const train = mat(MAPLE_BLOCKS ? "#bc4336" : "#c0392b", { flat: true });
  for (let i = 0; i < 4; i++) {
    const cx = 30 + i * 14.6, glass = mat("#9ccbe6", { emissive: "#1b3a4c" });
    const body = boxGeo(14, 3.2, 3, cx, 1.9, 86);
    if (MAPLE_BLOCKS) M.replaceVisual("train", train, boxGeo(14, 3.5 - 0.78, 3, cx, (3.5 + 0.78) / 2, 86), body);
    else M.add("train", train, body);
    const windowBand = boxGeo(12, 0.9, 3.05, cx, 2.3, 86);
    if (MAPLE_BLOCKS) {
      const windows: THREE.BufferGeometry[] = [];
      for (const side of [-1, 1]) for (const u of [-5.10, -3, -1, 1, 3, 5.10])
        windows.push(new THREE.PlaneGeometry(1.80, 0.9).rotateY(side < 0 ? Math.PI : 0)
          .translate(cx + u, 2.3, 86 + side * 1.525));
      M.replaceVisual("train-win", glass, mergeGeometries(windows, false)!, windowBand, false);
    } else M.add("train-win", glass, windowBand, false);
    const cream = mat("#f4f1ea"), beltY = 1.1, beltHeight = 0.3;
    const belt = boxGeo(14.05, beltHeight, 3.05, cx, beltY, 86);
    if (MAPLE_BLOCKS) {
      const beltSides = belt.clone();
      beltSides.setIndex(Array.from(belt.index!.array.slice(12))); // The two ends are interrupted by the jambs.
      M.replaceVisual("train-stripe", cream, beltSides, belt, false);
      const bogie = mat("#343c40");
      for (const side of [-1, 1]) {
        const rot = side < 0 ? Math.PI : 0;
        for (const truck of [-4.25, 4.25]) {
          M.addVisual("train-inlay", bogie, new THREE.PlaneGeometry(2.1, 0.26).rotateY(rot)
            .translate(cx + truck, 0.653, 86 + side * 1.23), false);
          for (const wheel of [-0.67, 0.67])
            M.addVisual("train-inlay", mat("#485155"), new THREE.CircleGeometry(0.35, 8).rotateY(rot)
              .translate(cx + truck + wheel, 0.58, 86 + side * 0.91), false);
        }
        const end = (w: number, h: number, y: number, out: number, across = 0) => new THREE.PlaneGeometry(w, h)
          .rotateY(side * Math.PI / 2).translate(cx + side * out, y, 86 + across);
        const doorWidth = 0.68, gap = doorWidth / 2 + 0.11, beltHalf = 1.525;
        M.addVisual("train-inlay", mat("#5a3432"), end(1.08, 1.91, 1.735, 7.004), false);
        M.addVisual("train-inlay", bogie, end(doorWidth, 1.75, 1.655, 7.008), false);
        M.addVisual("train-inlay", mat("#819caa"), end(0.36, 0.59, 1.91, 7.011), false);
        M.addVisual("train-stripe", cream, end(doorWidth, beltHeight, beltY, 7.012), false);
        for (const edge of [-1, 1]) M.addVisual("train-stripe", cream,
          end(beltHalf - gap, beltHeight, beltY, 7.025, edge * (beltHalf + gap) / 2), false);
      }
    } else M.add("train-stripe", cream, belt, false);
  }
  col.addBox(52, 86, 60, 3.2);
  // gas station canopy and pumps
  if (!GAS_FORECOURT) return;
  const { x, z, width, depth } = GAS_FORECOURT;
  M.add("gas-canopy", mat("#f4f4f4"), boxGeo(width, 0.6, depth, x, 5, z));
  M.add("gas-canopy-trim", mat("#d94b3d"), boxGeo(width + 0.1, 0.35, depth + 0.1, x, 4.6, z));
  for (const px of [x - 8, x - 2, x + 4]) {
    M.add("pump", mat(MAPLE_BLOCKS ? "#c34438" : "#d94b3d"), boxGeo(0.9, 1.7, 0.6, px, 0.85, z));
    M.add("pump-screen", mat(MAPLE_BLOCKS ? "#263c39" : "#1d1d1d", { emissive: "#113322" }), boxGeo(0.5, 0.3, 0.62, px, 1.3, z), false);
    if (MAPLE_BLOCKS) {
      for (const side of [-1, 1]) {
        M.addVisual("pump-head-inlay", mat("#eee7d7"), new THREE.PlaneGeometry(0.9, 0.68)
          .rotateY(side === 1 ? 0 : Math.PI).translate(px, 1.36, z + side * 0.301), false);
        M.addVisual("pump-head-inlay", mat("#eee7d7"), new THREE.PlaneGeometry(0.6, 0.68)
          .rotateY(side * Math.PI / 2).translate(px + side * 0.451, 1.36, z), false);
      }
      const hose = [[-0.27, 0.38], [-0.27, 1.15], [-0.19, 1.27], [0.09, 1.27], [0.23, 1.10], [0.23, 0.43],
        [0.14, 0.43], [0.14, 1.07], [0.06, 1.18], [-0.15, 1.18], [-0.18, 1.12], [-0.18, 0.38]];
      const side = px < x ? 1 : -1;
      const pumpSide = (g: THREE.BufferGeometry) => g.rotateY(side * Math.PI / 2).translate(px + side * 0.453, 0, z);
      M.addVisual("pump-head-inlay", mat("#263c39"), pumpSide(outlineFace(hose, 0)), false);
      M.addVisual("pump-head-inlay", mat("#596861"), pumpSide(outlineFace([[0.09, 0.42], [0.26, 0.42], [0.26, 0.62], [0.16, 0.73], [0.09, 0.65]], 0.003)), false);
    }
    M.add("canopy-post", mat("#d9d9d9"), cylGeo(0.18, 0.18, 4.6, px, 2.3, z - 2.5), false);
    col.addBox(px, z, 1.1, 0.8);
  }
  // the station's name on the canopy's front, where the street sees it (the canopy hides the shop's sign behind it from
  // the street).
  const gasName = BUILDINGS.find((b) => b.id === "gas")?.sign;
  if (gasName) {
    const h = MAPLE_BLOCKS ? 0.95 : 0.58, y = MAPLE_BLOCKS ? 5.3 + h / 2 : 5;
    const tex = textTexture(gasName, MAPLE_BLOCKS
      ? { bg: "#f4f1ea", fg: "#ad392e", w: 768, h: 104 }
      : { bg: "#f4f4f4", fg: "#d94b3d", w: 1024, h: 85 });
    const gs = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>(new THREE.PlaneGeometry(7, h),
      new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, toneMapped: false }));
    if (MAPLE_BLOCKS) {
      const brush = (tex.image as HTMLCanvasElement).getContext("2d")!;
      brush.fillStyle = "#f4f1ea"; brush.fillRect(0, 0, 768, 104);
      brush.fillStyle = "#ad392e"; brush.font = "800 76px Nunito, Arial";
      brush.textAlign = "center"; brush.textBaseline = "middle"; brush.fillText(gasName, 384, 35, 700);
      keepSignSurface(gs, new THREE.PlaneGeometry(7, 0.58).translate(0, 5 - y, 0));
    }
    gs.name = "gas-canopy-sign";
    gs.position.set(x, y, z - depth / 2 - 0.06); gs.rotation.y = Math.PI;
    group.add(gs);
  }
  // the pumps' numbers on the canopy's posts, towards the street (on the pumps, the posts hid them from the street)
  for (let i = 0; i < 3; i++) {
    const n = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: textTexture(String(i + 1), { bg: "#ffffff", fg: "#d94b3d", w: 128, h: 128 }) }));
    n.position.set(x - 8 + i * 6, 2.2, z - 2.7); n.rotation.y = Math.PI;
    group.add(n);
  }
}

/** Advanced song P25: Maggie's cherry-red convertible for sale in her drive on Cedar Lane: the top folded down, cream
 *  seats, chrome bumpers and a "FOR SALE $9,000" sign behind the windshield. */
function addMaggiesCar(M: Merger, col: Colliders, group: THREE.Group) {
  const { x, z, rot } = CONVERTIBLE;
  const at = (g: THREE.BufferGeometry) => g.rotateY(rot).translate(x, 0, z);
  const red = mat("#cf1f3a", { flat: true }), cream = mat("#efe3c8"), chrome = mat("#d8dde2");
  M.add("car-convertible", red, at(boxGeo(1.9, 0.62, 4.3, 0, 0.62, 0)));
  M.add("car-convertible", red, at(boxGeo(1.9, 0.12, 1.45, 0, 0.98, 1.4))); // the hood
  M.add("car-convertible", red, at(boxGeo(1.9, 0.12, 0.9, 0, 0.98, -1.7))); // the trunk
  M.add("car-glass", mat("#9ccbe6", { emissive: "#1b3a4c" }), at(boxGeo(1.66, 0.44, 0.06, 0, 1.2, 0.6)), false);
  for (const sx of [-0.42, 0.42]) M.add("car-seat", cream, at(boxGeo(0.6, 0.5, 0.16, sx, 1.16, -0.3)));
  M.add("car-seat", cream, at(boxGeo(1.5, 0.4, 0.16, 0, 1.1, -1.12)));
  M.add("car-top", mat("#2b2b30"), at(boxGeo(1.6, 0.2, 0.5, 0, 1.13, -1.62))); // the soft top, folded
  for (const sz of [-2.17, 2.17]) M.add("car-chrome", chrome, at(boxGeo(1.96, 0.16, 0.12, 0, 0.42, sz)));
  for (const sx of [-0.62, 0.62]) {
    M.add("car-light", mat("#fff6c8", { emissive: "#6b6440" }), at(boxGeo(0.34, 0.15, 0.06, sx, 0.76, 2.16)), false);
    M.add("car-light-red", mat("#d83a3a"), at(boxGeo(0.34, 0.13, 0.06, sx, 0.78, -2.16)), false);
  }
  for (const [wx, wz] of [[-0.9, 1.35], [0.9, 1.35], [-0.9, -1.35], [0.9, -1.35]]) {
    M.add("wheel", mat("#222"), cylGeo(0.36, 0.36, 0.3, 0, 0, 0, 10).rotateZ(Math.PI / 2).translate(wx, 0.36, wz).rotateY(rot).translate(x, 0, z));
  }
  col.addBox(x, z, Math.abs(Math.cos(rot)) * 2 + Math.abs(Math.sin(rot)) * 4.4, Math.abs(Math.sin(rot)) * 2 + Math.abs(Math.cos(rot)) * 4.4, "car");
  // the sign on the windshield, read from the street
  // (bold, on two lines and as big as the windshield allows: the thin one-line script could not be read from the street)
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.4), new THREE.MeshBasicMaterial({ map: textTexture("FOR SALE $9,000", { bg: "#fffaf0", fg: "#c0182f", border: "#853a39", w: 384, h: 134, lines: 2 }) }));
  const off = new THREE.Vector3(0.2, 1.2, 0.645).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
  sign.position.set(x + off.x, off.y, z + off.z);
  sign.rotation.y = rot;
  // (it leans on the dashboard behind the glass: held, for the sign check)
  sign.userData.held = true;
  group.add(sign);
}

function addBackyard(M: Merger, col: Colliders, group: THREE.Group) {
  // Sophie's backyard party: fence, string lights, grill, table
  const bx = -54, bz = 64;
  for (let i = -8; i <= 8; i += 0.5) {
    for (const zz of [bz + 6.5]) M.add("fence", mat("#ffffff"), boxGeo(0.1, 1.2, 0.06, bx + i, 0.6, zz));
  }
  // side fences; the east one has an open garden gate (z bz-4.6 … bz-1.2) reached along the side of the house
  const gate0 = bz - 4.6, gate1 = bz - 1.2;
  for (let j = -5.5; j <= 6.5; j += 0.5) for (const xx of [bx - 8, bx + 8]) {
    if (xx > bx && bz + j > gate0 && bz + j < gate1) continue;
    M.add("fence", mat("#ffffff"), boxGeo(0.06, 1.2, 0.1, xx, 0.6, bz + j));
  }
  col.addBox(bx, bz + 6.5, 16.2, 0.2); col.addBox(bx - 8, bz + 0.5, 0.2, 12);
  col.addBox(bx + 8, (bz - 5.5 + gate0) / 2, 0.2, gate0 - (bz - 5.5));
  col.addBox(bx + 8, (gate1 + bz + 6.5) / 2, 0.2, bz + 6.5 - gate1);
  // gate arch with balloons, so the party is easy to spot from Oak Avenue
  for (const gz of [gate0, gate1]) M.add("gate-post", mat("#ffffff"), boxGeo(0.16, 2.5, 0.16, bx + 8, 1.25, gz));
  M.add("gate-post", mat("#ffffff"), boxGeo(0.16, 0.16, gate1 - gate0 + 0.16, bx + 8, 2.5, (gate0 + gate1) / 2));
  const balloonCols = ["#e84a5f", "#ffd166", "#4a7bb7", "#6fbf73", "#b56576", "#f7a072"];
  balloonCols.forEach((c, i) => {
    const gz = i < 3 ? gate0 : gate1, a = (i % 3) * 2.1;
    const x = bx + 8 + Math.cos(a) * 0.28, y = 2.9 + (i % 3) * 0.22, z = gz + Math.sin(a) * 0.28;
    M.add("balloon-" + c, mat(c), new THREE.SphereGeometry(0.26, 10, 8).scale(1, 1.2, 1).translate(x, y, z));
  });
  // a little sign in the front garden pointing to the party
  M.add("sign-pole", mat("#8a6a4a"), cylGeo(0.05, 0.05, 1.3, bx + 7.6, 0.65, bz - 18.4, 6));
  col.addCircle(bx + 7.6, bz - 18.4, 0.1);
  const partySign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), new THREE.MeshBasicMaterial({ map: textTexture("Party → backyard", { bg: "#fff6e0", fg: "#b5485d", w: 384, h: 128, lines: 2 }) }));
  partySign.position.set(bx + 7.6, 1.35, bz - 18.47);
  partySign.rotation.y = Math.PI;
  group.add(partySign);
  M.add("grill", mat("#2d2d2d"), boxGeo(1.2, 0.9, 0.7, bx + 4.5, 0.9, bz + 3.5));
  col.addBox(bx + 4.5, bz + 3.5, 1.3, 0.8);
  M.add("party-table", mat("#f2efe8"), boxGeo(3, 0.1, 1.2, bx - 3, 0.85, bz + 2));
  M.add("party-table", mat("#7a5a3a"), boxGeo(2.8, 0.8, 1, bx - 3, 0.4, bz + 2));
  col.addBox(bx - 3, bz + 2, 3.1, 1.3);
  if (MAPLE_BLOCKS) {
    const finish = (g: THREE.BufferGeometry, color: string) => M.addVisual("garden-party-finish", mat(color), g, false);
    const end = bx - 1.5, cakeX = end - 0.49, cakeZ = bz + 2.11;
    finish(new THREE.PlaneGeometry(1.08, 0.84).rotateX(-Math.PI / 2).translate(end - 0.54, 0.902, cakeZ), "#bb6460");
    for (const side of [-1, 1]) finish(new THREE.PlaneGeometry(0.42, 0.25)
      .rotateY(Math.PI / 2).translate(end + 0.002, 0.777, cakeZ + side * 0.21), "#bb6460");
    const cakeTop = (radius: number, y: number) => new THREE.CircleGeometry(radius, 6)
      .rotateZ(Math.PI / 6).rotateX(-Math.PI / 2).translate(cakeX, y, cakeZ);
    const cakeSide = (height: number, y: number) => new THREE.CylinderGeometry(0.36, 0.36, height, 6, 1, true)
      .translate(cakeX, y + height / 2, cakeZ);
    finish(cakeTop(0.41, 0.907), "#51453e");
    finish(cakeSide(0.17, 0.907), "#bd845d");
    finish(cakeSide(0.15, 1.077), "#ecd3a4");
    finish(cakeTop(0.36, 1.227), "#ecd3a4");
    const height = (u: number) => 3.25 - Math.sin(u * Math.PI) * 0.6;
    for (const z of [bz - 0.5, bz + 4.5]) for (let i = 0; i < 5; i++) {
      const y0 = height(i / 5), y1 = height((i + 1) / 5), dx = 15.2 / 5;
      for (const side of [-1, 1]) finish(new THREE.PlaneGeometry(Math.hypot(dx, y1 - y0), 0.045)
        .rotateZ(Math.atan2(side * (y1 - y0), dx)).rotateY(side < 0 ? Math.PI : 0)
        .translate(bx - 7.6 + dx * (i + 0.5), (y0 + y1) / 2, z), "#665440");
    }
  }
  const bulbMat = mat("#fff3b0", { emissive: "#b89a2e" });
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const x = bx - 7.5 + t * 15, y = 3.2 - Math.sin(t * Math.PI) * 0.6;
    M.add("bulbs", bulbMat, new THREE.SphereGeometry(0.09, 6, 4).translate(x, y, bz - 0.5), false);
    M.add("bulbs", bulbMat, new THREE.SphereGeometry(0.09, 6, 4).translate(x, y, bz + 4.5), false);
  }
  for (const [px, pz] of [[bx - 7.6, bz - 0.5], [bx + 7.6, bz - 0.5], [bx - 7.6, bz + 4.5], [bx + 7.6, bz + 4.5]]) {
    M.add("canopy-post", mat("#8a6a4a"), cylGeo(0.06, 0.06, 3.3, px, 1.65, pz, 6));
    col.addCircle(px, pz, 0.12);
  }
}

function makeClouds(group: THREE.Group, r: () => number) {
  const clouds: THREE.Group[] = [];
  const cm = STYLED ? cloudMaterial() : new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: "#bcc9d4", flatShading: true });
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const size = 4 + r() * 4;
      const s = new THREE.Mesh(STYLED ? cloudPuff(size) : new THREE.IcosahedronGeometry(size, 0), cm);
      s.position.set(k * 5 - 7, r() * 2, r() * 3);
      s.scale.y = 0.55;
      g.add(s);
    }
    if (IS_REAL) g.visible = false; // the realistic sky paints its own clouds
    g.position.set(-200 + r() * 460, 55 + r() * 25, -160 + r() * 300);
    g.userData.v = 0.6 + r() * 0.8;
    group.add(g);
    clouds.push(g);
  }
  return clouds;
}

export { roundRect };
