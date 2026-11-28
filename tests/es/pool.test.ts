import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { keepsakeFor } from "@/content/keepsakes";
import { NPCS } from "@/content/npcs";
import { GLOBAL } from "@/content/global";
import { ROUTE } from "@/content/route";
import { SITUATION_BY_ID } from "@/content/situations";
import { buildNlu, type TurnOut } from "@/convo/dialogue";
import { audio } from "@/game/audio";
import { CameraRig } from "@/game/camera";
import { withBackpack } from "@/game/characters";
import { Character } from "@/game/characters/Character";
import type { ModeHost } from "@/game/kit/host";
import { usePool } from "@/game/pool/store";
import { useStore } from "@/state/store";
import { createPoolMode } from "@/game/pool/mode";
import { NavGrid } from "@/game/nav";
import { floorY, POOLS, SWIM, waterY } from "@/game/water";
import { BUILDINGS, OUTDOOR_NPCS, ROADS, SEA_Z, SIDEWALK, WORLD } from "@/game/world/layout";
import { hotelPool } from "@/game/world/mexican";
import { HOTEL_POOL, hotelPoolBounds, hotelPoolKidY, paintHotelPoolPaving, POOL_CIRCLE, POOL_ENTRY, POOL_KIDS, POOL_SITUATION, POOL_TALK } from "@/game/world/pool";
import { groundGeometry, outerGeometry } from "@/game/world/town";
import { THEME } from "@/game/world/theme";
import { Colliders } from "@/game/world/util";
import { learnerItems } from "@/editions/es/learner/walk";
import { playSim } from "../../tools/sim-play";

const sit = SITUATION_BY_ID[POOL_SITUATION];

describe("Hotel Mar Azul's pool", () => {
  const poolCount = POOLS.length;
  afterEach(() => { POOLS.length = poolCount; });

  it("puts the deck on the hotel's grounds, clear of roads, sidewalks and the building", () => {
    expect(THEME.hotelPool).toBe(true);
    const hotel = BUILDINGS.find((b) => b.id === "hotel")!;
    const { x, z, deck } = HOTEL_POOL;
    const west = x - deck.halfWidth, east = x + deck.halfWidth;
    const north = z + deck.north, south = z + deck.south;
    expect(west).toBeGreaterThan(WORLD.minX);
    expect(east).toBeLessThan(hotel.x - hotel.w / 2);
    expect(north).toBeGreaterThan(hotel.z - hotel.d / 2);
    expect(south).toBeLessThan(hotel.z + hotel.d / 2);
    for (const road of ROADS) {
      const width = road.w / 2 + SIDEWALK;
      const horizontal = road.z1 === road.z2;
      const x0 = Math.min(road.x1, road.x2) - (horizontal ? 0 : width);
      const x1 = Math.max(road.x1, road.x2) + (horizontal ? 0 : width);
      const z0 = Math.min(road.z1, road.z2) - (horizontal ? width : 0);
      const z1 = Math.max(road.z1, road.z2) + (horizontal ? width : 0);
      expect(east <= x0 || west >= x1 || south <= z0 || north >= z1, road.name).toBe(true);
    }
  });

  it("clips the flags, coral caps and parasol shade to dry ground and keeps the stair entry flush", () => {
    const basin = hotelPoolBounds(), { x, z, deck } = HOTEL_POOL;
    const outside = (x0: number, z0: number, x1: number, z1: number) =>
      x1 <= basin.x0 || x0 >= basin.x1 || z1 <= basin.z0 || z0 >= basin.z1;
    let pavedArea = 0;
    const flags = new Set<string>();
    paintHotelPoolPaving((x0, z0, x1, z1, color) => {
      expect(outside(x0, z0, x1, z1)).toBe(true);
      expect(x0).toBeGreaterThanOrEqual(x - deck.halfWidth);
      expect(z0).toBeGreaterThanOrEqual(z + deck.north);
      expect(x1).toBeLessThanOrEqual(x + deck.halfWidth);
      expect(z1).toBeLessThanOrEqual(z + deck.south);
      if (color === "#c2b097") pavedArea += (x1 - x0) * (z1 - z0);
      else {
        flags.add(color);
        expect(x1 - x0).toBeLessThanOrEqual(0.9);
        expect(z1 - z0).toBeLessThanOrEqual(0.55);
      }
    });
    expect(flags).toEqual(new Set(["#ddcbab", "#d4bf9d"]));
    expect(pavedArea).toBeCloseTo(2 * deck.halfWidth * (deck.south - deck.north) -
      (basin.x1 - basin.x0) * (basin.z1 - basin.z0));

    const solid: Parameters<typeof hotelPool>[0] = [], flat: typeof solid = [];
    hotelPool(solid, flat, new Colliders());
    const ground = new THREE.Mesh(groundGeometry(), new THREE.MeshBasicMaterial());
    ground.rotation.x = -Math.PI / 2;
    ground.position.set((WORLD.minX + WORLD.maxX) / 2, 0, (SEA_Z - 2 + WORLD.maxZ) / 2);
    ground.updateMatrixWorld();
    const parts = [...solid, ...flat], caps = solid.filter(([, color]) => color === "#bb7958");
    const shades = flat.filter(([, color]) => color === "#b5ada0");
    const cores = flat.filter(([, color]) => color === "#929e96");
    const courses = flat.filter(([, color]) => color === "#b6a58b");
    try {
      expect(caps).toHaveLength(5);
      expect(shades).toHaveLength(2);
      expect(cores).toHaveLength(2);
      expect(courses.length).toBeGreaterThan(40);
      const decoration = [...courses, ...shades, ...cores];
      const triangles = decoration.reduce((count, [g]) => count + (g.index?.count ?? g.attributes.position.count) / 3, 0);
      expect(triangles).toBeLessThanOrEqual(200);
      for (const [g] of decoration) {
        g.computeBoundingBox();
        const { min, max } = g.boundingBox!;
        expect(outside(min.x, min.z, max.x, max.z)).toBe(true);
        expect(max.y).toBeLessThan(0.01);
      }
      for (const [g, color] of [...caps, ...shades]) {
        g.computeBoundingBox();
        const { min, max } = g.boundingBox!;
        expect(outside(min.x, min.z, max.x, max.z)).toBe(true);
        if (color === "#bb7958") {
          expect(max.y - min.y).toBeCloseTo(0.18);
          expect(max.y).toBeCloseTo(0.85);
        } else {
          expect(max.y).toBeLessThan(0.01);
          expect(max.x - min.x).toBeCloseTo(1.6, 1);
          expect(max.z - min.z).toBeCloseTo(0.9, 1);
        }
      }
      const meshes = [ground, ...parts.map(([g]) => new THREE.Mesh(g, ground.material))];
      const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
      for (const dz of [deck.south, POOL_ENTRY.z - z, HOTEL_POOL.halfLength + 0.05]) {
        ray.ray.origin.set(POOL_ENTRY.x, 2, z + dz);
        expect(ray.intersectObjects(meshes, false)[0]?.point.y).toBeCloseTo(0, 5);
      }
    } finally {
      ground.geometry.dispose(); ground.material.dispose();
      for (const [g] of parts) g.dispose();
    }
  });

  it("leaves the water visible through both town ground layers", () => {
    const ground = new THREE.Mesh(groundGeometry());
    ground.position.set((WORLD.minX + WORLD.maxX) / 2, 0, (SEA_Z - 2 + WORLD.maxZ) / 2);
    const grass = new THREE.Mesh(outerGeometry());
    grass.position.set(35, -0.05, SEA_Z + 321);
    for (const mesh of [ground, grass]) {
      mesh.rotation.x = -Math.PI / 2;
      mesh.updateMatrixWorld();
    }
    const down = new THREE.Vector3(0, -1, 0);
    const { x, z } = HOTEL_POOL;
    const ray = new THREE.Raycaster(new THREE.Vector3(x, 2, z), down);
    expect(ray.intersectObjects([ground, grass])).toHaveLength(0);
    ray.set(new THREE.Vector3(x, 2, z + 6), down);
    expect(ray.intersectObjects([ground, grass]).length).toBeGreaterThanOrEqual(2);
    ground.geometry.dispose();
    grass.geometry.dispose();
  });

  it("removes the pool, kids and game when measuring with nopool in dev", async () => {
    vi.stubGlobal("location", new URL("http://localhost/?nopool=1"));
    vi.resetModules();
    try {
      const [{ HOTEL_POOL_ENABLED }, layout, { groundGeometry: disabledGround }, { createPoolMode }] = await Promise.all([
        import("@/game/world/pool"), import("@/game/world/layout"), import("@/game/world/town"), import("@/game/pool/mode"),
      ]);
      expect(HOTEL_POOL_ENABLED).toBe(false);
      expect(layout.OUTDOOR_NPCS.some(({ npc }) => POOL_KIDS.some((kid) => kid === npc))).toBe(false);
      expect(createPoolMode({} as ModeHost)).toBeNull();
      const geometry = disabledGround();
      const terrain = new THREE.Mesh(geometry);
      const { x, z } = HOTEL_POOL;
      const cx = (WORLD.minX + WORLD.maxX) / 2, cz = (SEA_Z - 2 + WORLD.maxZ) / 2;
      const ray = new THREE.Raycaster(new THREE.Vector3(x - cx, cz - z, 2), new THREE.Vector3(0, 0, -1));
      expect(ray.intersectObject(terrain).length).toBeGreaterThan(0);
      geometry.dispose();
    } finally {
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  });

  it("has a walkable entrance and steps, a wading shelf and a swimming end", () => {
    const col = new Colliders();
    const solids: Parameters<typeof hotelPool>[0] = [], flat: typeof solids = [];
    hotelPool(solids, flat, col);
    for (const [geometry] of [...solids, ...flat]) geometry.dispose();
    const { x, z, steps, water } = HOTEL_POOL;
    expect(waterY(POOL_ENTRY.x, POOL_ENTRY.z, 0)).toBeNull();
    const treads = [4.99, 4.6, 4.2, 3.8, 3.3].map((dz) => floorY(x + steps.x, z + dz));
    expect(treads).toEqual([...treads].sort((a, b) => b - a));
    const shelf = water - floorY(POOL_CIRCLE.learner.x, POOL_CIRCLE.learner.z);
    expect(shelf).toBeCloseTo(1.04);
    expect(shelf).toBeLessThan(HOTEL_POOL.swim.out);
    expect(water - floorY(x, z - 3)).toBeGreaterThan(HOTEL_POOL.swim.depth);
    for (const kid of ["vale", "diego"] as const) {
      expect(hotelPoolKidY(kid)).toBe(floorY(POOL_CIRCLE[kid].x, POOL_CIRCLE[kid].z));
      expect(water - hotelPoolKidY(kid)).toBeCloseTo(0.76);
    }
    expect(hotelPoolKidY("santi")).toBeGreaterThan(floorY(POOL_CIRCLE.santi.x, POOL_CIRCLE.santi.z));
    expect(waterY(x, z - 3, 0)).toBe(water);
    expect(water - floorY(x, z - 3)).toBeLessThan(SWIM.dive + 0.7);
    const hotel = BUILDINGS.find((b) => b.id === "hotel")!;
    col.addBox(hotel.x, hotel.z, hotel.w, hotel.d);
    for (const [px, pz, scale] of THEME.ceibas) col.addCircle(px, pz, 0.95 * scale);
    const nav = new NavGrid(WORLD.minX - 50, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, col);
    expect(nav.path(POOL_ENTRY.x, POOL_ENTRY.z + 2, POOL_TALK.x, POOL_TALK.z)).not.toBeNull();
    expect(nav.path(POOL_TALK.x, POOL_TALK.z, x, z - 3)).not.toBeNull();
  });

  it("hides the learner's backpack on ball-game entry and restores it on exit", () => {
    const player = new Character(withBackpack(NPCS.vale.look));
    const rig = new CameraRig(1);
    const place = (x: number, z: number) => player.root.position.set(x, 0, z);
    const mode = createPoolMode({
      player: () => player, rig, place, add() {}, prepare() {}, entered() {}, left() {},
      canStart: () => true, owns: () => true, portrait: () => false,
      fade: (enter: () => void) => { enter(); return true; },
    } as unknown as ModeHost)!;
    try {
      place(POOL_ENTRY.x, POOL_ENTRY.z);
      expect(player.backpackVisible).toBe(true);
      expect(mode.start()).toBe(true);
      expect(player.root.position).toMatchObject(POOL_CIRCLE.learner);
      expect(player.backpackVisible).toBe(false);
      mode.exit(false);
      expect(player.root.position.toArray()).toEqual([POOL_ENTRY.x, 0, POOL_ENTRY.z]);
      expect(player.backpackVisible).toBe(true);
    } finally {
      mode.dispose();
      player.dispose();
    }
  });

  it.each([[false, false], [false, true], [true, false], [true, true]])("sequences a buffered return (touch=%s, slow=%s)", async (touch, slowVoice) => {
    const player = new Character(withBackpack(NPCS.vale.look));
    const rig = new CameraRig(1.6);
    const scene = new THREE.Scene();
    const splash = vi.fn();
    const left = vi.fn();
    const palm = vi.spyOn(audio, "poolPalm").mockImplementation(() => {});
    function deferredVoice() {
      let finish!: (played: boolean) => void;
      const promise = new Promise<boolean>((resolve) => { finish = resolve; });
      return { promise, finish };
    }
    let catchVoice = deferredVoice();
    const goodVoice = deferredVoice();
    const call = vi.spyOn(audio, "playPoolCall").mockImplementation((name) => {
      if (name === "poolCallCatch") return catchVoice.promise;
      if (name === "poolCallGood") return goodVoice.promise;
      return Promise.resolve(true);
    });
    const playback = vi.spyOn(audio, "play").mockResolvedValue(true);
    const teammate = /^¡(Vale|Diego|Santi)!$/;
    const duration = vi.spyOn(audio, "clipDuration").mockImplementation((_voice, _speed, line) => line === "¡Tuya!" || teammate.test(line) ? 0.8 : null);
    const { hud, settings } = useStore.getState();
    useStore.setState({ hud: { ...hud, showTouch: touch }, settings: { ...settings, slowVoice, volume: 0.8 } });
    const progress = structuredClone(useStore.getState().progress);
    const mode = createPoolMode({
      player: () => player, rig, splash, left, prepare() {}, entered() {},
      place: (x: number, z: number, rot: number) => {
        player.root.position.set(x, x === POOL_ENTRY.x && z === POOL_ENTRY.z ? 0 : -1.16, z);
        player.root.rotation.y = rot;
      },
      add: (...objects: THREE.Object3D[]) => scene.add(...objects),
      updatePose: (dt: number) => player.update(dt),
      canStart: () => true, owns: () => true, portrait: () => false, time: () => 0,
      fade: (enter: () => void) => { enter(); return true; },
    } as unknown as ModeHost)!;
    let time = 0;
    const tick = (dt = 1 / 60, x = 0, y = 0) => {
      time += dt;
      mode.update({ dt, time, x, y, brake: false, blocked: false });
    };
    function driftToCall() {
      for (let i = 0; mode.debug().phase !== "play" && i < 810; i++) tick();
      expect(mode.debug()).toMatchObject({ phase: "play", receiver: "learner", height: "normal", seconds: 2.55, directionCalls: 0 });
      expect(usePool.getState()).toMatchObject({ rally: true, help: "first-pass", directionCredit: false });
      expect(mode.debug().opensAt).toBeCloseTo(touch ? 1.8 : 1.95);
      const { direction, directionAt, bufferOpensAt } = mode.debug();
      const x = direction === "left" ? -1 : direction === "right" ? 1 : 0;
      const y = direction === "back" ? -1 : direction === "forward" ? 1 : 0;
      const origin = player.root.position.clone();
      while (mode.debug().phaseTime! < directionAt! - 0.23) tick();
      while (mode.debug().phaseTime! < directionAt! - 0.035) tick(1 / 60, x, y);
      expect(mode.debug().directionCalls).toBe(0);
      expect(player.root.position.distanceTo(origin)).toBeGreaterThan(0.25);
      expect(mode.debug().directions).toBe(0);
      for (let i = 0; (!mode.debug().inRange || !mode.debug().directionCalls) && i < 42; i++) tick(1 / 60, x, y);
      expect(mode.debug()).toMatchObject({ inRange: true, directions: 1, directionCalls: 1, hits: 0 });
      const { material } = scene.getObjectByName("hotel-pool-rings") as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
      const credit = material.uniforms.credit;
      expect(credit.value).toBeGreaterThan(0);
      expect(usePool.getState().directionCredit).toBe(true);
      for (let i = 0; i < 16; i++) tick();
      expect(credit.value).toBe(0);
      expect(usePool.getState().directionCredit).toBe(true);
      expect(mode.debug().directions).toBe(1);
      for (let i = 0; usePool.getState().call !== "catch" && i < 90; i++) tick();
      expect(usePool.getState().call).toBe("catch");
      expect(mode.debug().phaseTime!).toBeGreaterThanOrEqual(bufferOpensAt!);
      expect(mode.debug().phaseTime! - bufferOpensAt!).toBeLessThanOrEqual(1 / 60 + 1e-8);
      expect(mode.debug().canHit).toBe(false);
      expect(playback.mock.calls.some(([, , line]) => line === "¡Tuya!")).toBe(false);
      mode.input(touch ? { kind: "jump" } : { kind: "key", key: " ", repeat: false, keys: new Set() });
      const ready = player.root.position.clone();
      for (let i = 0; mode.debug().flightPhase !== "contact" && i < 8; i++) tick(1 / 60, -x, -y);
      expect(player.root.position.distanceTo(ready)).toBe(0);
      expect(mode.debug()).toMatchObject({ flightPhase: "contact", hits: 0 });
    }
    try {
      expect(mode.start()).toBe(true);
      driftToCall();
      expect(call).toHaveBeenCalledWith("poolCallCatch", slowVoice, undefined);
      expect(player.poolPose?.reach).toBe(1);
      expect(palm).not.toHaveBeenCalled();
      for (let i = 0; i < 5; i++) tick();
      expect(palm).toHaveBeenCalledExactlyOnceWith(1, 0, 0);
      expect(mode.debug()).toMatchObject({ flightPhase: "rally", hits: 1, streak: 1 });
      const ball = scene.getObjectByName("hotel-pool-ball")!;
      const hand = player.rightHand.getWorldPosition(new THREE.Vector3());
      expect(ball.position.distanceTo(hand)).toBeLessThan(0.3);
      expect(usePool.getState()).toMatchObject({ personal: true, pulse: true, call: "catch" });
      const namesSpoken = () => playback.mock.calls.filter(([, , line]) => teammate.test(line));
      const praiseSpoken = () => call.mock.calls.filter(([name]) => name === "poolCallGood");
      for (let i = 0; i < 42; i++) tick();
      expect(praiseSpoken()).toHaveLength(0);
      expect(namesSpoken()).toHaveLength(0);
      expect(usePool.getState().cue).toBeNull();
      catchVoice.finish(true);
      await catchVoice.promise;
      tick();
      expect(praiseSpoken()).toEqual([["poolCallGood", slowVoice, undefined]]);
      expect(usePool.getState().call).toBe("good");
      for (let i = 0; i < 42; i++) tick();
      expect(namesSpoken()).toHaveLength(0);
      expect(usePool.getState().cue).toBeNull();
      goodVoice.finish(true);
      await goodVoice.promise;
      tick();
      expect(namesSpoken()).toHaveLength(1);
      expect(usePool.getState().cue?.key).toBe(`pl_${mode.debug().receiver}`);
      mode.exit(false);
      catchVoice = deferredVoice();
      expect(mode.start()).toBe(true);
      driftToCall();
      mode.exit(false);
      mode.exit(false);
      expect(palm).toHaveBeenCalledTimes(1);
      expect(left).toHaveBeenCalledTimes(2);
      expect(rig.mode).toBe("follow");
      expect(player.poolPose).toBeUndefined();
      expect(player.backpackVisible).toBe(true);
      expect(player.root.position.toArray()).toEqual([POOL_ENTRY.x, 0, POOL_ENTRY.z]);
      expect(usePool.getState().call).toBeNull();
      expect(usePool.getState()).toMatchObject({ rally: false, directionCredit: false });
      catchVoice.finish(true);
      await catchVoice.promise;
      tick();
      expect(praiseSpoken()).toHaveLength(1);
    } finally {
      mode.dispose();
      player.dispose();
      palm.mockRestore();
      call.mockRestore();
      playback.mockRestore();
      duration.mockRestore();
      useStore.setState({ progress, hud, settings });
    }
  });
});

describe("Vale's bonus chat", () => {
  it("is registered off the route at the hotel and includes the pool lines for extraction", () => {
    expect(sit).toMatchObject({ bonus: true, chapter: 9, order: 8, location: "hotel", npc: "vale" });
    expect(ROUTE.some(({ id }) => id === sit.id)).toBe(false);
    expect(keepsakeFor(sit.id)).toBe("balloon");
    for (const npc of POOL_KIDS) {
      expect(OUTDOOR_NPCS.some((spot) => spot.npc === npc)).toBe(true);
      expect(NPCS[npc]).toMatchObject({ informal: true, look: { child: true } });
    }
    expect(NPCS.santi.look.swimRing).toBe(true);
    const items = learnerItems(sit);
    expect(items.some((item) => item.kind === "sent" && item.es === "¡Tuya!")).toBe(true);
    expect(items.some((item) => item.kind === "sent" && item.es === "¡Treinta!")).toBe(true);
  });

  const nlu = buildNlu(sit, GLOBAL, NPCS);
  for (const row of sit.tests ?? []) {
    it(`recognizes ${row.say}`, () => {
      const expected = sit.steps.find(({ id }) => id === row.step)?.expects ?? [];
      const parsed = nlu.parse(row.say, expected, expected).best?.segments[0];
      expect(parsed?.intent).toBe(row.intent);
      if (row.slots) expect(parsed?.slots).toMatchObject(row.slots);
    });
  }

  for (const sim of sit.sims ?? []) {
    it(sim.name, () => {
      const run = playSim(sit, sim, 1);
      const outs: TurnOut[] = [run.start, ...run.turns.map(({ out }) => out)];
      const lines = outs.flatMap(({ lines }) => lines.map(({ lineId }) => lineId));
      const events = outs.flatMap(({ events }) => events);
      expect(run.start.lines[0].lineId).toBe("again");
      expect(run.conv.completed).toBe(sim.expect.complete);
      if (sim.expect.state) expect(run.conv.s).toMatchObject(sim.expect.state);
      expect(run.unused).toBe(0);
      expect(run.openAtCompletion).toEqual([]);
      if (sim.expect.complete) {
        expect(lines.at(-1)).toBe("lets_play");
        expect(events.map(({ name }) => name)).toEqual(["pool"]);
        expect(lines.filter((id) => id === "from_us")).toHaveLength(1);
        expect(lines.filter((id) => id === "my_age").length).toBeLessThanOrEqual(1);
        expect(lines.includes("near")).toBe(sim.expect.state?.from === "near");
        expect(lines.includes("far")).toBe(sim.expect.state?.from === "far");
      } else {
        expect(lines.at(-1)).toBe("bye");
        expect(events).toEqual([]);
      }
    });
  }
});
