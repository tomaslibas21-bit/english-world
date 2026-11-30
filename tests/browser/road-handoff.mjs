import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const loading = ".ew-loading, .road-loading, .sea-loading";
const difference = (a, b) => Math.hypot(...a.map((n, i) => n - b[i]));
const angle = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.reduce((n, q, i) => n + q * b[i], 0)))) * 180 / Math.PI;
const referenceDraws = new WeakMap();

export function assertRoadContinuity(first) {
  assert.equal(first.elapsed, 0);
  assert.equal(first.roadPosition, 0);
  assert.ok(first.gateDistance > 0 && first.window === 3, "the prepared first gate starts a timed approach");
  const { town, road } = first.continuity;
  for (const key of ["car", "rider", "camera"]) assert.ok(difference(town[key], road[key]) <= 0.01, `${key} moved at the crest`);
  for (const key of ["rotation", "carRotation"]) assert.ok(angle(town[key], road[key]) <= 0.1, `${key} changed at the crest`);
  assert.ok(Math.abs(town.fov - road.fov) <= 0.1);
  assert.deepEqual(road.viewOffset, town.viewOffset);
  assert.ok(difference(town.roof, road.roof) <= 1, "the roof stays registered");
  for (let i = 0; i < 2; i++) assert.ok(difference(town.posts[i], road.posts[i]) <= 1, `verge post ${i} stays registered`);
}

export function assertCameraLaunch(frame) {
  assert.ok(frame.elapsed <= 0.05, "samples the first driving draw");
  const { horizonY, chassisWidth } = frame.settleFrame;
  const portrait = frame.registration.height / frame.registration.width > 1.15;
  assert.ok(Math.abs(horizonY - (portrait ? 0.38 : 0.42)) < 0.018, "the normal horizon is ready on launch");
  assert.ok(Math.abs(chassisWidth - (portrait ? 0.24 : 0.116)) < (portrait ? 0.065 : 0.032), "the chassis starts at chase scale");
}

async function groundPatches(page, near) {
  return page.evaluate((near) => {
    const { game } = window.__ew;
    const { view, track, car } = game.modes.get("road").mode.run;
    const camera = view.camera, ray = new game.raycaster.constructor();
    const ndc = camera.position.clone();
    const pieces = [...track.pieces.values()];
    const meshes = pieces.map(({ mesh }) => mesh);
    const hud = [...document.querySelectorAll(".road-header, .road-mode .joy, .road-mode .brake-btn, .road-mode .drive-horn, .road-controls")]
      .map((node) => node.getBoundingClientRect());
    const ground = (x, y, side) => {
      ray.setFromCamera(ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0), camera);
      const hit = ray.intersectObjects(meshes, false)[0];
      if (!hit) return false;
      const piece = pieces.find(({ mesh }) => mesh === hit.object);
      const vertex = hit.faceIndex * 3;
      const s = -hit.point.z;
      const t = Math.max(0, Math.min(1, s / 50));
      const xFromRoad = hit.point.x - (7 * Math.sin(s / 55) + 3 * Math.sin(s / 24)) * t * t * (3 - 2 * t);
      return (vertex < piece.vergeVertices || vertex >= piece.terrainStart)
        && xFromRoad * side >= 8.4 && xFromRoad * side < 34 && (!near || Math.abs(car.s - s) <= 32);
    };
    return [-1, 1].map((side) => {
      const points = [];
      const sample = (x, y) => {
        if (hud.some((r) => x + 2 >= r.left && x - 2 <= r.right && y + 2 >= r.top && y - 2 <= r.bottom)) return;
        if (ground(x, y, side) && [-2, 2].every((dx) => [-2, 2].every((dy) => ground(x + dx, y + dy, side)))) {
          points.push([x, y]);
        }
      };
      for (let yf = 0.96; yf >= 0.36; yf -= 0.025) {
        for (const xf of [0.04, 0.12, 0.20, 0.28, 0.36, 0.42]) {
          const x = Math.round(innerWidth * (side < 0 ? xf : 1 - xf)), y = Math.round(innerHeight * yf);
          sample(x, y);
          if (points.length === 2) return points;
        }
      }
      // At the Calle Ceiba exchange, the portrait view can put bare sand between
      // the outermost grid column and the edge. Search in whole 5 px patches there.
      if (!near && !points.length) {
        for (let offset = 2; offset <= innerWidth * 0.42; offset += 5) {
          const x = side < 0 ? offset : innerWidth - 1 - offset;
          for (let y = Math.round(innerHeight * 0.96); y >= Math.round(innerHeight * 0.36); y -= 5) {
            sample(x, y);
            if (points.length === 2) return points;
          }
        }
      }
      return points;
    });
  }, near);
}

async function patchColors(page, image, points) {
  return page.evaluate(async ({ data, points }) => {
    const png = Uint8Array.from(atob(data), (value) => value.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([png], { type: "image/png" }));
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    return points.map(([x, y]) => {
      const pixels = ctx.getImageData(x - 2, y - 2, 5, 5).data;
      return [0, 1, 2].map((channel) => Array.from({ length: 25 }, (_, i) => pixels[4 * i + channel]).sort((a, b) => a - b)[12]);
    });
  }, { data: image.toString("base64"), points });
}

async function assertTerrainExchange(page, roadImage, landmarks, label, shots) {
  const projections = await page.evaluate((landmarks) => {
    const { game } = window.__ew;
    const { view, track } = game.modes.get("road").mode.run;
    const preview = game.town.group.getObjectByName("desert-road-crest");
    const nearest = (mesh, want, camera) => {
      const vertices = mesh.geometry.getAttribute("position"), vertex = want.clone(), best = want.clone();
      let distance = Infinity;
      for (let i = 0; i < vertices.count; i++) {
        vertex.fromBufferAttribute(vertices, i);
        const d = vertex.distanceToSquared(want);
        if (d < distance) { distance = d; best.copy(vertex); }
      }
      best.applyMatrix4(mesh.matrixWorld).project(camera);
      return { distance: Math.sqrt(distance), pixel: [(1 + best.x) * innerWidth / 2, (1 - best.y) * innerHeight / 2] };
    };
    return Object.entries(landmarks).filter(([name]) => name !== "gate").map(([name, xyz]) => {
      const anchor = view.camera.position.clone().fromArray(xyz);
      const actual = track.pieces.get(name === "pole" ? 0 : 1).mesh;
      const town = nearest(preview, anchor, game.rig.cam);
      const road = nearest(actual, actual.worldToLocal(anchor.clone()), view.camera);
      return { name, town, road };
    });
  }, landmarks);
  for (const { name, town, road } of projections) {
    assert.ok(town.distance <= 0.01 && road.distance <= 0.01, `${name} is present in both rendered meshes`);
    assert.ok(difference(town.pixel, road.pixel) <= 2, `${name} shifted at the crest`);
  }
  const patches = await groundPatches(page, false);
  assert.ok(patches.every((side) => side.length), "bare ground is exposed on both sides at exchange");
  await page.evaluate(() => {
    const { game } = window.__ew;
    game.renderer.render(game.scene, game.rig.cam);
  });
  let townImage;
  try {
    townImage = await page.screenshot({ scale: "css" });
  } finally {
    await page.evaluate(() => {
      const { game } = window.__ew;
      const { view } = game.modes.get("road").mode.run;
      game.renderer.render(view.scene, view.camera);
    });
    referenceDraws.set(page, 2);
  }
  const points = patches.flat();
  const town = await patchColors(page, townImage, points), road = await patchColors(page, roadImage, points);
  if (shots) await Promise.all([
    writeFile(join(shots, `${label}-road-exchange-town.png`), townImage),
    writeFile(join(shots, `${label}-road-exchange-road.png`), roadImage),
  ]);
  road.forEach((rgb, i) => assert.ok(rgb.every((channel, c) => Math.abs(channel - town[i][c]) <= 12),
    `bare ground at ${points[i]} changes from ${town[i]} to ${rgb}`));
}

export async function assertWorldFrame(page, previous, state, drawLimit, label, shots) {
  const image = await page.screenshot({ scale: "css" });
  try {
    assert.equal(state.presented.serial, previous.presented.serial + 1 + (referenceDraws.get(page) ?? 0), "one presented world per step");
    referenceDraws.delete(page);
    assert.ok(state.presented.scene === "town" || state.presented.scene === "road");
    assert.ok(state.drawCalls > 0, "the presented world made draw calls");
    if (state.presented.scene === "road" && state.phase === "briefing") assertRoadContinuity(state);
    if (state.presented.scene === "road") assert.ok(state.drawCalls <= drawLimit, `road draw calls ${state.drawCalls}`);
    assert.equal(await page.locator(loading).count(), 0);
    assert.ok(await page.locator(".fade").evaluate((node) => Number(getComputedStyle(node).opacity) < 0.01));
    const contrast = await page.evaluate(async ({ data, firstAsphalt }) => {
      const bytes = Uint8Array.from(atob(data), (value) => value.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
      const canvas = new OffscreenCanvas(image.width, image.height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0);
      image.close();
      const w = canvas.width, h = canvas.height;
      const median = (x, y) => {
        const pixels = ctx.getImageData(Math.round(Math.min(w - 3, Math.max(2, x))) - 2,
          Math.round(Math.min(h - 3, Math.max(2, y))) - 2, 5, 5).data;
        return [0, 1, 2].map((channel) => Array.from({ length: 25 }, (_, i) => pixels[4 * i + channel]).sort((a, b) => a - b)[12]);
      };
      // Use positions on both sides of the projected roof, with room clear of the HUD and touch controls.
      const { game, road } = window.__ew;
      const state = road.state(), frame = state.carFrame;
      const car = game.rides.riding.mesh.position;
      const town = car.clone().project(game.rig.cam);
      const carX = frame ? (frame.left + frame.right) / 2 * w : (town.x + 1) / 2 * w;
      const carY = frame ? (frame.top + frame.bottom) / 2 * h : (1 - town.y) / 2 * h;
      const y = Math.min(h * 0.75, Math.max(h * 0.50, carY + 10));
      const asphalt = firstAsphalt ?? [carX + (carX > w / 2 ? -1 : 1) * w * 0.15, y];
      return Math.max(...[0.17, 0.83].map((x) => {
        const sky = median(w * x, h * 0.23);
        const road = median(...asphalt);
        return Math.max(...sky.map((value, i) => Math.abs(value - road[i])));
      }));
    }, { data: image.toString("base64"), firstAsphalt: state.phase === "briefing" ? state.continuity?.road.asphalt : undefined });
    assert.ok(contrast >= 12, `sky and road contrast only ${contrast} RGB levels`);
    if (state.phase === "briefing") await assertTerrainExchange(page, image, state.continuity.road.landmarks, label, shots);
    // The wide desktop view exposes both verges alongside the van after launch.
    if (drawLimit === 60 && state.elapsed >= 1 - 1e-6 && state.elapsed <= 1.4 + 1e-6) {
      const patches = await groundPatches(page, true);
      assert.ok(patches.every((side) => side.length), `near verge is exposed on both sides at ${state.elapsed}s`);
      const samples = await patchColors(page, image, patches.flat());
      assert.ok(samples.every(([r, g]) => r - g >= 10), `near verge at ${state.elapsed}s has RGB ${JSON.stringify(samples)}`);
    }
  } catch (error) {
    const dir = shots ?? join(tmpdir(), "road-browser-failures");
    await mkdir(dir, { recursive: true });
    const file = join(dir, `${label}-first-failing-handoff.png`);
    await writeFile(file, image);
    throw new Error(`${error.message}; saved ${file}`, { cause: error });
  }
}

export async function assertExitExchange(page, first, lastTown, label, shots) {
  const road = await page.screenshot({ scale: "css" });
  if (shots) await Promise.all([
    writeFile(join(shots, `${label}-crest-town.png`), lastTown),
    writeFile(join(shots, `${label}-crest-road.png`), road),
  ]);
  const poleDistances = await page.evaluate(({ exit, pole }) => {
    const { game } = window.__ew;
    const { track, view } = game.modes.get("road").mode.run;
    const preview = game.town.group.getObjectByName("desert-road-crest");
    const local = view.camera.position.clone().fromArray(pole);
    const { outward, x, z } = exit;
    const nx = Math.sin(outward), nz = Math.cos(outward);
    const world = local.clone().set(x + nx * 32 - nz * local.x - nx * local.z,
      1.32 + local.y, z + nz * 32 + nx * local.x - nz * local.z);
    const closest = (mesh, point) => {
      const position = mesh.geometry.getAttribute("position");
      const vertex = point.clone();
      let distance = Infinity;
      for (let i = 0; i < position.count; i++) {
        vertex.fromBufferAttribute(position, i);
        distance = Math.min(distance, vertex.distanceToSquared(point));
      }
      return Math.sqrt(distance);
    };
    return [closest(preview, preview.worldToLocal(world)), closest(track.pieces.get(0).mesh, local)];
  }, { exit: first.exit, pole: first.continuity.road.landmarks.pole });
  assert.ok(poleDistances.every((metres) => metres < 0.02), "the road's first utility pole is present on both sides of the exchange");
  const asphalt = first.continuity.road.asphalt;
  const [townColor] = await patchColors(page, lastTown, [asphalt.map(Math.round)]);
  const [roadColor] = await patchColors(page, road, [asphalt.map(Math.round)]);
  assert.ok(difference(townColor, roadColor) <= 42, `${label} asphalt across the crest changed from ${townColor} to ${roadColor}`);
}

export async function assertAsphaltJoin(page, exit, label, shots) {
  const png = await page.screenshot({ scale: "css" });
  if (shots) await writeFile(join(shots, `${label}-approach.png`), png);
  const pairs = await page.evaluate(async (edge) => {
    const { frameFor, ASPHALT_END, roadHeight } = await import("/src/game/world/roadExit.ts");
    const { game } = window.__ew;
    const camera = game.rig.cam;
    const matrix = frameFor(edge).toTown;
    return [-0.29, -0.19, 0.19, 0.29].map((side) => [-0.65, 0.65].map((delta) => {
      const s = ASPHALT_END + delta;
      const v = camera.position.clone().set(edge.width * side, roadHeight(s) + 0.003, -s).applyMatrix4(matrix).project(camera);
      return [Math.round((v.x + 1) * innerWidth / 2), Math.round((1 - v.y) * innerHeight / 2)];
    })).filter((pair) => pair.every(([x, y]) => x > innerWidth * 0.13 && x < innerWidth * 0.87
      && y > innerHeight * 0.31 && y < innerHeight * 0.72));
  }, exit);
  assert.ok(pairs.length > 0, `${label} shows bare asphalt on both sides of the join`);
  const colors = await patchColors(page, png, pairs.flat());
  const errors = pairs.map((_, i) => difference(colors[2 * i], colors[2 * i + 1]));
  assert.ok(Math.min(...errors) <= 20, `${label} asphalt across the join changed by ${errors} RGB distance`);
}
