// Run against the Vite dev server. Simulated frames use 50 ms steps unless a test needs finer sampling.
// WORLD_STORAGE=puerto-colibri selects the Puerto Colibrí route on a VITE_EDITION=es server.
// Run Puerto Colibrí with both the default English learner and VITE_LEARNER=lt.
// WORLD_PHONE_HEIGHT=664 checks the smaller portrait viewport. WORLD_SHOTS=<folder> saves screenshots.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { BoardRegistration, sampleBoardRegistration } from "./board-registration.mjs";
import { assertAsphaltJoin, assertCameraLaunch, assertExitExchange, assertRoadContinuity, assertWorldFrame } from "./road-handoff.mjs";

const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
const base = process.env.WORLD_TEST_URL || "http://127.0.0.1:8310";
const storage = process.env.WORLD_STORAGE || "english-world";
const puertoColibri = storage === "puerto-colibri";
const van = { x: puertoColibri ? -88 : -40, z: -11.8 };
const ghostKey = `english-world-road-v1:${puertoColibri ? "puerto-colibri" : "maple-harbor"}`;
const shots = process.env.WORLD_SHOTS;
if (shots) await mkdir(shots, { recursive: true });

const finished = { visits: 1, completions: 1, used: [], twists: [], memory: {} };
const progress = {
  version: 1,
  profile: { name: "Test", surname: "Tester", gender: "f", lookId: "f1",
    look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
  settings: { v: 6, play: "town", quality: "low", scenes: false, volume: 1, sounds: 0, cameraFollow: true },
  sits: { "s65a-passport": finished, "s65b-baggage": finished, "s66-taxi": finished }, phrases: {}, seenIntro: {}, started: 1,
  place: { zone: "town", x: van.x, z: van.z - 1.85, rot: 0 },
  coach: { done: true, run: true, view: true },
};

function installClock() {
  sessionStorage.setItem("ew-play-now", "1");
  window.SpeechRecognition = class {
    start() { queueMicrotask(() => this.onstart?.()); }
    abort() { queueMicrotask(() => this.onend?.()); }
    stop() { this.abort(); }
  };
  let now = 1000;
  performance.now = () => now;
  const frames = [];
  window.requestAnimationFrame = (fn) => { frames.push(fn); return frames.length; };
  window.cancelAnimationFrame = () => {};
  window.__step = (count, ms = 50) => {
    const draws = [];
    for (let i = 0; i < count; i++) {
      now += ms;
      const game = window.__ew?.game, previous = game?.presentedWorld;
      for (const fn of frames.splice(0)) fn(now);
      if (game?.presentedWorld !== previous && game?.presentedWorld?.scene === "road") draws.push(game.renderer.info.render.calls);
    }
    return draws;
  };
  let seed = 20261122;
  Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}

const browser = await chromium.launch({
  channel: process.env.WORLD_BROWSER_CHANNEL || "chromium",
  headless: true,
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
});

// Follow the signed approach using real controls. The route only supplies waypoints.
async function townGuide(page, context, phone, exit) {
  const points = await page.evaluate(async (exit) => {
    const { approachZ } = await import("/src/game/world/roadExit.ts");
    const { x, z, outward, bend } = exit;
    const nx = Math.sin(outward), nz = Math.cos(outward);
    const start = bend ? (bend.from - x) * nx - 7 : -19;
    return Array.from({ length: Math.ceil((39 - start) * 8) + 1 }, (_, i) => {
      const d = start + i / 8;
      return { d, x: x + nx * d, z: bend ? approachZ(exit, x + nx * d) : z + nz * d };
    });
  }, exit);
  const cdp = phone && await context.newCDPSession(page);
  const keys = new Set();
  let touch = null, index = 0;
  const input = async (x, y) => {
    if (cdp) {
      if (!x && !y) {
        if (touch) await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        touch = null;
        return;
      }
      if (!touch) {
        const { x, y, width, height } = await page.locator(".joy:visible").first().boundingBox();
        touch = { x: x + width / 2, y: y + height / 2 };
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [touch] });
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove",
        touchPoints: [{ x: touch.x + x * 57, y: touch.y - y * 57 }] });
    } else {
      const desired = new Set();
      if (x < -0.31) desired.add("ArrowLeft");
      if (x > 0.31) desired.add("ArrowRight");
      if (y > 0.31) desired.add("ArrowUp");
      if (y < -0.31) desired.add("ArrowDown");
      for (const key of keys) if (!desired.has(key)) { await page.keyboard.up(key); keys.delete(key); }
      for (const key of desired) if (!keys.has(key)) { await page.keyboard.down(key); keys.add(key); }
    }
  };
  const angle = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  return {
    start: points[0],
    stop: () => input(0, 0),
    async advance(walking) {
      const pose = await page.evaluate((walking) => {
        const { game } = window.__ew;
        const p = walking ? game.player.root.position : game.rides.riding.m;
        return { x: p.x, z: p.z, yaw: walking ? game.rig.yaw : p.heading, speed: p.speed };
      }, walking);
      const distance = (p) => Math.hypot(p.x - pose.x, p.z - pose.z);
      for (let i = index + 1; i < points.length; i++) {
        if (distance(points[i]) <= distance(points[index])) index = i;
        else if (i - index > 32) break;
      }
      let look = index;
      let remaining = walking ? 2.1 : 3.5;
      while (look < points.length - 1 && remaining > 0) {
        remaining -= Math.hypot(points[look + 1].x - points[look].x, points[look + 1].z - points[look].z);
        look++;
      }
      const target = points[look];
      const error = angle(Math.atan2(target.x - pose.x, target.z - pose.z), pose.yaw);
      if (walking) await input(-Math.sin(error) * 0.8, Math.cos(error) * 0.8);
      else {
        const steer = Math.max(-0.8, Math.min(0.8, -error * 1.7));
        const bend = points[index].d < 0 && exit.bend;
        const throttle = bend && pose.speed > 5.5 ? 0 : bend && phone ? 0.46 : 1;
        await input(steer, throttle);
      }
    },
    reset(d) { index = points.findIndex((p) => p.d >= d); return points[index]; },
  };
}

async function trafficSequence(page, step, exit, label, shots) {
  if (!shots || exit.id === "center-south") return;
  for (const camera of ["street", "sign"]) {
    const hasTraffic = await page.evaluate(({ exit, camera }) => {
      const { game } = window.__ew;
      const traffic = game.ambient.traffic.filter((car) =>
        car.route.west.id === exit.id || car.route.east.id === exit.id);
      const inward = -Math.sign(exit.outward);
      const x = camera === "sign" ? exit.x + 4 * inward : exit.x + 85 * inward;
      const z = camera === "sign" ? exit.z : (exit.bend?.streetZ ?? exit.z);
      game.placeOnFoot(x, z + 3.1, exit.outward);
      for (const dir of [-1, 1]) {
        const car = traffic.find((car) => car.dir === dir);
        if (!car) return false;
        const d = dir === inward ? 13 : -12;
        Object.assign(car, { x: exit.x - d * inward, hidden: 0, speed: 8, whole: true });
        game.ambient.poseCar(car);
        car.mesh.visible = true;
      }
      return true;
    }, { exit, camera });
    assert.ok(hasTraffic, `${label} has traffic moving in both directions`);
    for (let frame = 0; frame <= 48; frame++) {
      await step();
      if (frame % 24 === 0) await page.screenshot({ path: `${shots}/${label}-traffic-${camera}-${frame}.png`, scale: "css" });
    }
  }
}

async function driveExit(url, scenario, expectedHeading, viewport = { width: 1280, height: 800 }, exitId) {
  const phone = viewport.width !== 1280;
  const eachExit = scenario === "every-exit";
  const measureApproach = scenario === "sightline" || scenario === "ramp";
  const holdModule = scenario === "release" || scenario === "reverse";
  const context = await browser.newContext(phone
    ? { viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport });
  const page = await context.newPage();
  let allowModule, requested = false;
  const released = new Promise((resolve) => { allowModule = resolve; });
  const origin = new URL(url).origin;
  const roadModule = (url) => url.origin === origin && url.pathname.endsWith("/src/game/road/mode.ts");
  try {
    await page.route(roadModule, async (route) => {
      requested = true;
      if (holdModule) await released;
      await route.continue();
    });
    await page.route(/\.mp3(?:\?|$)/, (route) => route.fulfill({ status: 204, body: "" }));
    await page.addInitScript(([key, save]) => localStorage.setItem(key, save), [`${storage}-progress-v1`, JSON.stringify(progress)]);
    await page.addInitScript(installClock);
    await page.goto(url, { waitUntil: "domcontentloaded" });
    const read = () => page.evaluate(() => window.__ew?.road.state());
    const words = page.locator('.road-overlay [data-way="words"]');
    const driving = async (state) => {
      if (state.phase === "briefing") {
        assertRoadContinuity(state);
        await (phone ? words.tap() : words.click());
        return (await read()).phase === "drive";
      }
      return state.phase === "drive";
    };
    const step = async (ms = 50) => {
      const draws = await page.evaluate((ms) => window.__step(1, ms), ms);
      for (const count of draws) assert.ok(count > 0 && count <= (phone ? 26 : 60), `${scenario}: road frame drew ${count} calls`);
    };
    const until = async (condition, message, limit = 250) => {
      for (let frame = 0; frame < limit; frame++) {
        await step();
        const state = await read();
        if (state && await condition(state)) return state;
      }
      assert.fail(`${scenario}: ${message}: ${JSON.stringify(await read())}`);
    };
    const before = await until((state) => state.presented?.scene === "town", "the town presents", 750);
    assert.equal(requested, false);
    const exit = exitId ? before.exits.find(({ id }) => id === exitId) : before.exit;
    assert.ok(exit, `found exit ${exitId}`);
    if (!eachExit) assert.ok(Math.abs(exit.outward - expectedHeading) < 0.01, "drives through the edition's physical exit");
    const guide = eachExit ? await townGuide(page, context, phone, exit) : null;
    const board = async () => {
      if (measureApproach && !puertoColibri) {
        const van = page.locator(".prompt").getByText(/^(Vairuoti|Drive)$/);
        await until(() => van.isVisible(), "the parked van can be driven", 750);
        await (phone ? van.tap() : van.click());
        return;
      }
      await page.evaluate(({ x, z, outward, bend, van, waypoint }) => {
        const { game } = window.__ew;
        const { rides } = game;
        const isVan = (car) => car.kind === "car" && car.model === "van"
          && Math.hypot(car.m.x - van.x, car.m.z - van.z) < 0.1;
        const ride = van ? rides.list.find(isVan) ?? [...rides.modeCars.keys()].find((car) => car.parked && isVan(car))
          : rides.find("park");
        if (ride?.kind !== "car") throw new Error("Could not find the town's test car");
        const distance = bend?.to < 0 ? 1.2 : 19;
        const start = { ...(waypoint ?? { x: x - Math.sin(outward) * distance, z: z - Math.cos(outward) * distance }), rot: outward };
        game.rides.resetPosition(ride, start);
        game.placeOnFoot(start.x - Math.cos(outward) * 2, start.z + Math.sin(outward) * 2, outward);
        if (!game.boardRide(ride)) throw new Error("Could not board the town's test car");
      }, { ...exit, van: measureApproach ? van : null, waypoint: guide?.start });
    };
    await Promise.all([
      page.waitForRequest((request) => roadModule(new URL(request.url()))),
      board(),
    ]);
    const aboard = await until(async (state) => requested && state.requested
      && (holdModule || state.ready)
      && await page.evaluate(() => window.__ew.game.rides.phase === "on"), "boards and requests the road");
    assert.equal(aboard.phase, "town");
    if (!eachExit) {
      if (phone) await page.evaluate(() => window.__ew.game.setJoystick(0, 1));
      else await page.keyboard.down("ArrowUp");
    }
    if (guide) {
      const label = `${process.env.WORLD_TEST_LABEL ?? storage}-${exit.id}-${phone ? "phone" : "computer"}`;
      let lastTown;
      const first = await until(async (state) => {
        if (state.phase === "briefing" || state.phase === "drive") return true;
        await guide.advance(false);
        if (state.onStrip && state.exitDistance >= 30.8) lastTown = await page.screenshot({ scale: "css" });
        return false;
      }, "drives from before the signed bend and hands off at the crest", 700);
      await guide.stop();
      assert.equal(first.exit.id, exit.id);
      assertRoadContinuity(first);
      assert.ok(lastTown, "the last town frame was captured before the crest");
      await assertExitExchange(page, first, lastTown, label, shots);
      const choose = async () => {
        const words = page.locator('.road-overlay [data-way="words"]');
        await (phone ? words.tap() : words.click());
      };
      if (first.phase === "briefing") await choose();
      await until((state) => state.phase === "drive", "drives in the desert");
      await page.keyboard.press("Escape");
      await until((state) => state.phase === "town", "returns to the same exit");
      const returned = await page.evaluate(() => {
        const { m } = window.__ew.game.rides.riding;
        return { x: m.x, z: m.z, heading: m.heading };
      });
      assert.ok(Math.hypot(returned.x - exit.return.x, returned.z - exit.return.z) < 11, `${label} returns near its sign`);
      assert.ok(Math.cos(returned.heading - exit.outward) < -0.99, `${label} points back into town`);

      const walkStart = guide.reset(-7);
      await page.evaluate(({ walkStart, outward }) => {
        const { game } = window.__ew;
        game.endRide(true);
        game.placeOnFoot(walkStart.x, walkStart.z, outward);
      }, { walkStart, outward: exit.outward });
      await step();
      await assertAsphaltJoin(page, exit, label, shots);
      const offer = await until(async (state) => {
        if (state.phase === "offer") return true;
        if (state.phase === "town") await guide.advance(true);
        else await guide.stop();
        return false;
      }, "walks the signed approach and receives a lift offer", 420);
      assert.equal(offer.exit.id, exit.id);
      const yes = page.locator('.road-choice[data-line="rd_a_yes"]');
      await (phone ? yes.tap() : yes.click());
      await until((state) => state.phase === "briefing" || state.phase === "drive", "accepts the lift");
      if ((await read()).phase === "briefing") await choose();
      const lifted = await until((state) => state.phase === "drive" && state.lifted, "drives the taxi");
      assert.equal(lifted.exit.id, exit.id);
      await page.evaluate(() => window.__ew.road.jumpTimer());
      const result = page.getByRole("dialog", { name: /Važiavimas baigtas|Drive over/i });
      await until(() => result.isVisible(), "finishes the lift run");
      const back = result.getByRole("button", { name: /Atgal į miestą|Back to town/i });
      await (phone ? back.tap() : back.click());
      const backInTown = await until((state) => state.phase === "town", "returns from the lift");
      assert.equal(backInTown.exit.id, exit.id);
      const player = await page.evaluate(() => window.__ew.game.player.root.position.toArray());
      assert.ok(Math.hypot(player[0] - exit.return.x, player[2] - exit.return.z) < 11, "the lift returns to the chosen road");
      await trafficSequence(page, step, exit, label, shots);
      console.log(`${label}: signed approach, crest, drive, lift and both returns passed`);
    } else if (measureApproach) {
      await until(driving, "enters the desert");
      await page.evaluate(() => {
        window.__ew.game.setJoystick(0, 0);
        window.__ew.road.steer(2);
      });
      if (!phone) await page.keyboard.up("ArrowUp");
      await page.locator(".road-gate").nth(2).waitFor({ state: "attached" });
      await page.evaluate(async () => { await document.fonts.ready; });
      if (scenario === "sightline") await assertOpeningSightline(page, read, step);
      else await assertRampTakeoff(page, read, step);
    } else {
      const approach = await until((state) => state.onStrip && state.exitDistance >= 20, "reaches the start of the holding band");
      const slowed = await until((state) => state.exitDistance >= 30, "approaches the crest with the road module held");
      assert.ok(slowed.townCar.speed > 0 && slowed.townCar.speed < approach.townCar.speed,
        "slows down before reaching the crest");
      const held = await until((state) => state.onStrip && state.exitDistance >= 31.99 && Math.abs(state.townCar.speed) < 0.1,
        "holds at the cold crest with town still running");
      assert.equal(held.ready, false);
      assert.equal(held.presented.scene, "town");
      assert.equal(held.outwardIntent, true);
      if (scenario === "release") {
        for (let i = 0; i < 60; i++) await step();
        const stillHeld = await read();
        assert.equal(stillHeld.presented.scene, "town");
        assert.ok(stillHeld.outwardIntent && Math.abs(stillHeld.exitDistance - held.exitDistance) < 0.05);
      }
      await page.keyboard.up("ArrowUp");
      if (scenario === "reverse") {
        await page.keyboard.down("ArrowDown");
        await until((state) => !state.outwardIntent && state.exitDistance < 29, "reverses back down the strip");
        await page.keyboard.up("ArrowDown");
      }
      allowModule();
      if (scenario === "reverse") {
        await until((state) => state.ready, "preparation completes while backing away");
        for (let i = 0; i < 24; i++) {
          await step();
          assert.equal((await read()).phase, "town");
        }
      } else {
        await until(driving, "automatically enters when the module arrives");
        await step(1000 / 60);
        assertCameraLaunch(await read());
      }
    }
  } finally {
    allowModule();
    await context.close();
  }
}

async function assertOpeningSightline(page, read, step) {
  let first, last, frames = 0;
  for (let i = 0; i < 150; i++) {
    await step(50);
    const state = await read();
    assert.equal(state.totalGates, 0, "checks the right lane on a fresh first-gate approach");
    const remaining = state.gateDistance / state.speed;
    if (remaining > 2.2) continue;
    if (remaining < 0.8) break;
    first ??= remaining;
    last = remaining;
    frames++;
    assert.equal(state.lane, 2);
    const intersections = await page.evaluate(() => {
      const { game, road } = window.__ew;
      const { track, view, gate } = game.modes.get("road").mode.run;
      const ray = new game.raycaster.constructor();
      const pieces = [...track.pieces.values()].filter(({ obstacles }) => obstacles.length);
      const kinds = new Set(pieces.flatMap(({ obstacles }) => obstacles.map(({ kind }) => kind)));
      if (kinds.size !== 3) throw new Error("Expected cactus, pole and wire triangles in the opening pieces");
      const meshes = pieces.map(({ mesh }) => mesh);
      const faceZ = road.state().registration.faceSize[2];
      const targets = [view.roof(view.car), ...gate.faces().map(({ world }) => view.camera.position.clone().set(0, 0, faceZ).applyMatrix4(world))];
      return targets.map((target) => {
        const direction = target.clone().sub(view.camera.position);
        ray.far = direction.length();
        ray.set(view.camera.position, direction.normalize());
        return ray.intersectObjects(meshes, false).flatMap((hit) => {
          const piece = pieces.find(({ mesh }) => mesh === hit.object);
          const vertex = hit.faceIndex * 3;
          return piece.obstacles.filter(({ start, end }) => vertex >= start && vertex < end).map(({ kind }) => kind);
        });
      });
    });
    assert.deepEqual(intersections, [[], [], [], []], `roof and words must be clear at ${remaining.toFixed(3)}s`);
  }
  assert.ok(first >= 2.1 && last <= 0.9 && frames >= 24, `sightline window sampled from ${first} to ${last}s over ${frames} frames`);
}

async function assertRampTakeoff(page, read, step) {
  let rampAt, trace = [];
  for (let i = 0; i < 4000; i++) {
    await step(1000 / 120);
    const state = await read();
    if (state.gates?.length && state.totalGates < 5) {
      await page.evaluate(() => window.__ew.road.forceGate(true));
      continue;
    }
    if (state.totalGates === 5 && state.nextRamp && rampAt === undefined) {
      rampAt = state.roadPosition + state.nextRamp.distance;
      await page.evaluate((lane) => window.__ew.road.steer(lane), state.nextRamp.lane);
    }
    if (rampAt === undefined) continue;
    assert.ok(state.drawCalls <= 60);
    if (state.roadPosition >= rampAt - 3) trace.push(state.liftHeight);
    if (state.roadPosition >= rampAt + 10) break;
  }
  assert.ok(rampAt !== undefined && trace.length >= 20, "traces the feedback wedge from toe past takeoff");
  assert.ok(Math.max(...trace) > 0.75, "the van launches off the lip");
  for (let i = 1; i < trace.length; i++) assert.ok(Math.abs(trace[i] - trace[i - 1]) < 0.06, "lift stays continuous");
}

async function checkOriginalExitAndRun() {
  const heights = process.env.WORLD_PHONE_HEIGHT ? [Number(process.env.WORLD_PHONE_HEIGHT)] : [844, 664];
  for (const [width, height, tier] of [[1280, 800, "rich"], [1280, 800, "lite"],
    ...heights.map((h) => [390, h, "lite"]), [844, 390, "lite"]]) {
    const phone = width !== 1280, sideways = width > height && phone;
    const label = sideways ? "landscape" : phone ? (height === 844 ? "phone" : `phone-${height}`) : `computer-${tier}`;
    const maxRoadCalls = phone ? 26 : 60;
    const context = await browser.newContext(phone
      ? { viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
      : { viewport: { width, height } });
    const page = await context.newPage();
    const errors = [], modelRequests = [], roadRequests = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("request", (req) => {
      const path = new URL(req.url()).pathname;
      if (/\/models\/cars\/cone(?:-flat)?\.glb$/.test(path)) modelRequests.push(path);
      // Source modules in Vite dev and the corresponding lazy entries in the production build.
      if (/\/src\/(?:game\/road\/mode\.ts|ui\/Road\.tsx)$/.test(path)
        || /\/assets\/(?:mode|Road)-[\w-]+\.js$/.test(path)) roadRequests.push(path);
    });
    await page.route(/\.mp3(?:\?|$)/, (request) => request.fulfill({ status: 204, body: "" }));
    await page.addInitScript(([key, save]) => localStorage.setItem(key, save), [`${storage}-progress-v1`, JSON.stringify(progress)]);
    await page.addInitScript(installClock);
    const url = new URL(base);
    if (!phone) url.searchParams.set("roadTier", tier);
    await page.goto(url.href, { waitUntil: "domcontentloaded" });

    const read = () => page.evaluate(() => window.__ew?.road.state());
    let registration;
    let milliseconds = 50, peakRoadCalls = 0;
    const rawStep = async (frames = 1) => {
      const draws = await page.evaluate(([n, ms]) => window.__step(n, ms), [frames, milliseconds]);
      for (const count of draws) {
        peakRoadCalls = Math.max(peakRoadCalls, count);
        assert.ok(count > 0 && count <= maxRoadCalls, `${label}: road frame drew ${count} calls`);
      }
    };
    const step = async (frames) => {
      if (!registration) return rawStep(frames);
      for (let i = 0; i < frames; i++) {
        await rawStep();
        registration.record(await sampleBoardRegistration(page, "road"));
      }
    };
    const waitFor = async (predicate, description, attempts = 150, frames = 5) => {
      for (let i = 0; i < attempts; i++) {
        await step(frames);
        if (await predicate()) return;
      }
      assert.fail(`${label}: ${description}: ${JSON.stringify(await read())}`);
    };
    const press = (element) => phone ? element.tap() : element.click();
    const chooseWords = () => press(page.locator('.road-overlay [data-way="words"]'));
    const shot = (name) => shots && page.screenshot({ path: `${shots}/${label}-road-${name}.png` });
    await waitFor(() => page.evaluate(() => window.__ew?.store.getState().screen === "play"), "town loads", 500);
    const helper = await page.evaluate(() => document.documentElement.lang);
    const ui = (lt, en) => helper === "en" ? en : lt;
    const hornLabel = ui("Signalas", "Horn");
    const sign = puertoColibri ? "Carretera del Desierto" : "Desert Road";
    assert.equal(await page.evaluate((name) => {
      let found = false;
      window.__ew.game.town.group.traverse((node) => { found ||= node.material?.map?.name === name; });
      return found;
    }, sign), true);
    // Keep the shipped clip manifest and selection logic. Silence recorded clips and speech fallback alike.
    await page.evaluate(() => {
      window.__roadAudio = [];
      window.__roadSfx = [];
      const sfx = window.__ew.audio.sfx.bind(window.__ew.audio);
      window.__ew.audio.sfx = (name) => { window.__roadSfx.push(name); sfx(name); };
      window.__ew.audio.play = async (voice, speed, text) => { window.__roadAudio.push({ voice, speed, text }); return true; };
    });
    const parked = phone && puertoColibri
      ? page.locator(".act-btn").and(page.getByRole("button", { name: ui("Vairuoti", "Drive"), exact: true }))
      : page.locator(".prompt").getByText(ui("Vairuoti", "Drive"), { exact: true });
    await waitFor(() => parked.isVisible(), "the west-facing van can be driven");
    const town = await read();
    assert.equal(town.phase, "town");
    assert.ok(town.drawCalls > 0 && town.fps > 0);
    assert.deepEqual(modelRequests, []);
    assert.deepEqual(roadRequests, [], "the desert chunk stays unloaded in town");
    const keys = await page.evaluate((van) => {
      const { game, store } = window.__ew;
      const mesh = game.rides.group.getObjectByName("parked-car-keys");
      const player = game.player.root.position, saved = player.clone();
      const marker = () => {
        const matrix = mesh.instanceMatrix.array;
        for (let i = 0; i < mesh.count; i++) {
          const j = i * 16;
          if (Math.abs(matrix[j + 12] - van.x) < 0.15 && Math.abs(matrix[j + 14] - van.z) < 0.15) {
            return player.clone().set(matrix[j + 12], matrix[j + 13], matrix[j + 14]);
          }
        }
      };
      const aboveVan = marker();
      const screen = aboveVan?.clone().project(game.rig.cam);
      player.set(van.x + 14.8, saved.y, van.z);
      game.rides.updateParkingKeys(0, true);
      const visibleBy15 = !!marker();
      player.x += 0.5;
      game.rides.updateParkingKeys(0, true);
      const hiddenPast15 = !marker();
      player.copy(saved);
      game.rides.updateParkingKeys(0, true);
      store.getState().setHud({ zoneBanner: null });
      return {
        aboveVan: aboveVan?.y > 1.9,
        onScreen: !!screen && Math.abs(screen.x) < 0.96 && Math.abs(screen.y) < 0.96 && Math.abs(screen.z) < 1,
        visibleBy15, hiddenPast15,
      };
    }, van);
    assert.deepEqual(keys, { aboveVan: true, onScreen: true, visibleBy15: true, hiddenPast15: true });
    await step(2);
    await shot("town-key");

    await press(parked);
    await waitFor(() => page.evaluate(() => window.__ew.game.rides.phase === "on" && !!window.__ew.game.rides.riding), "boards the parked van");
    assert.equal((await read()).requested, true, "the desert chunk is requested on boarding");
    const carId = await page.evaluate(() => window.__ew.game.rides.riding.id);
    assert.ok(carId.startsWith("parked-"));
    assert.equal(await page.evaluate(() => window.__ew.game.rides.group.getObjectByName("parked-car-keys").visible), false);
    await step(24);
    await page.evaluate(() => {
      const { game } = window.__ew;
      const car = game.ambient.traffic.find((c) => c.dir === -1 && Math.abs(c.lane + 9.5) < 0.5);
      if (!car) throw new Error("Expected a westbound Main Street traffic car");
      const fields = ["x", "speed", "grow", "whole", "hidden"];
      const saved = Object.fromEntries(fields.map((name) => [name, car[name]]));
      const { position, scale, visible } = car.mesh;
      const pos = position.clone(), size = scale.clone();
      Object.assign(car, { x: game.rides.riding.m.x - 8, speed: 0, grow: 1, whole: true, hidden: 0 });
      position.x = car.x;
      scale.setScalar(1);
      car.mesh.visible = true;
      const random = Math.random;
      Math.random = () => 0.1;
      window.__roadRestoreRandom = () => { Math.random = random; };
      window.__roadRestoreTraffic = () => {
        Object.assign(car, saved);
        position.copy(pos);
        scale.copy(size);
        car.mesh.visible = visible;
      };
    });
    if (phone) await press(page.getByRole("button", { name: hornLabel, exact: true }));
    else await page.keyboard.press("h");
    await page.evaluate(() => window.__roadRestoreRandom());
    await waitFor(() => page.evaluate(() => window.__roadSfx.includes("hornReply")), "nearby town traffic replies to the horn");
    await page.evaluate(() => window.__roadRestoreTraffic());
    if (puertoColibri) {
      // Stage the boarded van on the inland stretch so the test drives through the exit with normal controls.
      await page.evaluate(() => {
        const { game } = window.__ew;
        game.rides.resetPosition(game.rides.riding, { x: -1.65, z: 53, rot: 0 });
      });
      await step(24);
    }
    await waitFor(async () => (await read()).ready, "road meshes and shaders are ready before the warm approach", 150, 1);
    const atRest = await page.evaluate(() => window.__ew.game.rig.cam.fov);
    if (phone) await page.evaluate(() => window.__ew.game.setJoystick(0, 1));
    else await page.keyboard.down("ArrowUp");
    await waitFor(() => page.evaluate((initialFov) => {
      const { game } = window.__ew;
      const m = game.rides.riding.m;
      return m.pace > m.spec.max * 0.86 && game.rig.cam.fov > initialFov + 1.5;
    }, atRest), "the town camera widens at top speed");
    await waitFor(async () => {
      const { exitDistance, townCar, phase } = await read();
      return phase === "town" && exitDistance > -townCar.speed * 0.5 - 2.5;
    }, "approaches the actual signed exit", 240, 1);
    // A boost changes the time remaining, so sample layout and distance from the same draw.
    const measureGates = ({ minFont, minWidth }) => {
      const header = document.querySelector(".road-header")?.getBoundingClientRect();
      if (!header) return [];
      const controls = [...document.querySelectorAll(".road-mode .joy, .road-mode .brake-btn, .road-mode .drive-horn, .road-controls")]
        .map((element) => element.getBoundingClientRect());
      const gates = [...document.querySelectorAll(".road-gate-card:not(:disabled)")];
      return gates.map((gate, lane) => {
        const r = gate.getBoundingClientRect();
        const probe = (key) => gate.querySelector(`[data-face-probe="${key}"]`).getBoundingClientRect();
        const mid = probe("center"), em = probe("em"), font = Math.hypot(mid.x - em.x, mid.y - em.y);
        const lines = [...gate.querySelectorAll(":scope > span")];
        const name = gate.getAttribute("aria-label");
        const wholeWords = lines.map((line) => line.textContent).join(" ") === name
          && document.fonts.check("800 32px Nunito", name)
          && lines.every((line) => {
            const range = document.createRange();
            range.selectNodeContents(line);
            const word = range.getBoundingClientRect();
            const box = line.getBoundingClientRect();
            return getComputedStyle(line).whiteSpace === "nowrap"
              && word.left >= r.left - 0.5 && word.right <= r.right + 0.5
              && box.top >= r.top - 0.5 && box.bottom <= r.bottom + 0.5;
          });
        const separated = lane === 0 || r.left > gates[lane - 1].getBoundingClientRect().right;
        const visible = getComputedStyle(gate).visibility === "visible" && Number(getComputedStyle(gate).opacity) > 0;
        const inViewport = r.left >= 0 && r.right <= innerWidth && r.bottom < innerHeight;
        const clearHud = r.top > header.bottom && controls.every((c) => r.bottom < c.top || r.right < c.left || r.left > c.right);
        const readable = r.width >= minWidth && font >= minFont;
        return { name, lines: lines.map((line) => line.textContent), wholeWords, separated, visible, inViewport, clearHud, readable,
          fits: visible && wholeWords && separated && inViewport && clearHud && readable };
      });
    };
    const fitAtApproach = phone ? { minFont: 16, minWidth: 88 } : { minFont: 20, minWidth: 110 };
    const labels = page.locator(".road-gate-card");
    const waitForOptions = (samples) => page.waitForFunction((samples) => {
      const labels = [...document.querySelectorAll(".road-gate-card")];
      return labels.length === samples.length && labels.every((node, lane) => node.getAttribute("aria-label") === samples[lane]);
    }, samples, { polling: 20 });
    const checkOptions = async (samples, originals) => {
      // Compare the layouts on the same draw as the regular labels, with the simulation clock stopped.
      try {
        await page.evaluate(async (options) => {
          await document.fonts.load("800 32px Nunito", options.join(" "));
          window.__ew.road.previewOptions(options);
        }, samples);
        await waitForOptions(samples);
        const rows = await page.evaluate(measureGates, { minFont: 0, minWidth: 0 });
        assert.ok(rows.length === 3 && rows.every(({ fits }) => fits),
          `${label}: long labels and accents fit the boards: ${JSON.stringify(rows)}`);
      } finally {
        await page.evaluate(() => window.__ew.road.previewOptions());
        await waitForOptions(originals);
      }
    };
    await shot("departure");
    let last = await read(), first, firstChoice;
    let layout, lastLayout;
    const stillFeatures = new Map();
    const sampleHazards = (state) => {
      assert.ok(!state.propBatches.includes("weed"));
      for (const { kind, id, x, z } of state.hazards) {
        assert.ok(["cone", "rock", "cactus", "ramp", "boost"].includes(kind));
        const old = stillFeatures.get(id);
        if (old) assert.ok(Math.hypot(old.x - x, old.z - z) <= 0.001, `${kind} ${id} moved`);
        stillFeatures.set(id, { x, z });
      }
    };
    for (let frame = 0; frame < 360; frame++) {
      await step(1);
      const state = await read();
      if (state.phase === "briefing") {
        await assertWorldFrame(page, last, state, maxRoadCalls, label, shots);
        last = state;
        await chooseWords();
        milliseconds = 1000 / 60;
        continue;
      }
      if (!first || last.elapsed < 3) await assertWorldFrame(page, last, state, maxRoadCalls, label, shots);
      if (state.phase === "drive") {
        sampleHazards(state);
        if (!first) {
          first = state;
          assertCameraLaunch(state);
          milliseconds = 1000 / 60;
          await shot("first-road");
          if (phone) await page.evaluate(() => window.__ew.game.setJoystick(0, 0));
          else await page.keyboard.up("ArrowUp");
          await page.locator(".road-gate").nth(2).waitFor({ state: "attached" });
          await page.evaluate(async () => { await document.fonts.ready; });
          assert.equal(state.window, 3);
          assert.ok(state.hazards.every(({ s }) => s >= state.roadPosition + state.gateDistance + 12));
          assert.ok(state.gateIn + 0.05 >= state.cueEndsIn + state.window);
        } else assert.ok(state.roadPosition > last.roadPosition, "the warm handoff advances on every road frame");
        if (state.elapsed >= 0.5) milliseconds = 50;
        if (state.gateDistance <= 70) registration ??= new BoardRegistration("road", "16.7/50", maxRoadCalls);
        if (!layout) {
          assert.equal(state.totalGates, 0,
            `${label}: crossed the first gate before measuring readable banners. Last sample: ${JSON.stringify(lastLayout)}`);
          const secondsToGate = state.gateDistance / state.speed;
          if (secondsToGate >= 2.3) {
            const rows = await page.evaluate(measureGates, fitAtApproach);
            lastLayout = { elapsed: state.elapsed, gateDistance: state.gateDistance, secondsToGate, rows };
            if (rows.length === 3 && rows.every(({ fits }) => fits)) {
              layout = rows.map(({ fits }) => fits);
              await shot("gates");
              if (puertoColibri) await checkOptions(helper === "en"
                ? ["business meeting", "boarding pass", "lost luggage"]
                : ["kelionės tikslas", "darbo reikalai", "laba diena"], rows.map(({ name }) => name));
            }
          }
        }
        // Finish the straight-ahead verge samples first, then tap with time left to cross a lane.
        if (layout && firstChoice === undefined && state.elapsed >= 1.45) {
          assert.ok(state.gateIn >= 1.25, `the first card gets a real steering window (${state.gateIn}s left)`);
          firstChoice = state.right;
          const card = page.locator(`.road-gate-card[data-lane="${firstChoice}"]`);
          assert.equal(await card.getAttribute("aria-label"), state.gates[firstChoice]);
          await press(card);
        }
      } else assert.ok(state.exitDistance > last.exitDistance, "the warm approach advances on every town frame");
      last = state;
      if (first && state.elapsed >= 3 && firstChoice !== undefined) break;
    }
    assert.ok(first && last.elapsed >= 3, "samples the warm crest through its first three seconds");
    assert.deepEqual(layout, [true, true, true],
      `${label}: banner text fits whole words and clears the controls on the first gate approach. Last sample: ${JSON.stringify(lastLayout)}`);
    // Inspect resources and use the controls with the clock stopped on the same approach.
    assert.equal(await labels.count(), 3, "the first gate shows all three labels");
    assert.ok(modelRequests.length >= 2 && roadRequests.length > 0, "the road code and both cone models were requested");
    const road = await read();
    assert.equal(road.car, carId);
    assert.equal(road.model, "van");
    assert.equal(road.tier, tier);
    if (sideways) {
      const bottom = await labels.evaluateAll((nodes) => Math.max(...nodes.map((node) => node.getBoundingClientRect().bottom)) / innerHeight);
      assert.ok(bottom <= 0.27, `the sideways card row ends at ${(100 * bottom).toFixed(1)}%`);
    }
    assert.ok(road.drawCalls <= maxRoadCalls && road.fps > 0, `draw calls ${road.drawCalls}, FPS ${road.fps}`);
    assert.equal(road.gates.length, 3);
    assert.equal(await page.locator(".road-gates").getAttribute("lang"), helper);
    assert.equal(road.totalGates, 0, "the first prompt is still available to replay");
    if (phone) {
      const horn = page.getByRole("button", { name: hornLabel, exact: true });
      assert.equal(await horn.count(), 1);
      assert.equal(await page.locator(".road-mode .drive-horn").count(), 1);
      assert.equal(await page.locator(".road-mode .road-header").getByRole("button", { name: hornLabel }).count(), 0);
      const drift = await page.getByRole("button", { name: ui("Driftas", "Drift") }).boundingBox(), honk = await horn.boundingBox();
      assert.ok(drift && honk && honk.x + honk.width < drift.x && Math.abs(honk.y + honk.height / 2 - drift.y - drift.height / 2) < 10);
      const beeps = await page.evaluate(() => window.__roadSfx.filter((sound) => sound === "horn").length);
      await press(horn);
      assert.equal(await page.evaluate(() => window.__roadSfx.filter((sound) => sound === "horn").length), beeps + 1);
    }
    const replay = page.locator(".road-cue").getByRole("button", { name: ui("Klausyti dar kartą", "Listen again") });
    const beforeReplay = await page.evaluate(() => window.__roadAudio.length);
    await press(replay);
    await page.evaluate(async () => { await document.fonts.ready; });
    assert.equal(await page.locator(".road-dash h1").count(), 1);
    assert.equal(await page.locator(".road-dash .road-meters > span").count(), 2);
    const header = await page.locator(".road-header").boundingBox();
    const progressLine = await page.locator(".road-header > .road-progress").boundingBox();
    assert.ok(header && progressLine && progressLine.height === 3 && Math.abs(header.width - progressLine.width) < 1);

    assert.equal(await page.evaluate(() => window.__roadAudio.length), beforeReplay + 1, "replays the first prompt");
    const steerForGate = (number) => page.evaluate((number) => {
      const { road } = window.__ew;
      const { totalGates, right } = road.state();
      if (totalGates !== number - 1 || right === undefined) throw new Error(`Gate ${number} is no longer available to steer through`);
      road.steer(right);
    }, number);
    const waitForGate = (number, distance = Infinity) => waitFor(async () => {
      const state = await read();
      assert.ok(state.totalGates < number, `${label}: passed gate ${number} while waiting for its approach`);
      return state.totalGates === number - 1 && state.gates?.length === 3 && state.gateDistance <= distance;
    }, `approaches gate ${number}`, 250, distance === Infinity ? 4 : 1);

    // Keep the usual simulation budget while sampling every frame for the brief pass animation.
    const waitForGatePass = (total, description) =>
      waitFor(async () => (await read()).totalGates === total, description, 150 * 5, 1);
    const checkPassState = async () => {
      const state = await read();
      assert.equal(state.gates, undefined);
      assert.equal(await replay.count(), 0);
      assert.ok(state.drawCalls <= maxRoadCalls);
    };
    const rightLane = road.right;
    assert.deepEqual(await labels.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label"))), road.gates);
    assert.equal(firstChoice, rightLane, "the early card tap selects the current correct option");
    assert.equal(road.lane, firstChoice, "the car reaches the tapped lane before scoring");
    if (!road.choosing) await waitFor(async () => (await read()).choosing, "pulses the cards when the cue ends", 180, 1);
    assert.equal(await page.locator('.road-gates[data-choosing="true"] .road-gate-card').count(), 3);
    await waitFor(async () => (await read()).gateDistance < 38, "approaches the physical boards", 180, 1);
    const world = await sampleBoardRegistration(page, "road", true);
    assert.ok(world.samples.length >= 5 && world.samples.every(({ measured, projected }) =>
      Math.hypot(measured[0] - projected[0], measured[1] - projected[1]) < 0.5));
    if (sideways) {
      let folded = false;
      for (let i = 0; i < 70; i++) {
        const state = await read();
        if (state.totalGates) break;
        folded ||= state.registration.boards.some((board) => board.dock > 0);
        const gap = await page.evaluate(() => {
          const visible = (node) => getComputedStyle(node).visibility === "visible";
          const cards = [...document.querySelectorAll(".road-gate-card")].filter(visible);
          const signs = [...document.querySelectorAll(".road-gate")].filter(visible);
          if (!cards.length || !signs.length) return Infinity;
          return Math.min(...signs.map((node) => node.getBoundingClientRect().top))
            - Math.max(...cards.map((node) => node.getBoundingClientRect().bottom));
        });
        assert.ok(gap >= 7.9, `sideways sign clearance ${gap}px`);
        if (state.registration.boards.every((board) => board.dock === 1)) break;
        await step(1);
      }
      assert.ok(folded, "the landscape cards fold into the gate");
    }
    await waitForGatePass(1, "passes the correct gate");
    const hit = await read();
    assert.equal(hit.lane, rightLane);
    assert.equal(hit.rightGates, 1, `first gate wanted lane ${firstChoice}, reached ${hit.lane}`);
    assert.equal(hit.streak, 1);
    assert.equal(await page.getByText(ui("Teisingai!", "Right!"), { exact: true }).count(), 1);
    const rightBadge = page.locator('.road-feedback .kit-feedback[data-feedback="right"]');
    assert.equal(await rightBadge.locator('svg[width="16"]').count(), 1);
    assert.equal(await rightBadge.evaluate((el) => getComputedStyle(el).backgroundColor), "rgb(229, 243, 232)");
    assert.ok(hit.boost > 0);
    assert.ok(Math.abs(hit.archDistance) < 0.03, "scores as the front bumper crosses the arch");
    assert.equal(await page.locator('.road-gate[data-reaction="right"] .road-board-tick').count(), 1);
    assert.equal(await page.locator('.road-gate[data-reaction="right"]').getAttribute("aria-label"), road.gates[rightLane]);
    assert.equal(await page.locator(".road-points-pop").textContent(), "+100");
    await checkPassState();
    await shot("gate-right");
    await step(8);
    registration.verify();
    registration = undefined;
    await waitForGate(2, 70);
    milliseconds = 1000 / 120;
    registration = new BoardRegistration("road", milliseconds, maxRoadCalls);
    const { right: nextRightLane, gates: options } = await read();
    const wrongLane = (nextRightLane + 1) % 3;
    const wrongWord = options[wrongLane];
    await page.evaluate((lane) => window.__ew.road.steer(lane), wrongLane);
    await waitForGatePass(2, "passes the wrong gate");
    const miss = await read();
    assert.equal(miss.lane, wrongLane);
    assert.equal(miss.rightGates, 1);
    assert.equal(miss.streak, 0);
    const wrongCopy = ui("Ne visai. Teisingai:", "Not quite. It's:");
    assert.equal(await page.getByText(wrongCopy, { exact: true }).count(), 1);
    const retryBadge = page.locator('.road-feedback .kit-feedback[data-feedback="retry"]');
    assert.equal(await retryBadge.locator('svg[width="16"]').count(), 1);
    assert.equal(await retryBadge.evaluate((el) => getComputedStyle(el).color), "rgb(121, 71, 17)");
    const expectedWord = await page.locator('.road-gate[data-reaction="reveal"]').getAttribute("aria-label");
    assert.equal(await page.locator(".road-miss-comparison").textContent(), `× ${wrongWord} · ✓ ${expectedWord}`);
    assert.equal(await page.locator(".road-miss-comparison").getAttribute("lang"), helper);
    assert.ok(miss.wobble > 0);
    assert.ok((await page.locator(".road-feedback.wrong").innerText()).trim().length > wrongCopy.length);
    assert.equal(await page.locator('.road-gate[data-reaction="missed"]').getAttribute("aria-label"), wrongWord);
    const mark = page.locator(`.road-miss-anchor[data-lane="${wrongLane}"] .road-miss-mark`);
    assert.equal(await mark.textContent(), "×");
    assert.deepEqual(await mark.evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.width, style.height, style.animationDuration];
    }), ["37px", "37px", "0.4s"]);
    assert.equal(await page.locator('.road-gate[data-reaction="reveal"] .road-board-tick').count(), 1);
    await checkPassState();
    await step(19);
    await shot("gate-wrong");
    await step(32);
    assert.ok(await mark.isHidden());
    registration.verify();
    registration = undefined;
    assert.equal(await page.locator(".road-miss-comparison").count(), 1);
    await step(52);
    assert.equal(await page.locator(".road-miss-comparison").count(), 0);
    milliseconds = 50;

    await waitFor(async () => (await read()).speed > 12, "recovers from the missed gate");
    await page.evaluate(() => {
      const { game, road } = window.__ew;
      game.setJoystick(road.state().x >= 0 ? -0.82 : 0.82, 0);
      game.hold(true);
    });
    await waitFor(async () => (await read()).drifting, "steers with the drift control held", 35, 3);
    await step(4);
    assert.equal((await read()).drifting, true);
    const inFrame = ({ left, right, top, bottom }) => left > 0.015 && right < 0.985 && top > 0.08 && bottom < 0.98;
    assert.ok(inFrame((await read()).carFrame), "the whole car stays on screen during the drift");
    await shot("drift");
    await page.evaluate(() => {
      const { game } = window.__ew;
      game.hold(false);
      game.setJoystick(0, 0);
    });
    for (let gate = 3; gate <= 7; gate++) {
      await waitForGate(gate);
      await steerForGate(gate);
      const crossingFrames = gate === 5 ? 1 : 8;
      await waitFor(async () => (await read()).totalGates >= gate, `passes gate ${gate}`, 960 / crossingFrames, crossingFrames);
      assert.equal((await read()).rightGates, gate - 1, `takes the correct lane on gate ${gate}`);
      if (gate === 5) {
        const rampDistance = await page.evaluate(() => {
          const { road } = window.__ew;
          const ramp = road.state().nextRamp;
          if (!ramp || ramp.distance < 9) throw new Error(`Ramp must be at least 9 m ahead when steering: ${ramp?.distance}`);
          road.steer(ramp.lane);
          return ramp.distance;
        });
        assert.ok(rampDistance >= 9, `ramp is ${rampDistance.toFixed(2)} m ahead when steering`);
        await waitFor(async () => (await read()).liftHeight > 0.75, "launches off a feedback ramp", 60, 1);
        const jump = await read();
        assert.ok(jump.drawCalls <= maxRoadCalls && inFrame(jump.carFrame));
        await shot("jump");
      }
    }
    let gapNumber = 8;
    for (; gapNumber < 13; gapNumber++) {
      await waitForGate(gapNumber);
      if ((await read()).gap) break;
      await steerForGate(gapNumber);
      await waitForGatePass(gapNumber, "passes a listening gate before the first gap");
    }
    assert.ok((await read()).gap, "words mode adds a gap once eligible");
    await waitFor(() => labels.count().then((count) => count === 3), "the gap's three cards are visible");
    assert.equal(await page.getByText(ui("Kurio žodžio trūksta?", "Which word is missing?"), { exact: true }).count(), 1);
    assert.match(await page.locator(".road-gap").innerText(), /____/);
    assert.equal(await page.locator(".road-gates").getAttribute("lang"), puertoColibri ? "es" : "en");
    assert.deepEqual(await labels.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label"))), (await read()).gates);
    assert.ok((await read()).drawCalls <= maxRoadCalls);
    await shot("gap");
    if (puertoColibri) await checkOptions(["reunión", "mañana", "conferencia"], (await read()).gates);

    await steerForGate(gapNumber);
    await page.evaluate(() => window.__ew.road.jumpTimer(149.8));
    const result = page.getByRole("dialog", { name: ui("Važiavimas baigtas", "Drive over") });
    const back = result.getByRole("button", { name: ui("Atgal į miestą", "Back to town") });
    let finishArch = false, coasting = false;
    await waitFor(async () => {
      const state = await read();
      finishArch ||= state.landmark === "finish" && state.landmarkDistance > 0;
      coasting ||= state.phase === "drive" && state.coast > 0 && state.coast < 1.2;
      return result.isVisible();
    }, "crosses the finish and coasts into the ScoreCard", 400, 1);
    assert.ok(finishArch && coasting);
    assert.ok((await read()).coast >= 1.2);
    assert.equal((await read()).elapsed, 150);
    assert.equal((await read()).result.right, gapNumber - 1);
    assert.equal((await read()).result.total, gapNumber);

    assert.equal((await read()).result.missed.length, 1);
    assert.deepEqual(await result.locator(".mode-score-number").evaluate((number) => ({
      value: Number(number.textContent),
      animated: getComputedStyle(number).animationName,
    })), { value: (await read()).result.points, animated: "none" });
    assert.equal(await result.getByRole("button", { name: ui("Nuvesk mane", "Take me there") }).count(), 1);
    assert.match(await result.locator("dd").nth(2).innerText(), helper === "en" ? /^\d+\.\d km$/ : /^\d+,\d km$/);
    const best = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), ghostKey);
    assert.equal(best.points, (await read()).result.points);
    assert.ok(best.frames.length > 1);
    await shot("result");
    await press(result.getByRole("button", { name: ui("Dar kartą", "Try again") }));
    if (puertoColibri) await chooseWords();
    await waitFor(async () => (await read()).phase === "drive", "retries directly on the road");
    await steerForGate(1);
    let ghostSeen = false;
    await waitFor(async () => {
      const state = await read();
      assert.ok(state.drawCalls > 0 && state.drawCalls <= maxRoadCalls, `retry drew ${state.drawCalls} calls`);
      if (state.visibleGhost) ghostSeen = true;
      return state.totalGates === 1 && state.boost <= 0;
    }, "checks replay through the first gate and its boost", 180, 1);
    assert.equal((await read()).rightGates, 1, "answers the first gate on the retry");
    assert.ok(ghostSeen, "the best-run ghost is drawn on the retry");
    // Exercise both route features while preserving each in-flight gate's clear zone.
    if (!phone && tier === "rich") {
      for (const [index, clock] of [[1, 43.2], [2, 93.2]]) {
        await page.evaluate((elapsed) => window.__ew.road.jumpTimer(elapsed), clock);
        await waitFor(async () => {
          const state = await read();
          return state.checkpoint === index && state.landmark === "checkpoint" && state.landmarkDistance > 0;
        }, `places checkpoint ${index} ahead of the car`);
        const milestone = await read();
        assert.ok(milestone.archDistance === undefined || milestone.landmarkDistance > milestone.archDistance + 12);
        await waitFor(async () => (await read()).checkpointsPassed === index, `drives through checkpoint ${index}`, 240, 1);
        assert.equal(await page.locator(".road-progress-tick[data-reached]").count(), index);
        const count = page.locator(".road-checkpoint-count");
        assert.equal(await count.textContent(), `${index}/2`);
        assert.deepEqual(await count.evaluate((node) => {
          const style = getComputedStyle(node);
          return [style.animationDuration, style.fontSize === getComputedStyle(node.closest(".road-timer-value")).fontSize];
        }), ["1.2s", true]);
        await waitFor(async () => (await read()).landmark === undefined, "leaves the checkpoint behind");
        await shot(index === 1 ? "canyon" : "sunset-mesa");
      }
    }
    if (phone && height === 844) {
      await page.setViewportSize({ width: height, height: 390 });
      await step(2);
      assert.ok(await page.locator(".road-mode .joy, .road-mode .brake-btn, .road-mode .drive-horn")
        .evaluateAll((nodes) => nodes.length === 3 && nodes.every((node) => {
          const rect = node.getBoundingClientRect();
          return rect.width > 0 && rect.top >= 0 && rect.bottom <= innerHeight;
        })), "road touch controls fit on a sideways phone");
      await shot("sideways");
      await page.setViewportSize({ width: 390, height });
      await step(2);
    }
    await page.evaluate(() => window.__ew.road.jumpTimer(149.95));
    await waitFor(() => result.isVisible(), "finishes the retry");
    await press(back);
    await waitFor(async () => (await read()).phase === "town", "returns to town");
    assert.equal(await page.evaluate(({ id, puertoColibri }) => {
      const ride = window.__ew.game.rides.riding;
      return ride?.id === id && (puertoColibri ? ride.m.z >= 78 && ride.m.z < 90 && Math.cos(ride.m.heading) < -0.99
        : ride.m.x > -110 && ride.m.x < -94 && Math.sin(ride.m.heading) > 0.99);
    }, { id: carId, puertoColibri }), true, "the same car faces into town");

    await page.evaluate(() => window.__ew.game.interact());
    await waitFor(() => page.evaluate(() => !window.__ew.game.rides.riding), "gets out of the parked car");
    await page.evaluate((puertoColibri) => {
      const { game } = window.__ew;
      if (puertoColibri) game.placeOnFoot(0, 91.6, 0);
      else game.placeOnFoot(-109.4, -15.6, -Math.PI / 2);
      game.setJoystick(0, 1);
    }, puertoColibri);
    const yes = page.locator('.road-choice[data-line="rd_a_yes"]');
    // (the driver at the wheel under the taxi's roof is out of sight; standing beside it, in sight; beside the learner
    // on the road, under the roof again)
    const liftDriver = () => page.evaluate(() => window.__ew.game.modes.get("road").mode?.lift?.driver.root.visible);
    await waitFor(async () => (await read()).phase === "approach", "walking to the boundary calls the taxi", 750, 1);
    assert.equal(await liftDriver(), false, "the taxi driver drives up out of sight under the taxi's roof");
    await waitFor(() => yes.isVisible(), "walking to the boundary summons the taxi driver's lift");
    assert.equal(await liftDriver(), true, "the taxi driver stands beside the taxi, in sight");
    await page.evaluate(() => window.__ew.game.setJoystick(0, 0));
    const liftLine = puertoColibri ? "¿Le doy un aventón? Súbase, ¡hoy maneja usted!" : "Need a lift? Hop in, you drive!";
    assert.ok(await page.evaluate((line) => window.__roadAudio.some(({ text }) => text === line), liftLine));
    assert.equal(await yes.locator("span").innerText(), puertoColibri ? "¡Sí, gracias!" : "Sure, thanks!");
    assert.equal(await page.locator('.road-choice[data-line="rd_a_no"]').count(), 1);
    const frame = (await read()).liftFrame;
    for (const [name, point] of Object.entries(frame ?? {})) {
      assert.ok(point.x > 0.08 && point.x < 0.92 && point.y > 0.07 && point.y < 0.5, `${name} is framed above the lift cards: ${JSON.stringify(point)}`);
    }
    assert.ok(frame?.face && frame?.taxi);
    await shot("lift");
    await press(yes);
    if (puertoColibri) {
      await waitFor(async () => (await read()).phase === "briefing", "the taxi offers a choice before driving");
      await chooseWords();
    }
    await waitFor(async () => {
      const state = await read();
      return state.phase === "drive" && state.lifted && state.model === "taxi";
    }, "accepts the lift and starts driving the taxi");
    assert.equal(await liftDriver(), false, "the taxi driver rides beside the learner out of sight under the taxi's roof");
    await waitFor(() => page.getByText(ui("Geriausias važiavimas", "Best run"), { exact: true }).isVisible(), "the best run is available as a ghost");
    await page.evaluate(() => window.__ew.road.jumpTimer());
    await waitFor(() => result.isVisible(), "shows the taxi run's result");
    await waitFor(() => page.locator('[data-line="rd_end"]').isVisible(), "the driver's ending line is shown with the score");
    const endLine = puertoColibri ? "¡Muy bien manejado! Ya regresamos al pueblo." : "Nice drive! Let's head back to town.";
    assert.ok(await page.evaluate((line) => window.__roadAudio.some(({ text }) => text === line), endLine));
    await press(back);
    await waitFor(async () => (await read()).phase === "town", "the lift taxi returns to town");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`Road passed on ${label}, town/road draw calls ${town.drawCalls}/${road.drawCalls}, road peak ${peakRoadCalls}`);
  }
  const outward = puertoColibri ? 0 : -Math.PI / 2;
  await driveExit(base, "release", outward);
  await driveExit(base, "reverse", outward);
  await driveExit(base, "sightline", outward, { width: 390, height: 844 });
  await driveExit(base, "sightline", outward, { width: 844, height: 390 });
  await driveExit(base, "ramp", outward);
}
try {
  if (!process.env.WORLD_LEGACY_ONLY) {
    const exits = ["main-west", "main-east", "harbor-west", "harbor-east", "oak-west", "oak-east", "center-south"];
    for (const exit of exits) {
      if (process.env.WORLD_EXIT_ID && exit !== process.env.WORLD_EXIT_ID) continue;
      for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
        await driveExit(base, "every-exit", undefined, viewport, exit);
      }
    }
  }
  if (!process.env.WORLD_EXITS_ONLY) await checkOriginalExitAndRun();
} finally {
  await browser.close();
}
