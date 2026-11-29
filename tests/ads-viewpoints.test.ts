import { expect, it, vi } from "vitest";
import * as THREE from "three";
import { AD_SPOTS, PLANE_SPOT, adView } from "../src/game/ads/spots";
import { buildTown } from "../src/game/world/town";
import { getInterior } from "../src/game/world/interiors";
import { NavGrid } from "../src/game/nav";
import { CONVERTIBLE, OUTDOOR_NPCS, PARKED_CARS, STATION_BUS, WORLD } from "../src/game/world/layout";
import { SLATE_COVE, filterSlateCoveNav } from "../src/game/world/slateCovePlan";
import { townCanvasDocument } from "../tools/town-canvas-stub";
import { frameAdTow, opaqueAdScenery } from "../src/game/ads/audit";
import { AdBoard, BoardAtlas } from "../src/game/ads/board";
import { READING_VIEWPORTS } from "../src/game/ads/readingView";
import { BannerPlane } from "../src/game/ads/plane";
import { TownAds } from "../src/game/ads/world";
import { loadAds } from "../src/content/ads";
import { Game } from "../src/game/Game";
import { useStore } from "../src/state/store";
import { createTaxiMode, TAXI_APPROACH } from "../src/game/taxi/mode";
import { KaraokeMode } from "../src/game/karaoke/mode";
import { KARAOKE_PROMPT } from "../src/game/karaoke/stage";
import { ModeRegistry } from "../src/game/kit/modes";
import type { ModeHost } from "../src/game/kit/host";
import { Rides } from "../src/game/rides/Rides";
import { CAR } from "../src/game/rides/drive";
import { floorY } from "../src/game/water";
import { ROOM_PEOPLE } from "../src/game/world/roomPeople";

it("keeps the audit walks and the headline sightlines clear in the real town and rooms", () => {
  vi.stubGlobal("document", townCanvasDocument());
  try {
    const town = buildTown();
    const walk = new NavGrid(SLATE_COVE.minX, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, town.colliders);
    filterSlateCoveNav(walk, town.colliders);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
    const ray = new THREE.Raycaster();
    for (const spot of AD_SPOTS) {
      if (!spot.approach) continue;
      const room = spot.zone ? getInterior(spot.zone) : undefined;
      const nav = room ? new NavGrid(-room.w / 2 - 1, -room.d / 2 - 1, room.w / 2 + 1, room.d / 2 + 3, 0.5, room.colliders, 0.35) : walk;
      const [from, to] = spot.approach;
      expect(nav.free(nav.idx(...from)), spot.id + " walk start").toBe(true);
      expect(nav.free(nav.idx(...to)), spot.id + " walk destination").toBe(true);
      expect(nav.path(...from, ...to, true)?.at(-1), spot.id + " walk path").toEqual([...to]);

      scene.clear();
      scene.add(room?.group ?? town.group);
      const meshes = opaqueAdScenery(scene, camera);
      const view = adView(spot);
      const eye = spot.kind === "plane" ? new THREE.Vector3(to[0], view.y, to[1]) : new THREE.Vector3(view.x, view.y, view.z);
      const center = new THREE.Vector3(...spot.position);
      if (spot.kind === "plane") {
        center.x = to[0] - 3;
        center.y -= 0.62;
      }
      const normal = new THREE.Vector3(Math.sin(spot.facing), 0, Math.cos(spot.facing));
      const right = new THREE.Vector3(normal.z, 0, -normal.x);
      // The billboard's artwork is visible below the headline where the street bunting crosses the shot.
      const billboard = spot.kind === "billboard";
      const columns = billboard ? [-0.47, -0.39, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.39, 0.47] : [-0.39, 0, 0.39];
      const rows = billboard ? [-0.34, -0.28, -0.22, -0.16, -0.1, -0.04, 0.02, 0.075, 0.25, 0.43] : [0.075, 0.25, 0.43];
      for (const x of columns) for (const y of rows) {
        const point = center.clone().addScaledVector(normal, 0.05).addScaledVector(right, x * spot.size[0]);
        point.y += y * spot.size[1];
        const direction = point.sub(eye);
        ray.far = direction.length() - 0.025;
        ray.set(eye, direction.normalize());
        const obstruction = ray.intersectObjects(meshes, false)[0]?.object;
        expect(obstruction?.name || obstruction?.type, `${spot.id} sightline (${x}, ${y})`).toBeUndefined();
      }
    }
  } finally { vi.unstubAllGlobals(); }
}, 15000);

it("picks Read at each board and keeps the taxi and microphone actions at their original markers", async () => {
  const before = useStore.getState();
  vi.stubGlobal("document", { ...townCanvasDocument(), addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("HTMLCanvasElement", class {});
  const town = buildTown();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const ads = new TownAds(await loadAds(), scene, vi.fn());
  const position = new THREE.Vector3();
  let zone = "town";
  const rides = Object.assign(Object.create(Rides.prototype), {
    riding: null, modeCars: new Map(),
    list: [CONVERTIBLE, ...PARKED_CARS].map(({ x, z, rot }, i) => ({
      kind: "car", id: `car-${i}`, parked: i > 0, owners: [], m: { x, z, heading: rot, spec: CAR },
    })),
  });
  const modes = new ModeRegistry({ read: () => null, set: vi.fn() });
  const host = { standTaxi: town.parkedCars.taxi, rides: { createModeCar: vi.fn() }, add: vi.fn() } as unknown as ModeHost;
  modes.register(createTaxiMode(host));
  modes.register(new KaraokeMode(host, {
    room: () => zone === "sunny-cup" ? getInterior(zone)?.group ?? null : null, audience: () => [], place: vi.fn(),
  }, { store: { getState: () => ({ musicAvailable: true }) } } as ConstructorParameters<typeof KaraokeMode>[2]));
  const game = Object.assign(Object.create(Game.prototype), {
    ads, rides, modes, town, player: { root: { position } }, hop: { air: false }, diveK: 0,
    coveArt: { ready: false }, objectiveTarget: () => null, caveGuide: { questTarget: () => null },
    quests: { guiding: false }, saveT: 100,
  });
  try {
    const problems: string[] = [];
    before.setHud({ panel: null, prompt: null });
    for (const spot of AD_SPOTS.filter(({ approach, kind }) => approach && kind !== "plane")) {
      zone = spot.zone ?? "town";
      const room = spot.zone ? getInterior(zone) : undefined;
      const [x, z] = spot.approach![1];
      position.set(x, room ? 0 : floorY(x, z), z);
      game.zone = { id: zone, interior: room };
      game.heading = Math.atan2(spot.position[0] - x, spot.position[2] - z);
      game.npcs = (room?.npcs ?? OUTDOOR_NPCS).map(({ npc, x, z, ax, az }) =>
        ({ id: npc, home: { x, z }, approach: ax === undefined || az === undefined ? undefined : { x: ax, z: az } }));
      game.staff = (ROOM_PEOPLE[zone] ?? []).filter(({ says }) => says)
        .map(({ x, z }) => ({ ch: { root: { position: { x, z } } } }));
      // Simulate a walking camera with no sight of the printed face before the close-up.
      ads.update({ camera, zone, dt: 0.13, position, observable: true, planeAllowed: false, inSight: () => false });
      game.updateHud();
      const { prompt } = useStore.getState().hud;
      if (prompt?.adSpotId !== spot.id) problems.push(`${spot.id}: ${prompt?.label ?? "no prompt"}`);
    }
    expect(problems).toEqual([]);
    const bus = AD_SPOTS.find(({ id }) => id === "station-bus-back")!;
    expect(bus.approach![1][1]).toBeLessThan(bus.position[2]);
    expect(bus.position[2]).toBeLessThan(STATION_BUS.z - STATION_BUS.length / 2);
    expect(modes.prompt(TAXI_APPROACH.x, TAXI_APPROACH.z, Infinity)?.id).toBe("taxi");
    zone = "sunny-cup";
    expect(modes.prompt(KARAOKE_PROMPT.x, KARAOKE_PROMPT.z, Infinity, true)?.id).toBe("karaoke");
  } finally {
    ads.dispose();
    useStore.setState(before);
    vi.unstubAllGlobals();
  }
}, 15000);

it("fits both ends of the flying tow at 35 metres in the phone portrait audit", () => {
  vi.stubGlobal("document", townCanvasDocument());
  const atlas = new BoardAtlas(1024, 384, 1);
  const banner = new AdBoard(PLANE_SPOT, atlas, 0);
  const plane = new BannerPlane(banner);
  try {
    const [x] = PLANE_SPOT.approach![1];
    const { y } = adView(PLANE_SPOT);
    plane.start(0);
    plane.update(10.92, true, true);
    const deltaX = x - banner.center.x, deltaY = y - banner.center.y;
    const camera = new THREE.PerspectiveCamera(50, 390 / 844, 0.1, 900);
    camera.position.set(x, y, banner.center.z + Math.sqrt(35 ** 2 - deltaX ** 2 - deltaY ** 2));
    const frame = frameAdTow(camera, 390, 844, banner.mesh, plane.craft);
    expect(frame.inFrame).toBe(true);
    expect(frame.left).toBeGreaterThanOrEqual(13.9);
    expect(frame.right).toBeLessThanOrEqual(376.1);
    expect(frame.left + frame.right).toBeCloseTo(390);
    expect(camera.position.distanceTo(banner.center)).toBeCloseTo(35);
  } finally {
    plane.dispose();
    banner.dispose();
    atlas.dispose();
    vi.unstubAllGlobals();
  }
});

it.each([
  { spotId: "oak-stop", adId: "mh-ad-037", other: { kind: "npc", id: "frank" }, handler: "talkTo" },
  { spotId: "station-bus-back", adId: "mh-ad-004", other: { kind: "exit", id: "exit" }, handler: "exitInterior" },
])("honors Skaityti at $spotId after the nearest action changes", async ({ spotId, adId, other, handler }) => {
  const ads = await loadAds();
  const before = useStore.getState();
  const spot = AD_SPOTS.find((candidate) => candidate.id === spotId)!;
  const [x, z] = spot.approach![1];
  const position = new THREE.Vector3(x, 0, z), zone = spot.zone ?? "town";
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  vi.stubGlobal("document", townCanvasDocument());
  const townAds = new TownAds(ads, scene, () => {});
  const otherAction = vi.fn();
  const game: Game = Object.assign(Object.create(Game.prototype), {
    zone: { id: zone }, player: { root: { position } }, ads: townAds, heading: Math.PI / 2,
    modes: {}, rides: {}, hop: { ground: 0, air: false }, diveK: 0,
    nearest: { ...other, label: "Other action" }, [handler]: otherAction,
  });
  try {
    useStore.getState().setHud({ panel: null });
    townAds.update({ zone, dt: 0, camera, position, observable: false, planeAllowed: false });
    const { show } = townAds.dev(camera, {} as THREE.WebGLRenderer, scene);
    expect(show(spotId, adId)).toBe(true);
    const heading = Math.atan2(spot.position[0] - x, spot.position[2] - z);
    expect(townAds.prompt(position, heading, Infinity)?.id).toBe(spotId);
    expect(townAds.prompt(position, heading + Math.PI, Infinity)).toBeUndefined();
    expect(townAds.prompt(position, heading, 0.5)).toBeUndefined();

    expect(game.readAdSpot(spotId)).toBe(true);
    expect(useStore.getState().hud).toMatchObject({ panel: "ad", ad: { id: adId } });
    expect(otherAction).not.toHaveBeenCalled();

    useStore.getState().setHud({ panel: null });
    game.interact();
    expect(otherAction).toHaveBeenCalledOnce();
    position.z -= 4;
    expect(game.readAdSpot(spotId)).toBe(false);
    expect(useStore.getState().hud.panel).toBeNull();
  } finally {
    townAds.dispose();
    useStore.setState({ hud: before.hud, progress: before.progress });
    vi.unstubAllGlobals();
  }
});

it("dwells on the Read prompt, keeps the card's view, and returns on movement or another prompt", async () => {
  const deck = await loadAds();
  const spot = AD_SPOTS.find(({ id }) => id === "surf-school")!;
  const ad = deck.find(({ spots }) => spots.includes(spot.kind))!;
  const state = useStore.getState();
  vi.stubGlobal("document", { ...townCanvasDocument(), addEventListener() {}, removeEventListener() {} });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const ads = new TownAds(deck, scene, vi.fn());
  try {
    const dev = ads.dev(camera, {} as THREE.WebGLRenderer, scene);
    const [x, z] = spot.approach![1];
    const player = new THREE.Vector3(x, spot.floor ?? 0, z);
    const heading = Math.atan2(spot.position[0] - x, spot.position[2] - z);
    const sceneFrame = { camera, dt: 0, zone: "town", position: player, observable: false, planeAllowed: false, inSight: () => true };
    const readingFrame = { ...READING_VIEWPORTS.portrait, zone: "town", player, heading, moving: false, allowed: true,
      reduced: false, scenery: new THREE.Group(), inside: () => false };
    const step = (dt: number, extra: Partial<typeof readingFrame> = {}) => ads.readingView({ ...readingFrame, dt, ...extra });
    const prompt = { kind: "read" as const, label: "Read", adSpotId: spot.id };
    ads.update(sceneFrame);
    expect(dev.show(spot.id, ad.id)).toBe(true);
    state.setHud({ panel: null, prompt });
    state.setHud({ fade: 1 });
    expect(step(0.6)).toBeUndefined();
    state.setHud({ fade: 0 });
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
