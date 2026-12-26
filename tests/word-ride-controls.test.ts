import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WordRideControls, useHurryHelp } from "../src/game/kit/wordRideControls";
import { PadButton } from "../src/game/padButtons";
import { CHOOSE_WINDOW, CueClock, GatePacer, HURRY_RAMP, HURRY_RECOVERY, HURRY_TO_GATE, HurryDrive,
  HURRY_ACCEL, HURRY_JERK, ROAD_HURRY_SPEED, SEA_HURRY_SPEED } from "../src/game/road/pacer";
import { RunScore } from "../src/game/road/run";
import { RoadCar } from "../src/game/road/steering";
import { Track, laneAt, laneOffset } from "../src/game/road/track";
import { SeaBoat } from "../src/game/sea/boat";
import { CRUISE_SPEED, laneOffset as seaOffset } from "../src/game/sea/course";
import { WordRideSwipe } from "../src/ui/kit/wordRideSwipe";
import { WORD_RIDE_TOUCH } from "../src/content/word-ride";
import { EDITION } from "../src/edition";
import { WordRideTouch } from "../src/ui/kit/WordRideTouch";
import { RoadOverlay } from "../src/ui/Road";
import { useRoad } from "../src/game/road/store";

vi.mock("../src/game/kit/wordRideControls", async (load) => {
  const controls = await load<typeof import("../src/game/kit/wordRideControls")>();
  return { ...controls, useHurryHelp: Object.assign((select: (state: { used: boolean }) => unknown) =>
    select(controls.useHurryHelp.getState()), controls.useHurryHelp) };
});

vi.mock("../src/game/road/store", async (load) => {
  const store = await load<typeof import("../src/game/road/store")>();
  type State = ReturnType<typeof store.useRoad.getState>;
  return { ...store, useRoad: Object.assign((select: (state: State) => unknown) => select(store.useRoad.getState()), store.useRoad) };
});

const kinds = ["road", "sea"] as const;
const tracks: Track[] = [];
afterEach(() => { for (const track of tracks.splice(0)) track.dispose(); });

function ride(kind: typeof kinds[number], start = 1) {
  const vehicle = kind === "road" ? new RoadCar() : new SeaBoat(0, 0, Math.PI, CRUISE_SPEED);
  const track = new Track(), score = new RunScore();
  tracks.push(track);
  const offset = kind === "road" ? laneOffset : seaOffset;
  vehicle.x = offset(start);
  const cruise = vehicle.speed, bumper = kind === "road" ? 2.2 : 0;
  const position = () => vehicle instanceof RoadCar ? vehicle.s + bumper : vehicle.distance;
  const lane = () => vehicle instanceof RoadCar ? laneAt(vehicle.x) : vehicle.lane;
  const keys = new Set<string>();
  let gate: GatePacer | undefined;
  const controls = new WordRideControls((direction) => vehicle.nudge(direction), () => gate);
  const swipe = new WordRideSwipe((action, value) => controls.action(action, value));
  const frame = (dt = 1 / 60, stick?: number, forward = 0) => {
    const raw = stick ?? (Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft")));
    const y = keys.has("w") || keys.has("arrowup") ? 1 : forward;
    const x = controls.step(raw, y);
    gate?.step(dt, position());
    score.advance(dt);
    if (vehicle instanceof RoadCar) vehicle.drive({ dt, time: score.elapsed, x, y: Math.min(0, y), brake: false, blocked: false },
      0, track, undefined, gate, false, bumper);
    else vehicle.drive(dt, x, Math.min(0, y), gate);
  };
  return { vehicle, cruise, offset, position, lane, keys, controls, swipe, score, frame,
    key: (key: string, repeat = false) => controls.key({ kind: "key", key, repeat, keys }),
    frames: (count: number, stick?: number) => { for (let i = 0; i < count; i++) frame(1 / 60, stick); },
    open: (cue = 1.2) => { gate = new GatePacer(position(), cruise, new CueClock(cue)); return gate; },
    close: () => { gate = undefined; },
  };
}

describe.each(kinds)("%s shared ride input", (kind) => {
  it.each(["arrowright", "d", "arrowleft", "a"])("steps one lane for a quick %s press, even between frames", (key) => {
    const game = ride(kind, key === "arrowright" || key === "d" ? 0 : 2);
    game.key(key);
    game.key(key, true);
    game.keys.delete(key);
    game.frames(72);
    expect(game.lane()).toBe(1);
    expect(game.vehicle.x).toBeCloseTo(0, 6);
  });

  it.each([-1, 1])("makes one step for a touch-button tap or a horizontal swipe (%s)", (direction) => {
    const tap = ride(kind, 1 - direction), swipe = ride(kind, 1 - direction);
    tap.controls.action("hold-lane", String(direction));
    tap.frame();
    tap.controls.action("hold-lane", "0");
    swipe.swipe.start(140, 250);
    swipe.swipe.move(140 + direction * 20, 249);
    swipe.swipe.move(140 + direction * 44, 254);
    swipe.swipe.move(140 + direction * 110, 255);
    swipe.frames(1);
    for (let i = 0; i < 96; i++) {
      tap.frame(); swipe.frame();
      expect(tap.vehicle.x).toBeCloseTo(swipe.vehicle.x, 10);
    }
    expect(tap.lane()).toBe(1);
    expect(swipe.lane()).toBe(1);
  });

  it.each(["key", "button", "d-pad", "stick"] as const)("holds %s across lanes and stays there after release", (source) => {
    const game = ride(kind, 0);
    if (source === "key") game.key("d");
    if (source === "button") game.controls.action("hold-lane", "1");
    if (source === "d-pad") game.controls.pad(PadButton.Right, PadButton.Right);
    game.frames(80, source === "stick" ? 1 : undefined);
    expect(game.lane()).toBe(2);
    game.keys.clear();
    game.controls.action("hold-lane", "0");
    game.controls.pad(0, 0);
    game.frames(75);
    expect(game.vehicle.x).toBeCloseTo(game.offset(2), 6);
  });

  it("commits one sampled stick or D-pad tap and does not revive an older held key", () => {
    for (const source of ["pad", "stick", "two keys"]) {
      const game = ride(kind, 0);
      if (source === "pad") {
        game.controls.pad(PadButton.Right, PadButton.Right);
        game.controls.pad(0, 0);
      } else if (source === "stick") game.frame(1 / 60, 0.6);
      else {
        game.key("a");
        game.key("d");
        game.keys.delete("d");
      }
      game.frames(90);
      expect(game.lane()).toBe(1);
    }
  });

  it.each(["key", "touch"] as const)("uses held %s acceleration and requires speed through the gate for the bonus", (input) => {
    const game = ride(kind);
    const press = () => input === "key" ? game.key("w") : game.controls.action("hold-hurry", "true");
    const release = () => input === "key" ? game.keys.clear() : game.controls.action("hold-hurry", "false");
    const tap = game.open();
    press();
    game.frame();
    release();
    game.frames(30);
    expect(tap.hurrying).toBe(false);

    press();
    game.frames(30);
    expect(tap.hurrying).toBe(true);
    release();
    game.frame();
    expect(tap.hurrying).toBe(false);
    while (!tap.crossed(game.position()) && tap.cue.elapsed < 8) game.frame();
    expect(tap.cue.elapsed).toBeCloseTo(1.2 + CHOOSE_WINDOW, 5);
    expect(tap.speedBonus(game.vehicle.crossingSpeed)).toBe(false);
    game.close();

    const held = game.open();
    press();
    for (let i = 0; i < 180 && !held.crossed(game.position()); i++) game.frame();
    expect(held.crossed(game.position())).toBe(true);
    expect(held.speedBonus(game.vehicle.crossingSpeed)).toBe(true);
    game.close();
    game.frames(80);
    const next = game.open();
    for (let i = 0; i < 180 && !next.crossed(game.position()); i++) game.frame();
    expect(next.crossed(game.position())).toBe(true);
    expect(next.speedBonus(game.vehicle.crossingSpeed)).toBe(true);
    release();
  });

  it("requires a fresh analog hold after entering with the stick forward", () => {
    const game = ride(kind), gate = game.open();
    for (let i = 0; i < 12; i++) game.frame(1 / 60, 0, 1);
    expect(gate.hurrying).toBe(false);
    game.frame();
    for (let i = 0; i < 12; i++) game.frame(1 / 60, 0, 1);
    expect(gate.hurrying).toBe(true);
    game.frame();
    expect(gate.hurrying).toBe(false);
  });

  it.each([60, 600])("eases to an early crossing and returns to cruise at %s fps", (fps) => {
    const dt = 1 / fps;
    const fast = ride(kind), normal = ride(kind);
    const cue = kind === "road" ? 0.4 : 1.2;
    const gate = fast.open(cue), standard = normal.open(cue);
    fast.key("arrowup");
    fast.controls.action("step-lane", "1");
    let lastSpeed = fast.cruise, lastAccel = 0, peakAccel = 0, maxAccelJump = 0;
    expect(fast.vehicle.acceleration).toBe(0);
    for (let frame = 1; !gate.crossed(fast.position()) && frame < fps * 2; frame++) {
      fast.frame(dt);
      const { speed, acceleration } = fast.vehicle;
      if (gate.hurrying && !gate.crossed(fast.position())) expect(speed).toBeGreaterThanOrEqual(lastSpeed - 1e-7);
      expect(fast.position()).toBeGreaterThanOrEqual(fast.cruise * frame * dt - fast.cruise * 0.13 - 1e-6);
      peakAccel = Math.max(peakAccel, Math.abs(acceleration));
      maxAccelJump = Math.max(maxAccelJump, Math.abs(acceleration - lastAccel));
      lastSpeed = speed; lastAccel = acceleration;
    }
    expect(gate.crossed(fast.position())).toBe(true);
    expect(gate.cue.elapsed).toBeGreaterThanOrEqual(1);
    expect(gate.cue.elapsed).toBeLessThanOrEqual(1.5);
    expect(peakAccel).toBeLessThanOrEqual(HURRY_ACCEL);
    expect(maxAccelJump).toBeLessThanOrEqual(HURRY_JERK * dt);
    expect(fast.vehicle.speed).toBeLessThanOrEqual(kind === "road" ? ROAD_HURRY_SPEED : SEA_HURRY_SPEED);
    expect(fast.position() - gate.distance).toBeLessThan(fast.vehicle.speed * dt + 1e-6);
    expect(Math.abs(fast.vehicle.acceleration)).toBeLessThan(HURRY_JERK * dt);
    expect(fast.vehicle.hurryFeel).toBeGreaterThan(0.9);
    expect(gate.cue.elapsed).toBeLessThan((gate.cue.end ?? cue) + CHOOSE_WINDOW);
    expect(maxAccelJump).toBeLessThan((4 * peakAccel / HURRY_RAMP) * dt + 0.01);
    const prompt = { word: { en: "hello", lt: "labas", situation: "", clip: { say: "hello", voice: "sam", speed: 1, male: true } },
      options: ["hey", "hi", "labas"], right: 2 };
    expect(fast.score.answer(prompt, fast.vehicle.crossingLane!)).toBe(true);
    expect(fast.score.points).toBe(100);

    while (!standard.crossed(normal.position()) && normal.score.elapsed < 8) normal.frame(dt);
    expect(standard.crossed(normal.position())).toBe(true);
    expect(normal.score.elapsed - fast.score.elapsed).toBeGreaterThan(1.8);
    const crossedAt = fast.score.elapsed;
    fast.close();
    fast.keys.clear();
    for (let i = 0; i < Math.ceil(HURRY_RECOVERY / dt) + 1; i++) {
      fast.frame(dt);
      const { speed, acceleration } = fast.vehicle;
      expect(speed).toBeLessThanOrEqual(lastSpeed + 1e-7);
      expect(Math.abs(acceleration - lastAccel)).toBeLessThan(1000 * dt);
      lastSpeed = speed; lastAccel = acceleration;
    }
    expect(fast.vehicle.speed).toBeCloseTo(fast.cruise, 8);
    expect(fast.vehicle.acceleration).toBeCloseTo(0, 8);
    expect(fast.vehicle.hurrying).toBe(false);
    expect(fast.score.elapsed - crossedAt).toBeCloseTo(HURRY_RECOVERY + dt, 8);
    const next = fast.open();
    while (!next.crossed(fast.position()) && next.cue.elapsed < 8) fast.frame(dt);
    expect(next.crossed(fast.position())).toBe(true);
    expect(next.cue.elapsed - next.cue.end!).toBeCloseTo(standard.cue.elapsed - standard.cue.end!, 6);
    expect(next.cue.elapsed - next.cue.end!).toBeGreaterThanOrEqual(CHOOSE_WINDOW - 1e-8);
  });

  it("judges the actual lane when a last-moment move has yet to reach its lane", () => {
    const game = ride(kind), gate = game.open();
    game.controls.pad(PadButton.Up, PadButton.Up);
    while ((gate.distance - game.position()) / game.vehicle.speed > 0.085) game.frame();
    game.key("d");
    while (!gate.crossed(game.position())) game.frame();
    expect(gate.crossed(game.position())).toBe(true);
    expect(game.vehicle.crossingLane).toBe(1);
    game.close();
    game.frames(60);
    expect(game.lane()).toBe(2);
  });
});

it("reserves the safe bottom corners for touch controls and leaves the overlay's playfield clear", () => {
  const read = (path: string) => readFileSync(new URL(`../src/ui/${path}`, import.meta.url), "utf8");
  const road = read("road.css"), sea = read("sea.css"), base = read("styles.css"), gates = read("kit/wordGates.css");
  expect(read("Road.tsx")).toContain('<WordRideTouch mode="road"');
  expect(read("Sea.tsx")).toContain('<WordRideTouch mode="sea"');
  expect(read("kit/WordRideTouch.tsx")).toContain('(".stage > canvas")');
  expect(gates).toMatch(/\.road-header\s*\{[^}]+top:/);
  expect(gates).toMatch(/\.road-gates\s*\{[^}]+pointer-events: none/);
  const row = /\.ride-lanes\s*\{([^}]+)\}/.exec(road)![1];
  const right = Number(/right: calc\((\d+)px \+ env\(safe-area-inset-right\)\)/.exec(row)![1]);
  const bottom = Number(/bottom: calc\((\d+)px \+ env\(safe-area-inset-bottom\)\)/.exec(row)![1]);
  const rightGap = Number(/gap: (\d+)px/.exec(row)![1]);
  const left = Number(/\.joy \{[^}]+left: calc\((\d+)px \+ env\(safe-area-inset-left\)\)/.exec(base)![1]);
  const buttonWidth = Number(/\.ride-lanes \.road-icon \{ width: (\d+)px/.exec(road)![1]);
  const compactWidth = Number(/\.road-lanes \.road-icon \{ width: (\d+)px/.exec(road)![1]);
  const roadJoy = [...road.matchAll(/\.road-mode \.joy \{ width: (\d+)px/g)].map((match) => Number(match[1]));
  const seaJoy = Number(/\.sea-mode \.joy \{ width: (\d+)px/.exec(sea)![1]);
  const seaGap = Number(/\.sea-lanes \{ gap: (\d+)px/.exec(sea)![1]);
  for (const [width, height, sideInset, bottomInset] of [[320, 568, 0, 0], [375, 667, 0, 0], [390, 844, 0, 34], [844, 390, 47, 21]]) {
    const compact = width <= 375;
    const roadRow = 4 * (compact ? compactWidth : buttonWidth) + 3 * rightGap;
    expect(width - sideInset - right - roadRow).toBeGreaterThan(left + sideInset + roadJoy[Number(compact)]);
    expect(width - sideInset - right - (2 * buttonWidth + seaGap)).toBeGreaterThan(width / 2);
    expect(width - sideInset - right - (2 * buttonWidth + seaGap)).toBeGreaterThan(left + sideInset + seaJoy);
    expect(height - bottomInset - bottom - buttonWidth).toBeGreaterThan(height * 0.75);
    // The forward button stacks directly above the rightmost control, inside the same bottom corner.
    expect(road).toMatch(/\.ride-lanes \.ride-forward \{ position: absolute; right: 0; bottom: calc\(100% \+ 8px\)/);
    expect(height - bottomInset - bottom - 2 * buttonWidth - 8).toBeGreaterThan(height * 0.60);
  }
});

it.each(kinds)("shows the %s phone forward button only while hurry is available", (mode) => {
  useHurryHelp.setState({ used: false });
  const render = (touch: boolean, hurryAvailable: boolean) => renderToStaticMarkup(createElement(WordRideTouch,
    { mode, touch, hurryAvailable, act() {} }));
  expect(render(true, true)).toContain(`data-hurry="${mode}"`);
  expect(render(true, true)).toContain("⇡");
  expect(render(true, true)).toContain('class="ride-forward-label"');
  expect(render(true, true)).toContain(WORD_RIDE_TOUCH.faster);
  expect(render(true, false)).not.toContain("data-hurry");
  expect(render(false, true)).not.toContain("data-hurry");
  const game = ride(mode);
  game.open();
  game.key("arrowup");
  game.frames(10);
  expect(useHurryHelp.getState().used).toBe(true);
  expect(render(true, true)).not.toContain('class="ride-forward-label"');
});

it.each(["key", "button", "swipe", "pad", "stick"] as const)("clears the short road tip before the reward after a %s hurry", (input) => {
  const before = useRoad.getState();
  useHurryHelp.setState({ used: false });
  useRoad.setState({ phase: "drive", remaining: 150, prompt: undefined, pointsPop: undefined });
  const render = () => renderToStaticMarkup(createElement(RoadOverlay, { touch: true }));
  const game = ride("road");
  game.open();
  try {
    expect(render()).toContain(`data-ride-gesture="true">${WORD_RIDE_TOUCH.seaHint[0]}</p>`);
    expect(render()).not.toContain("Brauk aukštyn");
    if (input === "key") game.key("arrowup");
    if (input === "button") game.controls.action("hold-hurry", "true");
    if (input === "swipe") { game.swipe.start(100, 150); game.swipe.move(100, 80); }
    if (input === "pad") game.controls.pad(PadButton.Up, PadButton.Up);
    if (input === "stick") { game.frame(); for (let i = 0; i < 10; i++) game.frame(1 / 60, 0, 1); }
    else game.frames(10);
    expect(render()).not.toContain("data-ride-gesture");
    useRoad.setState({ pointsPop: { amount: 100, gateId: 1 } });
    expect(render()).toContain("+100");
    expect(render()).not.toContain("data-ride-gesture");
  } finally { useRoad.setState(before, true); }
});

it.each([
  ["computer", 78.19379579206561], ["phone", 79.24379579206563],
] as const)("limits the reviewer road %s hurry at 60 fps", (device, left) => {
  const car = new RoadCar(), track = new Track(), dt = 1 / 60;
  tracks.push(track);
  car.speed = 22.601238071178642;
  car.acceleration = 9.99762256417676;
  const cruise = 21.014444444444443;
  const gate = new GatePacer(left - 21 * 4.2, 21, new CueClock(1.2));
  gate.hurry();
  let time = 0, crossing: number | undefined, peak = 0, jump = 0, speed = 0;
  while (time < 5) {
    const accel = car.acceleration;
    gate.step(dt, car.s);
    car.drive({ dt, time, x: 0, y: 0, brake: false, blocked: false }, (cruise - 21) * 15,
      track, undefined, crossing === undefined ? gate : undefined);
    time += dt;
    peak = Math.max(peak, Math.abs(car.acceleration));
    jump = Math.max(jump, Math.abs(car.acceleration - accel));
    speed = Math.max(speed, car.speed);
    if (gate.crossed(car.s)) crossing ??= time;
    if (crossing !== undefined && !car.hurrying) break;
  }
  expect(crossing).toBeGreaterThanOrEqual(1);
  expect(crossing).toBeLessThanOrEqual(1.4);
  expect(peak).toBeLessThanOrEqual(120);
  expect(jump).toBeLessThanOrEqual(12);
  expect(speed).toBeLessThanOrEqual(ROAD_HURRY_SPEED);
  expect(car.speed).toBeCloseTo(cruise, 8);
  process.stdout.write(`road ${device}: gate ${crossing!.toFixed(3)} s, peak accel ${peak.toFixed(2)} m/s², max accel jump ${jump.toFixed(2)}, top speed ${speed.toFixed(2)} m/s, cruise restored yes\n`);
});

it.each(kinds)("bounds %s hurry from the full cue-start distance at 60 fps", (kind) => {
  const game = ride(kind), gate = game.open(1), dt = 1 / 60;
  const distance = gate.distance - game.position();
  expect(distance).toBeCloseTo(game.cruise * (1 + CHOOSE_WINDOW), 8);
  expect(gate.cue.elapsed).toBe(0);
  expect(gate.cue.end).toBeUndefined();
  game.key("arrowup");
  game.controls.action("step-lane", "1");
  let crossing: number | undefined, crossingLane: number | undefined, peak = 0, jump = 0, top = 0;
  let lastMeasuredAccel = 0;
  for (let frame = 0; frame < 300; frame++) {
    const { speed, acceleration } = game.vehicle;
    game.frame(dt);
    const measuredAccel = (game.vehicle.speed - speed) / dt;
    expect(Math.abs(measuredAccel)).toBeLessThanOrEqual(120);
    expect(Math.abs(measuredAccel - lastMeasuredAccel)).toBeLessThanOrEqual(12);
    lastMeasuredAccel = measuredAccel;
    peak = Math.max(peak, Math.abs(game.vehicle.acceleration));
    jump = Math.max(jump, Math.abs(game.vehicle.acceleration - acceleration));
    top = Math.max(top, game.vehicle.speed);
    if (crossing === undefined && gate.crossed(game.position())) {
      crossing = game.score.elapsed;
      crossingLane = game.vehicle.crossingLane;
      game.close();
    }
    if (crossing !== undefined && !game.vehicle.hurrying) break;
  }
  expect(crossing).toBeGreaterThanOrEqual(1);
  expect(crossing).toBeLessThanOrEqual(1.6);
  expect(crossingLane).toBe(2);
  expect(peak).toBeLessThanOrEqual(120);
  expect(jump).toBeLessThanOrEqual(12);
  expect(top).toBeLessThanOrEqual(kind === "road" ? ROAD_HURRY_SPEED : SEA_HURRY_SPEED);
  expect(game.vehicle.speed).toBeCloseTo(game.cruise, 8);
  expect(game.vehicle.acceleration).toBeCloseTo(0, 8);
  expect(game.vehicle.hurrying).toBe(false);
  expect(game.vehicle.hurryFeel).toBe(0);
  process.stdout.write(`${kind} cue start (${distance.toFixed(2)} m): gate ${crossing!.toFixed(3)} s, peak accel ${peak.toFixed(2)} m/s², max accel jump ${jump.toFixed(2)}, top speed ${top.toFixed(2)} m/s, cruise restored yes\n`);
});

it.each([
  ["phone", 55.25, 13, -5], ["computer", 45.96, 12, 0],
] as const)("limits the reviewer sea %s hurry from the far prompt at 60 fps", (device, left, speed, accel) => {
  const boat = new SeaBoat(0, 0, Math.PI, speed), dt = 1 / 60;
  boat.acceleration = accel;
  const gate = new GatePacer(0, speed, new CueClock(left / speed - CHOOSE_WINDOW));
  expect(gate.distance).toBeCloseTo(left, 8);
  expect(gate.cue.end).toBeUndefined();
  gate.hurry();
  let time = 0, crossing: number | undefined, peak = 0, jump = 0, top = 0;
  while (time < 4) {
    const acceleration = boat.acceleration;
    gate.step(dt, boat.distance);
    boat.drive(dt, 0, 0, crossing === undefined ? gate : undefined);
    time += dt;
    peak = Math.max(peak, Math.abs(boat.acceleration));
    jump = Math.max(jump, Math.abs(boat.acceleration - acceleration));
    top = Math.max(top, boat.speed);
    if (gate.crossed(boat.distance)) crossing ??= time;
    if (crossing !== undefined && !boat.hurrying) break;
  }
  expect(crossing).toBeGreaterThanOrEqual(1);
  expect(crossing).toBeLessThanOrEqual(1.6);
  expect(peak).toBeLessThanOrEqual(120);
  expect(jump).toBeLessThanOrEqual(12);
  expect(top).toBeLessThanOrEqual(SEA_HURRY_SPEED);
  expect(boat.speed).toBeCloseTo(CRUISE_SPEED, 8);
  process.stdout.write(`sea ${device}: gate ${crossing!.toFixed(3)} s, peak accel ${peak.toFixed(2)} m/s², max accel jump ${jump.toFixed(2)}, top speed ${top.toFixed(2)} m/s, cruise restored yes\n`);
});

it("limits a late sea phone hurry at 60 fps", () => {
  const boat = new SeaBoat(0, 0, Math.PI, 7.687151288264026), dt = 1 / 60;
  boat.acceleration = 0.0008019056152974128;
  const gate = new GatePacer(15.502571608227342 - 12 * 4.2, 12, new CueClock(1.2));
  gate.hurry();
  let time = 0, crossing: number | undefined, peak = 0, jump = 0;
  while (time < 3) {
    const accel = boat.acceleration;
    gate.step(dt, boat.distance);
    boat.drive(dt, 0, 0, crossing === undefined ? gate : undefined);
    time += dt;
    peak = Math.max(peak, Math.abs(boat.acceleration));
    jump = Math.max(jump, Math.abs(boat.acceleration - accel));
    if (gate.crossed(boat.distance)) crossing ??= time;
    if (crossing !== undefined && !boat.hurrying) break;
  }
  expect(crossing).toBeCloseTo(HURRY_TO_GATE, 8);
  expect(peak).toBeLessThanOrEqual(120);
  expect(jump).toBeLessThanOrEqual(12);
  expect(boat.speed).toBeCloseTo(CRUISE_SPEED, 8);
  process.stdout.write(`sea phone: gate ${crossing!.toFixed(3)} s, peak accel ${peak.toFixed(2)} m/s², max accel jump ${jump.toFixed(2)}, cruise restored yes\n`);
});

it.each(kinds)("bounds %s hurry acceleration and jerk for close and distant gates throughout the run", (kind) => {
  const dt = 1 / 60;
  for (const speed of [12, 21, 31, 39]) for (const accel of [-10, 0, 10]) for (const left of [0.1, 3, 15, 40, 80, 150]) {
    const drive = new HurryDrive(kind);
    let position = 0, velocity = speed, acceleration = accel, crossed = false;
    for (let time = 0; time < 6; time += dt) {
      const step: NonNullable<ReturnType<HurryDrive["step"]>> = drive.step(dt, crossed ? undefined : left - position, velocity, acceleration, 21)!;
      expect(step, `speed ${speed}, accel ${accel}, left ${left}`).toBeDefined();
      expect(Math.abs(step.accel)).toBeLessThanOrEqual(120);
      expect(Math.abs(step.accel - acceleration)).toBeLessThanOrEqual(12);
      expect(step.speed).toBeLessThanOrEqual((kind === "road" ? ROAD_HURRY_SPEED : SEA_HURRY_SPEED) + 1e-6);
      expect(step.distance).toBeGreaterThan(0);
      position += step.distance;
      velocity = step.speed;
      acceleration = step.accel;
      crossed ||= step.crossAt !== undefined;
      if (crossed && !drive.active) break;
    }
    expect(crossed).toBe(true);
    expect(drive.active).toBe(false);
    expect(velocity).toBeCloseTo(21, 8);
  }
});

it.each([-8, 0, 8])("joins hurry to a starting acceleration of %i m/s² continuously", (accel) => {
  const drive = new HurryDrive(), speed = 21, epsilon = 1e-8;
  const start = drive.step(epsilon, 35, speed, accel, speed)!;
  expect(start.speed).toBeCloseTo(speed + accel * epsilon, 9);
  expect(start.accel).toBeCloseTo(accel, 3);
  const rampEnd = drive.step(HURRY_RAMP - 2 * epsilon, undefined, speed, accel, speed)!;
  const plateau = drive.step(2 * epsilon, undefined, speed, accel, speed)!;
  expect(plateau.speed).toBeCloseTo(rampEnd.speed, 9);
  expect(plateau.accel).toBeCloseTo(rampEnd.accel, 3);
  const gate = drive.step(HURRY_TO_GATE - HURRY_RAMP, undefined, speed, accel, speed)!;
  expect(gate.crossAt).toBeDefined();
  expect(gate.speed).toBeCloseTo(plateau.speed, 9);
  expect(gate.accel).toBeCloseTo(0, 3);
});

it("uses the edition's helper language for the short hurry labels", () => {
  if (EDITION.id === "es" && EDITION.helper === "lt") {
    expect(WORD_RIDE_TOUCH).toEqual({ faster: "Laikykite – greitėsite", seaHint: ["↑ Greitėti", "↓ Į krantą"] });
    return;
  }
  expect(WORD_RIDE_TOUCH).toEqual(EDITION.helper === "lt"
    ? { faster: "Laikyk, kad greitėtum", seaHint: ["Laikyk ↑, kad greitėtum", "↓ Į krantą"] }
    : { faster: "Hold to speed up", seaHint: ["Hold ↑ to speed up", "↓ Back to shore"] });
});
