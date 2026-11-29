import { expect, it, vi } from "vitest";
import * as THREE from "three";
import { AD_SPOTS, adView } from "../../src/game/ads/spots";
import { AdBoard, BoardAtlas } from "../../src/game/ads/board";
import { TownAds } from "../../src/game/ads/world";
import { PerifoneoTruck, perifoneoRoute } from "../../src/game/ads/truck";
import { buildTown } from "../../src/game/world/town";
import { getInterior } from "../../src/game/world/interiors";
import { ROOM_PEOPLE } from "../../src/game/world/roomPeople";
import { Colliders } from "../../src/game/world/util";
import { TOWN_WEST } from "../../src/game/townCollision";
import { NavGrid } from "../../src/game/nav";
import { floorY } from "../../src/game/water";
import { AIRPORT_EXIT, OUTDOOR_NPCS, ROADS, WORLD } from "../../src/game/world/layout";
import { townCanvasDocument } from "../../tools/town-canvas-stub";
import { opaqueAdScenery } from "../../src/game/ads/audit";
import { READING_VIEWPORTS } from "../../src/game/ads/readingView";
import { CAVE_ZONE, preferredCaveEntry } from "../../src/game/cave/groundsPlan";
import { LOCATIONS } from "../../src/content/locations";
import { CENOTE_TOUR, ROUTE } from "../../src/content/route";
import { SITUATIONS } from "../../src/content/situations/catalog";
import { isTownQuest } from "../../src/content/townQuests";
import { adSentences, loadAds } from "../../src/content/ads";
import { resolveMapPlaces } from "../../src/ui/MapPlaces";
import { isPhone } from "../../src/ui/objective";
import { townBounds, mapPoint } from "../../src/ui/worldMap";
import { useStore } from "../../src/state/store";

it("keeps the board approaches clear and the advertised places on the map", async () => {
  vi.stubGlobal("document", townCanvasDocument());
  vi.stubGlobal("HTMLCanvasElement", class {});
  vi.stubEnv("VITE_RADIO_INDEX", "/songs/index.json");
  try {
    const town = buildTown();
    const walk = new NavGrid(WORLD.minX - TOWN_WEST, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, town.colliders);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
    const ray = new THREE.Raycaster();
    const proxy = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.25, 6, 10), new THREE.MeshBasicMaterial());
    proxy.name = "learner at reading point";
    const problems = [];
    for (const spot of AD_SPOTS) {
      if (!spot.approach) continue;
      const room = spot.zone ? getInterior(spot.zone) : undefined;
      let colliders = room?.colliders;
      if (room && spot.id === "karaoke-booth") {
        colliders = new Colliders();
        colliders.boxes = room.colliders.boxes.slice();
        colliders.circles = room.colliders.circles.slice();
        for (const { x, z, sit } of ROOM_PEOPLE["sunny-cup"]) colliders.addCircle(x, z, sit === undefined ? 0.38 : 0.3);
        expect(room.group.getObjectByName("karaoke-booth")).toBeDefined();
      }
      const nav = room ? new NavGrid(-room.w / 2 - 1, -room.d / 2 - 1, room.w / 2 + 1, room.d / 2 + 3, 0.5, colliders!, 0.35) : walk;
      const [from, to] = spot.approach;
      if (!nav.free(nav.idx(...from))) problems.push(spot.id + " walk start");
      if (!nav.free(nav.idx(...to))) problems.push(spot.id + " walk destination");
      const end = nav.path(...from, ...to, true)?.at(-1);
      if (!end || Math.hypot(end[0] - to[0], end[1] - to[1]) > 0.01) problems.push(spot.id + " walk path");

      scene.clear();
      scene.add(room?.group ?? town.group, proxy);
      proxy.position.set(to[0], (room ? 0 : floorY(...to)) + 0.95, to[1]);
      const meshes = opaqueAdScenery(scene, camera);
      const view = adView(spot), eye = new THREE.Vector3(view.x, view.y, view.z);
      const center = new THREE.Vector3(...spot.position);
      const normal = new THREE.Vector3(Math.sin(spot.facing), 0, Math.cos(spot.facing));
      const right = new THREE.Vector3(normal.z, 0, -normal.x);
      const blockers = new Set<string>();
      const flat = spot.kind === "wall" || spot.kind === "bus-back";
      if (spot.kind === "wall") {
        // Ground-floor sash head is 2.715 m. The trattoria's next sill starts at
        // 4.23 m and the one-storey cantina's cornice starts at 4.85 m.
        expect(spot.position[1] - spot.size[1] / 2).toBeGreaterThan(2.715);
        expect(spot.position[1] + spot.size[1] / 2).toBeLessThan(spot.id === "trattoria-wall" ? 4.23 : 4.85);
      }
      for (const x of [-0.45, -0.25, 0, 0.25, 0.45]) for (const y of [-0.45, -0.25, 0, 0.25, 0.45]) {
        const point = center.clone().addScaledVector(normal, flat ? 0.002 : 0.035)
          .addScaledVector(right, x * spot.size[0]);
        point.y += y * spot.size[1];
        if (spot.kind === "wall") {
          ray.far = 0.045;
          ray.set(point.clone().addScaledVector(normal, 0.02), normal.clone().negate());
          if (!ray.intersectObjects(meshes, false).length) blockers.add("missing stucco backing");
        }
        const direction = point.sub(eye);
        ray.far = direction.length() - 0.025;
        ray.set(eye, direction.normalize());
        const obstruction = ray.intersectObjects(meshes, false)[0]?.object;
        if (obstruction) blockers.add(obstruction.name || obstruction.parent?.name || obstruction.type);
      }
      if (blockers.size) problems.push(spot.id + " printed face: " + [...blockers].join(", "));
      if (spot.id === "mercado-poster") {
        // The window sill projects past the print plane. Check the entire framed edge from straight out.
        const atlas = new BoardAtlas(128, 128, 1);
        const frame = new AdBoard(spot, atlas, 0);
        frame.mesh.geometry.computeBoundingBox();
        frame.mesh.updateMatrixWorld(true);
        const bounds = frame.mesh.geometry.boundingBox!;
        for (const x of [bounds.min.x, bounds.max.x]) for (let y = bounds.min.y; y <= bounds.max.y; y += 0.02) {
          const edge = frame.mesh.localToWorld(new THREE.Vector3(x, y, bounds.max.z));
          ray.set(edge.clone().addScaledVector(normal, 0.5), normal.clone().negate());
          ray.far = 0.5;
          if (ray.intersectObjects(meshes, false).length) {
            problems.push(spot.id + " frame intersects the window trim");
            break;
          }
        }
        frame.dispose();
        atlas.dispose();
      }
    }
    proxy.geometry.dispose();
    proxy.material.dispose();
    expect(problems).toEqual([]);

    const map = {
      locations: LOCATIONS, route: CENOTE_TOUR ? [...ROUTE, CENOTE_TOUR] : ROUTE, catalog: SITUATIONS,
      outdoor: OUTDOOR_NPCS, airport: AIRPORT_EXIT, cenoteTour: CENOTE_TOUR, caveZone: CAVE_ZONE,
      caveEntry: preferredCaveEntry, isTownQuest, isPhone, townBounds, mapPoint,
    };
    const destinations = [...new Set((await loadAds()).flatMap(({ find }) => find ? [find] : []))];
    expect(destinations.filter((id) => !resolveMapPlaces(town.doors, false, map, id).some((place) => place.id === id)))
      .toEqual([]);
  } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
}, 20000);

it("keeps each board and the complete pickup to one material and one mesh", () => {
  vi.stubGlobal("document", townCanvasDocument());
  try {
    const atlas = new BoardAtlas(512, 512, 1);
    for (const spot of AD_SPOTS.filter((spot) => !!spot.approach)) {
      const board = new AdBoard(spot, atlas, 0);
      expect(board.mesh.material).toBe(atlas.material);
      expect(board.mesh.geometry.groups).toHaveLength(0);
      expect(board.mesh.castShadow).toBe(false);
      board.dispose();
    }
    atlas.dispose();
    const truck = new PerifoneoTruck(() => 0.5);
    expect(Array.isArray(truck.mesh.material)).toBe(false);
    expect(truck.mesh.geometry.groups).toHaveLength(0);
    expect(truck.mesh.castShadow).toBe(false);
    truck.dispose();
  } finally { vi.unstubAllGlobals(); }
});

it.each(AD_SPOTS.filter(({ approach }) => approach).map(({ id }) => id))("reads %s from its prompt after the learner turns", async (id) => {
  const deck = await loadAds();
  const spot = AD_SPOTS.find((spot) => spot.id === id)!;
  const ad = deck.find(({ spots }) => spots.includes(spot.kind))!;
  const state = useStore.getState();
  vi.stubGlobal("document", { ...townCanvasDocument(), addEventListener() {}, removeEventListener() {} });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const ads = new TownAds(deck, scene, vi.fn());
  try {
    const [x, z] = spot.approach![1];
    const position = new THREE.Vector3(x, 0, z);
    ads.update({ camera, dt: 0, zone: spot.zone ?? "town", position, observable: false, truckAllowed: false, inSight: () => true });
    const dev = ads.dev(camera, {} as THREE.WebGLRenderer, scene);
    expect(dev.show(spot.id, ad.id)).toBe(true);
    const heading = Math.atan2(spot.position[0] - x, spot.position[2] - z);
    expect(ads.prompt(position, heading, Infinity)?.id).toBe(spot.id);
    expect(ads.prompt(position, heading + Math.PI, Infinity)).toBeUndefined();
    expect(ads.read(spot.id, new THREE.Vector3(x - 100, 0, z))).toBe(false);
    expect(ads.read(spot.id, position)).toBe(true);
    expect(useStore.getState().hud.ad?.id).toBe(ad.id);
  } finally {
    ads.dispose();
    useStore.setState(state);
    vi.unstubAllGlobals();
  }
});

it("dwells on the Read prompt, keeps the card's view, and returns on movement or another prompt", async () => {
  const deck = await loadAds();
  const spot = AD_SPOTS.find(({ id }) => id === "cenote-hut")!;
  const ad = deck.find(({ spots }) => spots.includes(spot.kind))!;
  const state = useStore.getState();
  vi.stubGlobal("document", { ...townCanvasDocument(), addEventListener() {}, removeEventListener() {} });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const ads = new TownAds(deck, scene, vi.fn());
  try {
    const dev = ads.dev(camera, {} as THREE.WebGLRenderer, scene);
    const [x, z] = spot.approach![1];
    const player = new THREE.Vector3(x, floorY(x, z), z);
    const heading = Math.atan2(spot.position[0] - x, spot.position[2] - z);
    const sceneFrame = { camera, dt: 0, zone: "town", position: player, observable: false, truckAllowed: false, inSight: () => true };
    const readingFrame = { ...READING_VIEWPORTS.portrait, zone: "town", player, heading, moving: false, allowed: true,
      reduced: false, scenery: new THREE.Group(), inside: () => false };
    const step = (dt: number, extra: Partial<typeof readingFrame> = {}) => ads.readingView({ ...readingFrame, dt, ...extra });
    const prompt = { kind: "read" as const, label: "Read", adSpotId: spot.id };
    ads.update(sceneFrame);
    expect(dev.show(spot.id, ad.id)).toBe(true);
    state.setHud({ panel: null, prompt });
    expect(step(0, { heading: heading + Math.PI })).toBeUndefined();
    step(0);
    expect(step(0.39)).toBeUndefined();
    expect(step(0.02)?.weight).toBeLessThan(0.05);
    expect(dev.readingView()).toEqual({ active: true, spot: spot.id });
    expect(useStore.getState().hud.adReadingView).toBe(true);
    expect(step(0.6)?.weight).toBe(1);
    expect(ads.read(spot.id, player)).toBe(true);
    ads.update({ ...sceneFrame, dt: 41 });
    expect(step(0.1)?.weight).toBe(1);
    expect(useStore.getState().hud.adReadingView).toBe(true);
    state.setHud({ panel: null });
    expect(step(0.1)?.weight).toBe(1);
    state.setHud({ prompt });
    expect(step(0.1, { moving: true })?.weight).toBeLessThan(1);
    expect(dev.readingView()).toEqual({ active: false, spot: null });
    expect(step(0.6, { moving: true })).toBeUndefined();
    expect(useStore.getState().hud.adReadingView).toBeUndefined();
    step(0);
    expect(step(0.4, { reduced: true })?.weight).toBe(1);
    state.setHud({ prompt: { kind: "enter", label: "Enter" } });
    expect(step(0.13, { reduced: true })).toBeUndefined();
  } finally {
    ads.dispose();
    useStore.setState(state);
    vi.unstubAllGlobals();
  }
});

it("queues a development street pass during a transition and can repeat it immediately", async () => {
  const deck = await loadAds();
  vi.stubGlobal("document", { ...townCanvasDocument(), addEventListener() {}, removeEventListener() {} });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const ads = new TownAds(deck, scene, vi.fn());
  try {
    const renderer = { domElement: { clientWidth: 390, clientHeight: 844 } } as THREE.WebGLRenderer;
    const dev = ads.dev(camera, renderer, scene);
    const frame = { camera, dt: 0, zone: "town", position: new THREE.Vector3(4.8, 0, 16), observable: false,
      truckAllowed: false, inSight: () => false };
    ads.update(frame);
    expect(dev.truckNow()).toBe(true);
    ads.update(frame);
    expect(dev.state().truck).toBeUndefined();
    ads.update({ ...frame, truckAllowed: true });
    const first = dev.state().truck;
    expect(first?.ad).toBe("pc-ad-001");
    ads.update({ ...frame, dt: 2, truckAllowed: true });
    expect(dev.state().truck?.position).not.toEqual(first?.position);
    expect(dev.truckNow()).toBe(true);
    ads.update({ ...frame, truckAllowed: true });
    expect(dev.state().truck).toEqual(first);
  } finally {
    ads.dispose();
    vi.unstubAllGlobals();
  }
});

it("runs the truck on the existing streets, with a delayed first pass and a guarded repeat", () => {
  const route = perifoneoRoute();
  const truck = new PerifoneoTruck(() => 0.5);
  try {
    const onStreet = ({ x1, x2, z1, z2, w }: typeof ROADS[number], { x, z }: THREE.Vector3) =>
      x1 === x2 ? Math.abs(x - x1) <= w / 2 && z >= z1 && z <= z2
        : Math.abs(z - z1) <= w / 2 && x >= x1 && x <= x2;
    expect(route.getPoints(180).every((point) => ROADS.some((road) => onStreet(road, point)))).toBe(true);
    expect(truck.due(209)).toBe(false);
    expect(truck.due(210)).toBe(true);
    truck.start(210);
    expect(truck.update(211, true)).toBe(true);
    expect(truck.update(212, false)).toBe(false);
    expect(truck.mesh.visible).toBe(false);
    expect(truck.due(809)).toBe(false);
    expect(truck.due(810)).toBe(true);
  } finally { truck.dispose(); }
});

it("keeps each heard truck line readable after its voice and queues it behind a pinned caption", async () => {
  const ad = (await loadAds()).find(({ spots }) => spots.includes("truck"))!;
  const [headline, second] = adSentences(ad);
  const ads = Object.assign(Object.create(TownAds.prototype), { truckCaptions: [] });
  vi.useFakeTimers();
  try {
    let finish!: (completed: boolean) => void;
    const playback = new Promise<boolean>((resolve) => { finish = resolve; });
    ads.showTruckCaption(ad, 0, headline, playback);
    const caption = () => useStore.getState().hud.truckAd;
    const first = caption()!;
    vi.advanceTimersByTime(20000);
    expect(caption()).toBe(first);
    finish(true);
    await vi.advanceTimersByTimeAsync(0);
    const hold = Math.round(first.passing.hold * 1000);
    vi.advanceTimersByTime(hold - 1);
    expect(caption()).toBe(first);
    expect(first.passing.tap()).toBe("pin");

    ads.showTruckCaption(ad, 1, second, Promise.resolve(true));
    await vi.advanceTimersByTimeAsync(20000);
    expect(caption()).toBe(first);
    expect(first.passing.tap()).toBe("dismiss");
    expect(caption()?.line).toBe(1);
    const secondHold = Math.round(caption()!.passing.hold * 1000);
    vi.advanceTimersByTime(secondHold - 1);
    expect(caption()?.line).toBe(1);
    vi.advanceTimersByTime(2);
    expect(caption()).toBeUndefined();
  } finally {
    ads.truckCaptions.length = 0;
    ads.clearTruckCaption?.();
    vi.useRealTimers();
  }
});
