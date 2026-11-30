import * as THREE from "three";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LOOKS } from "../../src/ui/Title";
import { NPCS, type Accessory } from "../../src/content/npcs";
import { SURF } from "../../src/content/surf";
import { loadSituation } from "../../src/content/situations/catalog";
import { Character } from "../../src/game/characters/Character";
import { StyledCharacter } from "../../src/game/characters/StyledCharacter";
import { surfLook, withBackpack } from "../../src/game/characters";
import { CameraRig } from "../../src/game/camera";
import { Game } from "../../src/game/Game";
import { audio } from "../../src/game/audio";
import { SURF_SPOT } from "../../src/game/world/surf";
import { arrowFor, NO_INPUT, SurfLogic, type Do, type Phase, type SurfArrow, type SurfInput } from "../../src/game/surf/logic";
import { SurfPlay } from "../../src/game/surf/play";
import { Surf } from "../../src/game/surf/Surf";
import { RIDE_FORWARD } from "../../src/game/surf/wave";
import { floorY, SEA_LEVEL, swell } from "../../src/game/water";
import { EMPTY_SCORE, useSurf, type SurfUi } from "../../src/game/surf/store";
import { useStore } from "../../src/state/store";
import { SurfOverlay, SurfPicker } from "../../src/ui/Surf";

vi.mock("../../src/game/surf/store", async (load) => {
  const store = await load<typeof import("../../src/game/surf/store")>();
  return {
    ...store,
    useSurf: Object.assign((select = (state: SurfUi) => state) => select(store.useSurf.getState()), store.useSurf),
  };
});

it("puts the teal foam rim and gold inner band in the existing surf-start mesh", () => {
  const play = new SurfPlay(SURF_SPOT!, SURF!, {} as ConstructorParameters<typeof SurfPlay>[2]);
  expect(play.marker.children).toHaveLength(2);
  const [ring, halo] = play.marker.children as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[];
  const { position, color } = ring.geometry.attributes;
  const ink = new THREE.Color();
  const radii = new Map<number, number[]>();
  for (let i = 0; i < position.count; i++) {
    const hex = ink.fromBufferAttribute(color, i).getHex();
    const set = radii.get(hex) ?? [];
    set.push(Math.hypot(position.getX(i), position.getZ(i)));
    radii.set(hex, set);
  }
  expect(position.count / 3).toBe(144);
  expect(ring.material.vertexColors).toBe(true);
  expect(halo.material.color.getHex()).toBe(0xffd166);
  const gold = radii.get(0xf3cd63)!, teal = radii.get(0x176b68)!;
  expect(Math.min(...gold)).toBeCloseTo(0.62);
  expect(Math.max(...gold)).toBeCloseTo(Math.min(...teal), 6);
  expect(Math.max(...teal)).toBeCloseTo(0.84);
});

describe("surf totals", () => {
  it.each([
    [1, 2, "1 wave, 2 seconds"],
    [2, 1, "2 waves, 1 second"],
    [1, 1, "1 wave, 1 second"],
    [2, 0, "2 waves, 0 seconds"],
  ])("shows the totals for %i waves and %i seconds on both cards", (waves, seconds, expected) => {
    const previous = useSurf.getState();
    try {
      useSurf.setState({ picking: true, best: { waves, seconds } });
      expect(renderToStaticMarkup(createElement(SurfPicker))).toContain(`All time: ${expected} riding`);

      useSurf.setState({ picking: false, active: true, over: true, best: { waves: waves - 1, seconds }, score: { ...EMPTY_SCORE, waves: 1 } });
      expect(renderToStaticMarkup(createElement(SurfOverlay, { toolbar: null }))).toContain(`All time: ${expected} riding`);
    } finally {
      useSurf.setState(previous);
    }
  });
});

function gameWith(normal: Character | StyledCharacter): Game {
  return Object.assign(Object.create(Game.prototype), { player: normal, playerLook: normal.look, normalPlayer: normal });
}

describe("surf clothes", () => {
  it.each(LOOKS)("keeps the player recognizable in $id", ({ look, gender }) => {
    const original = { ...withBackpack(look), female: gender === "f", carry: "bag" as const, phone: true };
    const dressed = surfLook(Object.freeze(original));
    expect(dressed).toMatchObject({
      skin: look.skin, hair: look.hair, top: look.top, bottom: look.bottom, female: original.female,
      rash: true, sleeves: "short", swim: "trunks", shorts: false, skirt: false, flipflops: true, shoes: look.skin,
    });
    const surfer = new Character(dressed);
    const meshes: THREE.SkinnedMesh[] = [];
    surfer.root.traverse((part) => { if (part instanceof THREE.SkinnedMesh) meshes.push(part); });
    expect(meshes).toHaveLength(1);
    expect(meshes[0].geometry.groups).toHaveLength(0);
    surfer.dispose();
    for (const prop of ["backpack", "carry", "phone"]) expect(dressed).not.toHaveProperty(prop);
  });

  it("keeps the face and proportions and filters accessories without changing the original", () => {
    const keep: Accessory[] = ["beard", "mustache", "earrings", "flower"];
    const drop: Accessory[] = [
      "glasses", "sunglasses", "shades", "readers", "hat", "cap", "scarf", "tie", "bowtie", "cardigan",
      "vest", "apron", "lanyard", "badge", "headset", "pilot", "chef", "police", "coverup", "sarong", "hipil",
    ];
    const look = { ...LOOKS[0].look, height: 1.1, build: 0.9, face: { brow: 0.8 }, acc: [...drop, ...keep] };
    expect(surfLook(look)).toMatchObject({ height: look.height, build: look.build, face: look.face, acc: keep });
    expect(look.acc).toEqual([...drop, ...keep]);
  });

  it.each([["blocks", Character], ["styled", StyledCharacter]] as const)("swaps the cached characters in place from %s", (_style, NormalCharacter) => {
    const look = withBackpack(LOOKS[0].look);
    const normal = new NormalCharacter(look);
    const group = new THREE.Group();
    group.add(normal.root);
    normal.root.position.set(1, 2, 3);
    normal.root.rotation.set(0.1, 0.2, 0.3, "YXZ");
    normal.setAnim("walk");
    const game = gameWith(normal);

    game.dressPlayer("surf");
    const surfer = game.player as Character;
    expect(game.outfit).toBe("surf");
    expect(surfer).not.toBe(normal);
    expect(surfer.backpackVisible).toBe(false);
    expect(surfer.surf).toBeDefined();
    expect(surfer.root.position.equals(normal.root.position)).toBe(true);
    expect(surfer.root.rotation.equals(normal.root.rotation)).toBe(true);
    expect(surfer.anim).toBe("walk");
    expect(group.children).toEqual([surfer.root]);

    surfer.root.position.set(4, 5, 6);
    surfer.setAnim("idle");
    game.dressPlayer(null);
    expect(game.outfit).toBeNull();
    expect(game.player).toBe(normal);
    expect(normal.root.position.toArray()).toEqual([4, 5, 6]);
    expect(normal.anim).toBe("idle");
    expect(group.children).toEqual([normal.root]);
    if (normal instanceof Character) expect(normal.backpackVisible).toBe(true);
    game.dressPlayer("surf");
    expect(game.player).toBe(surfer);
  });

  it("dresses during the fade, keeps the outfit for another lesson, and restores it on exit", async () => {
    const spot = SURF_SPOT!, content = SURF!;
    await loadSituation(content.situation);
    const look = withBackpack(LOOKS[0].look), normal = new Character(look);
    const game = gameWith(normal);
    let fade: (() => void) | undefined;
    const player = () => game.player, splash = vi.fn(), left = vi.fn();
    const play = new SurfPlay(spot, content, {
      player, splash, left, rig: new CameraRig(1), time: () => 0, hideNpc: vi.fn(), entered: vi.fn(),
      dressPlayer: (outfit) => game.dressPlayer(outfit),
      fade: (inDark) => { fade = inDark; return true; },
    });
    play.scene = new Surf(spot, { get player() { return player(); }, aspect: 1, splash }, play.group);
    const throughFade = () => { const inDark = fade!; fade = undefined; inDark(); };

    play.start("beginner");
    expect(game.player).toBe(normal);
    throughFade();
    const surfer = game.player as Character;
    expect(game.outfit).toBe("surf");
    expect(surfer.backpackVisible).toBe(false);
    expect(surfer.root.rotation.order).toBe("YXZ");

    play.again("advanced");
    expect(fade).toBeUndefined();
    const old = play.scene!.logic!;
    const lessons = useStore.getState().progress.surf?.lessons ?? 0;
    old.phase = "over";
    play.again("advanced");
    expect(game.player).toBe(surfer);
    throughFade();
    expect(play.scene!.logic).not.toBe(old);
    expect(play.scene!.logic?.level).toBe("advanced");
    expect(useStore.getState().progress.surf?.lessons).toBe(lessons + 1);
    expect(game.player).toBe(surfer);
    expect(left).not.toHaveBeenCalled();

    play.stop();
    expect(game.player).toBe(surfer);
    throughFade();
    expect(game.player).toBe(normal);
    expect(normal.backpackVisible).toBe(true);
    expect(normal.root.rotation.order).toBe("XYZ");
    expect(game.outfit).toBeNull();
    expect(left).toHaveBeenCalledWith(spot.start.x, spot.start.z, spot.start.rot);

    play.start("beginner");
    throughFade();
    play.scene!.logic!.phase = "over";
    play.again();
    play.stop(true);
    throughFade();
    expect(play.active).toBe(false);
    expect(game.player).toBe(normal);
  });

  it("freezes an active carve under a panel and clears it when the lesson exits", async () => {
    const spot = SURF_SPOT!, content = SURF!;
    await loadSituation(content.situation);
    const before = useStore.getState().progress;
    const player = new Character(withBackpack(LOOKS[0].look));
    const splash = vi.fn(), left = vi.fn();
    const play = new SurfPlay(spot, content, {
      player: () => player, splash, left, rig: new CameraRig(390 / 844), time: () => 0, hideNpc: vi.fn(),
      dressPlayer: vi.fn(), entered: vi.fn(), fade: (run) => { run(); return true; },
    });
    const scene = play.scene = new Surf(spot, { player, aspect: 390 / 844, splash }, play.group);
    const stopBoard = vi.spyOn(audio, "stopSurfBoard");
    try {
      play.start("beginner");
      const logic = scene.logic!;
      const wave = { d: 14, h: 0.8, c: 4, white: true, yes: true, past: false };
      Object.assign(logic, { d: 12.8, board: "long", live: wave, waves: [wave] });
      (logic as unknown as { toRide(value: typeof wave): void }).toRide(wave);
      const frame = (paused = false) => play.update(1 / 60, 1, 0, 0, paused);
      for (let i = 0; i < 50 && !logic.opening; i++) frame();
      const opening = scene.group.children.filter((object) => object instanceof THREE.Mesh
        && object.visible && object.material instanceof THREE.ShaderMaterial && object.material.uniforms.uGate?.value.y > 0);
      expect(opening).toHaveLength(1);
      expect((opening[0] as THREE.Mesh).geometry.groups).toHaveLength(0);
      expect(((opening[0] as THREE.Mesh).material as THREE.ShaderMaterial).forceSinglePass).toBe(true);

      play.act(logic.cmd!.c.act);
      for (let i = 0; i < 48 && logic.boostT === 0; i++) frame();
      expect(logic.marks[0]).toBe("first");
      expect(logic.boostT).toBeCloseTo(0.6);
      const { uniforms } = (opening[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>).material;
      expect(uniforms.uGate.value.y).toBe(0);
      expect(uniforms.uCleared.value.toArray()).toEqual([-logic.clearedOpening!.center, 0.75, 1]);
      expect(uniforms.uWake.value.toArray()).toEqual([
        -logic.crossing!.x, spot.z - logic.crossing!.d + RIDE_FORWARD, -logic.crossing!.opening.side, 1,
      ]);
      const wakeOrigin = uniforms.uWake.value.toArray().slice(0, 2);
      frame();
      expect(uniforms.uWake.value.toArray().slice(0, 2)).toEqual(wakeOrigin);
      const rideT = logic.rideT;
      for (let i = 0; i < 60; i++) frame(true);
      expect(logic.rideT).toBe(rideT);
      expect(logic.boostT).toBeCloseTo(0.6 - 1 / 60);
      stopBoard.mockClear();
      play.stop(true);
      play.stop(true);
      expect(logic.boostT).toBe(0);
      expect(stopBoard).toHaveBeenCalledTimes(1);
      expect(left).toHaveBeenCalledTimes(1);
      expect(useStore.getState().progress.surf?.lessons).toBe((before.surf?.lessons ?? 0) + 1);
    } finally {
      stopBoard.mockRestore();
      useStore.setState({ progress: before });
      useSurf.getState().reset();
    }
  });
});

it.each([[390, 844], [1280, 800]])("clears Nayeli and holds the shoulder through a spill at %i×%i", (width, height) => {
  const spot = SURF_SPOT!;
  const look = LOOKS[0].look, player = new Character(look);
  const scene = new Surf(spot, { player, aspect: width / height, splash: () => {} }, new THREE.Group());
  const logic = new SurfLogic({ say: () => 0, answer: () => 0, fx: (name) => scene.fx(name, 0), rnd: () => 0.5 }, { level: "beginner" });
  const wave = { d: 17.3, h: 0.8, c: 4, white: true, yes: true, past: false };
  scene.begin(logic, look);
  Object.assign(logic, { phase: "catch", pose: "prone", facing: "in", d: 15.1, board: "long", live: wave, waves: [wave] });
  const dt = 1 / 60, rig = new CameraRig(width / height), camera = rig.cam;
  rig.mode = "stage";
  rig.stage = scene.cam;
  const projectScene = () => {
    rig.update(dt, scene.heading, false, true, true);
    rig.applyViewShift(width, height, 0, (scene.cam.shiftY ?? 0) * height);
    camera.updateMatrixWorld();
  };
  const checkShoulder = () => {
    expect(camera.position.x - player.root.position.x).toBeGreaterThan(6);
    expect(scene.coach!.root.position.z).toBeLessThan(spot.z - logic.cfg.lineup - 5);
    const coach = scene.coach!.root.position.clone().project(camera);
    expect(Math.abs(coach.x) > 1 || Math.abs(coach.z) > 1).toBe(true);
  };
  try {
    logic.todo = { do: "paddle", cue: "paddle_now", left: 2, of: 4, waited: 0 };
    for (let i = 0; i < 30; i++) scene.update(dt, 0, NO_INPUT);
    rig.stageSnap();
    projectScene();
    checkShoulder();
    const takeoffX = camera.position.x - player.root.position.x;
    (logic as unknown as { toRide(value: typeof wave): void }).toRide(wave);
    for (let i = 0; i < 36; i++) {
      scene.update(dt, 0, NO_INPUT);
      projectScene();
      expect(camera.position.x - player.root.position.x).toBeCloseTo(takeoffX, 1);
    }
    checkShoulder();
    expect(logic.opening?.half).toBe(0.75);
    const board = (scene as unknown as { boards: Map<string, THREE.Mesh> }).boards.get("long")!;
    (logic as unknown as { toFall(reason: "side"): void }).toFall("side");
    for (let i = 1; i <= 21; i++) {
      scene.update(dt, 0, NO_INPUT);
      projectScene();
      expect(camera.position.x - player.root.position.x).toBeGreaterThan(6);
      expect(board.visible).toBe(true);
      board.updateMatrixWorld();
      const tip = new THREE.Vector3(0, 0, 1.35).applyMatrix4(board.matrixWorld);
      const tail = new THREE.Vector3(0, 0, -1.35).applyMatrix4(board.matrixWorld);
      const projected = [tip, tail, player.root.position.clone().add(new THREE.Vector3(0, 0.7, 0))].map((p) => p.project(camera));
      expect(projected.every((v) => Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && Math.abs(v.z) < 1),
        `spill frame ${i}: ${JSON.stringify(projected)}`).toBe(true);
    }
  } finally {
    scene.end();
    player.dispose();
  }
});

describe("surf replay", () => {
  it.each(["same turn", "answered", "new turn", "leaving"])("resumes listening after the voice only on the same turn (%s)", async (state) => {
    const previous = useSurf.getState();
    const game = { fade: (_inDark: () => void): boolean => true } as ConstructorParameters<typeof SurfPlay>[2];
    const play = new SurfPlay(SURF_SPOT!, SURF!, game);
    const listen = vi.spyOn(play, "listen").mockImplementation(() => {});
    const choice = { id: "ack", options: ["a_ok"] };
    const logic = { talking: false, releaseInput: vi.fn(), choice: choice as typeof choice | null };
    Object.assign(play, { logic, listenT: setTimeout(listen, 200) });
    const line = { en: "¿Lista?", nat: "Ready?", say: "¿Lista?", units: [] };
    useSurf.setState({ line: { cue: "ready", s: line } });
    let finish!: (played: boolean) => void;
    const replay = vi.spyOn(audio, "play").mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    try {
      play.repeat();
      expect(listen).not.toHaveBeenCalled();
      if (state === "answered") logic.choice = null;
      if (state === "new turn") logic.choice = { ...choice };
      if (state === "leaving") play.stop();
      finish(true);
      await Promise.resolve();
      expect(listen).toHaveBeenCalledTimes(state === "same turn" ? 1 : 0);
    } finally {
      play.stopListening();
      replay.mockRestore();
      useSurf.setState(previous);
    }
  });
});

describe("surf arrows", () => {
  it("shows the arrows for every move", () => {
    const expected: Record<Do, SurfArrow[]> = {
      paddle: ["up"], duck: ["down"], turn: ["left", "right"], up: ["up"], left: ["left"],
      right: ["right"], down: ["down"], fwd: ["up"], jump: ["up"], steady: [],
    };
    for (const what of Object.keys(expected) as Do[]) expect(arrowFor(what)).toEqual(expected[what]);
  });

  function controls(todo: Do | null, phase: Phase) {
    const play = new SurfPlay(SURF_SPOT!, SURF!, {} as ConstructorParameters<typeof SurfPlay>[2]);
    const keys = new Set<string>();
    const logic = { todo: todo && { do: todo }, phase, setSlow: vi.fn(), releaseInput: vi.fn(), assistMove: () => false };
    let input = NO_INPUT;
    Object.assign(play, {
      logic, sync: () => {},
      scene: { update: (_dt: number, _t: number, next: SurfInput) => { input = next; } },
    });
    const step = () => {
      play.update(1 / 60, 0, 0, keys.has("arrowup") || keys.has("w") ? 1 : 0, false);
      return input;
    };
    return { play, logic, step, press: (key: string, repeat = false) => play.key(key, repeat, keys) };
  }

  it.each(["ArrowUp", "W"])("%s strokes once per press and never pushes up during paddling", (key) => {
    const { logic, press, step } = controls("paddle", "catch");
    expect(press(key)).toBe(true);
    expect(step()).toEqual({ ...NO_INPUT, stroke: true });
    logic.todo = null;
    press(key, true);
    expect(step()).toEqual(NO_INPUT);
    press(key);
    expect(step()).toEqual({ ...NO_INPUT, y: 1 });
  });

  it.each(["ArrowUp", "W"])("%s jumps instead of leaning forward when asked for a trick", (key) => {
    const { press, step } = controls("jump", "ride");
    press(key);
    expect(step()).toEqual({ ...NO_INPUT, up: true });
    press(key, true);
    expect(step()).toEqual(NO_INPUT);
  });

  it("combines held phone arrows and releases each one independently", () => {
    const { play, step } = controls("fwd", "ride");
    play.arrow("left", true);
    play.arrow("up", true);
    expect(step()).toEqual({ ...NO_INPUT, x: -1, y: 1 });
    play.arrow("right", true);
    expect(step()).toEqual({ ...NO_INPUT, y: 1 });
    play.arrow("up", false);
    play.arrow("left", false);
    expect(step()).toEqual({ ...NO_INPUT, x: 1 });
    play.arrow("right", false);
    expect(step()).toEqual(NO_INPUT);
  });

  it("reads a quick tap once even when the thumb lifts between frames", () => {
    const { play, step } = controls("duck", "out");
    play.arrow("down", true);
    play.arrow("down", false);
    expect(step()).toEqual({ ...NO_INPUT, y: -1 });
    expect(step()).toEqual(NO_INPUT);
  });

  it("drops a cancelled turn before it reaches the board", () => {
    const { play, step } = controls("left", "ride");
    play.arrow("left", true);
    play.arrow("left", false, true);
    expect(step()).toEqual(NO_INPUT);
  });

  it("shares the paddle and trick inputs between the phone arrows and move taps", () => {
    const { play, logic, step } = controls("paddle", "catch");
    play.arrow("up", true);
    play.arrow("up", true);
    expect(step()).toEqual({ ...NO_INPUT, stroke: true });
    expect(step()).toEqual(NO_INPUT);
    play.arrow("up", false);
    play.act("paddle");
    expect(step()).toEqual({ ...NO_INPUT, stroke: true });
    logic.todo = { do: "jump" };
    play.arrow("up", true);
    expect(step()).toEqual({ ...NO_INPUT, up: true });
    play.arrow("up", false);
    play.act("jump");
    expect(step()).toEqual({ ...NO_INPUT, up: true });
  });
});


it.each([[390, 844], [1280, 800]])("frames Nayeli's step-off and advanced spill at %i×%i", (width, height) => {
  const spot = SURF_SPOT!, look = LOOKS[0].look, group = new THREE.Group();
  const player = new Character(surfLook(look));
  const aspect = width / height, dt = 1 / 60;
  const scene = new Surf(spot, { player, aspect, splash: () => {} }, group);
  const camera = new THREE.PerspectiveCamera(62, aspect, 0.1, 500);
  let time = 0;
  const draw = (input: SurfInput = NO_INPUT) => {
    scene.update(dt, time += dt, input);
    player.update(dt);
    group.updateMatrixWorld(true);
    camera.position.copy(scene.cam.pos);
    camera.lookAt(scene.cam.look);
    camera.fov = scene.cam.fov!;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  const ride = (level: "beginner" | "advanced") => {
    const logic = new SurfLogic({ say: () => 0, answer: () => 0, rnd: () => 0.3, fx: (name) => scene.fx(name, time),
      shoreStop: (lane) => scene.shoreStop(lane, time) }, { level });
    const wave = { d: 16.7, h: 0.8, c: 4, white: level === "beginner", yes: true, past: false };
    scene.begin(logic, NPCS.surf.look);
    Object.assign(logic, { d: 15.5, board: level === "beginner" ? "long" : "short", facing: "in", live: wave, waves: [wave] });
    (logic as unknown as { toRide(value: typeof wave): void }).toRide(wave);
    return logic;
  };
  const visible = (point: THREE.Vector3) => {
    const { x, y, z } = point.clone().project(camera);
    return Math.abs(x) < 0.96 && Math.abs(y) < 0.96 && Math.abs(z) < 1;
  };
  const getBoard = (kind: "long" | "short") => (scene as unknown as { boards: Map<string, THREE.Mesh> }).boards.get(kind)!;
  const boardEnds = (board: THREE.Mesh) => {
    board.geometry.computeBoundingBox();
    const bounds = board.geometry.boundingBox!;
    return [bounds.min.z, bounds.max.z].map((z) => board.localToWorld(new THREE.Vector3(0, bounds.max.y, z)));
  };
  const foot = (side: "shinL" | "shinR") => {
    const shin = player.joint(side);
    return shin.localToWorld(new THREE.Vector3(0, shin.position.y - 0.05, 0.05));
  };
  try {
    const lesson = ride("beginner");
    for (let i = 0; i < 600 && lesson.landing < 0.74; i++) {
      draw({ ...NO_INPUT, x: lesson.opening?.side ?? 0, y: lesson.todo?.do === "down" ? -1 : 0 });
    }
    const board = getBoard("long");
    const { left, right } = player.surf.step!;
    expect(board.worldToLocal(left.clone()).y).toBeCloseTo(0.09, 2);
    expect(right.y).toBeCloseTo(floorY(right.x, right.z));
    expect(right.y).toBeGreaterThan(SEA_LEVEL + swell(right.x, right.z, time) - 0.035);
    expect(foot("shinL").distanceTo(left)).toBeLessThan(0.15);
    expect(foot("shinR").distanceTo(right)).toBeLessThan(0.15);
    while (lesson.landingHold < 0.18) draw();
    expect(lesson.phase).toBe("ride");
    expect(board.rotation.z).toBeCloseTo(0);
    expect([...boardEnds(board), foot("shinL"), foot("shinR"), player.headJoint.getWorldPosition(new THREE.Vector3())]
      .every(visible)).toBe(true);

    const advanced = ride("advanced");
    for (let count = 0; count < 2; count++) {
      for (let i = 0; i < 60 && !advanced.opening; i++) draw();
      expect(advanced.opening).toBeTruthy();
      draw({ ...NO_INPUT, x: -advanced.opening!.side });
      if (count === 0) draw();
    }
    expect(advanced.pose).toBe("swim");
    const short = getBoard("short");
    for (let frame = 0; frame <= 21; frame++) {
      expect(short.visible).toBe(true);
      expect(boardEnds(short).every(visible)).toBe(true);
      expect(visible(player.headJoint.getWorldPosition(new THREE.Vector3()))).toBe(true);
      if (frame < 21) draw();
    }
    expect(advanced.fallT).toBeCloseTo(0.35);
  } finally {
    scene.end();
    scene.coach?.dispose?.();
    player.dispose();
  }
});
