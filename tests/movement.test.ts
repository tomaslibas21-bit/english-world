// The walk (movement.ts), the follow camera's room (occlusion.ts, camera.ts) and the trees that fade (fade.ts), without
// a browser: the direction pressed and the camera's swing, the eased turn and speed, the jump and what it can land on (ledges.ts), the shore (water.ts), what blocks the
// camera's line to the player and where the camera ends up.
import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { Steer, Gait, Hop, angleDiff, avoidPeopleInWay, springStep } from "../src/game/movement";
import { OcclusionField } from "../src/game/occlusion";
import { wantFade } from "../src/game/fade";
import { CameraRig } from "../src/game/camera";
import { NavGrid } from "../src/game/nav";
import { Colliders } from "../src/game/world/util";
import { Ledges, TOE } from "../src/game/ledges";
import { carGeometry } from "../src/game/world/car";
import { Wading, sandY, floorY, DECKS, SHORE, SEA_LEVEL } from "../src/game/water";

const PI = Math.PI;
const near = (a: number, b: number, eps = 1e-6) => Math.abs(angleDiff(a, b)) < eps;

describe("walking toward a tap", () => {
  const grid = () => {
    const col = new Colliders();
    col.addBox(3.5, 2.5, 0.5, 5);
    return new NavGrid(0, 0, 7, 5, 1, col, 0);
  };

  it("takes the same path when the goal is reachable", () => {
    const nav = grid();
    expect(nav.path(0.5, 1.5, 2.3, 4.2, true)).toEqual(nav.path(0.5, 1.5, 2.3, 4.2));
  });

  it("routes around a movable vehicle and frees its previous footprint on the next walk", () => {
    const col = new Colliders();
    col.addBox(8.5, 4.5, 1, 1);
    const nav = new NavGrid(0, 0, 12, 8, 0.5, col);
    const vehicle = { x: 5, z: 3, heading: Math.PI / 2, hl: 2, hw: 0.8 };
    const vehicles = [vehicle];
    nav.dynamicObstacles = () => vehicles;
    const path = nav.path(1, 3, 9, 3)!;
    expect(path.at(-1)).toEqual([9, 3]);
    expect(nav.lineFree(1, 3, 9, 3)).toBe(false);
    expect(nav.free(nav.idx(6.5, 3))).toBe(false);
    expect(nav.free(nav.idx(5, 4.6))).toBe(true);

    vehicle.z = 6;
    expect(nav.path(1, 3, 9, 3)).toEqual([[1, 3], [9, 3]]);
    expect(nav.free(nav.idx(5, 3))).toBe(true);
    expect(nav.free(nav.idx(5, 6))).toBe(false);
    vehicles.length = 0;
    nav.path(1, 3, 9, 3);
    expect(nav.free(nav.idx(5, 6))).toBe(true);
    expect(nav.free(nav.idx(8.5, 4.5))).toBe(false);
  });

  it("ends at the nearest reachable cell when a wall divides the grid", () => {
    const nav = grid();
    expect(nav.path(0.5, 1.5, 5.4, 2.2)).toBeNull();
    expect(nav.path(0.5, 1.5, 5.4, 2.2, true)?.at(-1)).toEqual([2.5, 2.5]);
    expect(nav.path(2.5, 2.5, 5.4, 2.2, true)).toBeNull();
  });

  it("chooses the shorter path when cells tie, even for a goal far outside the grid", () => {
    expect(grid().path(0.5, 1.5, 40, 2, true)?.at(-1)).toEqual([2.5, 1.5]);
    expect(grid().path(0.5, 1.5, 3.5, 2, true)?.at(-1)).toEqual([2.5, 1.5]);
  });
});

describe("angles and springs", () => {
  it("angleDiff takes the short way round", () => {
    expect(angleDiff(0.1, -0.1)).toBeCloseTo(0.2);
    expect(angleDiff(PI - 0.1, -PI + 0.1)).toBeCloseTo(-0.2);
    expect(angleDiff(3 * PI, 0)).toBeCloseTo(PI);
  });
  it("a critically damped step never overshoots and gets there, even in one long step", () => {
    let x = 0, v = 0, max = 0;
    for (let i = 0; i < 120; i++) { [x, v] = springStep(x, v, 1, 12, 1 / 60); max = Math.max(max, x); }
    expect(max).toBeLessThanOrEqual(1 + 1e-9);
    expect(x).toBeGreaterThan(0.999);
    [x, v] = springStep(0, 0, 1, 12, 0.05);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(1);
  });
});

describe("Steer: the direction pressed", () => {
  it("the back key means towards the camera, and stays put in the world while the camera swings in behind", () => {
    const s = new Steer();
    const yaw0 = 0.3;
    const r = s.update(0, -1, false, yaw0, 0, 1 / 60);
    expect(near(r.dir!, yaw0 + PI)).toBe(true);
    // the camera swings round by itself, a quarter of the way at a time: the heading doesn't move
    let yaw = yaw0;
    for (let i = 0; i < 4; i++) {
      yaw += PI / 4;
      expect(near(s.update(0, -1, false, yaw, 0, 1 / 60).dir!, yaw0 + PI)).toBe(true);
    }
  });

  it("once the camera is behind them, the back key with a side key turns that way on the screen (no running back)", () => {
    const s = new Steer();
    s.update(0, -1, false, 0, 0, 1 / 60); // heading π
    const yaw = PI; // the camera has come round behind: back is now "on"
    s.update(0, -1, false, yaw, 0, 1 / 60);
    const r = s.update(1, -1, false, yaw, 0, 1 / 60); // back + right
    // up-and-right on the screen: 45° to the right of where the camera looks (right = yaw − π/2)
    expect(near(r.dir!, yaw - PI / 4)).toBe(true);
    // and the side key alone means the side, as the screen shows it
    expect(near(s.update(1, 0, false, yaw, 0, 1 / 60).dir!, yaw - PI / 2)).toBe(true);
  });

  it("dragging the view while a key is held steers with it", () => {
    const s = new Steer();
    s.update(0, 1, false, 0, 0, 1 / 60);
    const r = s.update(0, 1, false, 0.4, 0.4, 1 / 60);
    expect(near(r.dir!, 0.4)).toBe(true);
  });

  it("a held helm direction follows a drag and ignores the camera swing", () => {
    const s = new Steer(0, false);
    expect(near(s.update(0, -1, true, 0, 0, 0.02).dir!, PI)).toBe(true);
    expect(near(s.update(0, -1, true, PI, 0, 0.02).dir!, PI)).toBe(true);
    expect(near(s.update(0, -1, true, PI + 0.3, 0.3, 0.02).dir!, PI + 0.3)).toBe(true);
    expect(near(s.update(1, -1, true, PI + 0.3, 0, 0.02).dir!, PI + 0.3 + PI / 4)).toBe(true);
  });

  it("the stick held towards the camera: steady through the camera's swing, and its lower half means on once the camera is behind", () => {
    const s = new Steer();
    let yaw = 0;
    expect(near(s.update(0, -1, true, yaw, 0, 1 / 60).dir!, PI)).toBe(true);
    for (let i = 0; i < 30; i++) { yaw += PI / 30; s.update(0, -1, true, yaw, 0, 1 / 60); }
    // the camera now looks where they walk; the thumb moves from 6 towards 4 o'clock: they turn right on the screen
    const before = s.update(0, -1, true, yaw, 0, 1 / 60).dir!;
    const after = s.update(0.7, -0.7, true, yaw, 0, 1 / 60).dir!;
    expect(angleDiff(after, before)).toBeLessThan(-0.5); // right = a smaller heading
  });

  it("nothing pressed: no direction; through a door the walk carries on the way they now face", () => {
    const s = new Steer();
    expect(s.update(0, 0, false, 0, 0, 1 / 60).dir).toBeNull();
    s.update(0, -1, false, PI, 0, 1 / 60); // indoors: walking out towards the camera
    s.carry(1.2, 1.2); // outside: facing out of the door, the camera behind
    expect(near(s.update(0, -1, false, 1.2, 0, 1 / 60).dir!, 1.2)).toBe(true);
    // and the side keys now mean the screen's sides
    expect(near(s.update(-1, -1, false, 1.2, 0, 1 / 60).dir!, 1.2 + PI / 4)).toBe(true);
  });
});

describe("Gait: the turn and the speed", () => {
  it("turns round quickly but eased, slowing first instead of sliding backwards", () => {
    const g = new Gait();
    g.sync(0, 4.4);
    let t = 0, maxTurn = 0;
    while (Math.abs(angleDiff(PI, g.facing)) > 0.02 && t < 2) {
      const before = g.facing;
      const v = g.step(1 / 60, PI, 4.4);
      maxTurn = Math.max(maxTurn, Math.abs(angleDiff(g.facing, before)) * 60);
      // the walk always goes the way they face
      expect(v.vx * Math.sin(g.facing) + v.vz * Math.cos(g.facing)).toBeGreaterThanOrEqual(0);
      t += 1 / 60;
    }
    expect(t).toBeLessThan(0.6);
    expect(maxTurn).toBeLessThanOrEqual(g.maxTurn + 1e-6);
  });

  it("starts and stops gently: up to speed in about half a second, a short glide to a stop", () => {
    const g = new Gait();
    g.sync(0, 0);
    let t = 0;
    while (g.speed < 0.9 * 4.4 && t < 2) { g.step(1 / 60, 0, 4.4); t += 1 / 60; }
    expect(t).toBeGreaterThan(0.25);
    expect(t).toBeLessThan(0.7);
    for (let i = 0; i < 60; i++) g.step(1 / 60, 0, 4.4);
    let glide = 0;
    for (let i = 0; i < 120; i++) glide += g.step(1 / 60, null, 0).vz / 60;
    expect(g.speed).toBe(0);
    expect(glide).toBeGreaterThan(0.2);
    expect(glide).toBeLessThan(0.9);
  });
});

describe("Hop: a jump that lands on what is under it", () => {
  it("can clear a top just below the apex between frames at 30 Hz and 60 Hz", () => {
    const colliders = new Colliders();
    const height = Hop.PEAK - 0.0001;
    colliders.addBox(0, 0, 1, 1).top = height;
    const ledges = Ledges.build(new THREE.Group(), colliders);
    for (const dt of [1 / 30, 1 / 60]) {
      const hop = new Hop();
      const p = { x: 0, z: 0.89 };
      hop.start();
      while (hop.air) {
        const feet = hop.clearance(dt);
        if (feet > height) p.z = 0.49;
        ledges.resolve(p, 0.38, feet, hop.air);
        hop.update(dt, ledges.support(p.x, p.z, feet, hop.air));
      }
      expect(hop.y).toBeCloseTo(height, 5);
      p.z = 1.1;
      hop.update(dt, ledges.support(p.x, p.z, hop.y, hop.air));
      expect(hop.air).toBe(true);
      expect(hop.y).toBeLessThan(height);
    }
  });

  it("goes up about a metre and lands in a little over half a second, softly, on long frames as on short ones", () => {
    const h = new Hop();
    expect(h.start()).toBe(true);
    let peak = 0, t = 0, landed = 0;
    while (h.air && t < 2) { landed = h.update(1 / 60); peak = Math.max(peak, h.y); t += 1 / 60; }
    expect(peak).toBeLessThanOrEqual(Hop.PEAK + 1e-6);
    expect(peak).toBeGreaterThan(0.97);
    expect(Hop.PEAK).toBeLessThan(1.1);
    expect(t).toBeLessThan(0.65);
    expect(landed).toBeGreaterThan(0);
    expect(h.y).toBe(0);
    expect(h.squash).toBeGreaterThan(0); // the landing's squash
    // a slow phone's frames (20 a second): as high, to a hand's width
    const slow = new Hop();
    slow.start();
    let low = 0;
    while (slow.air) { slow.update(1 / 20); low = Math.max(low, slow.y); }
    expect(low).toBeGreaterThan(Hop.PEAK - 0.05);
  });

  it("no new jump in the air or the instant it lands; land() puts them down at once", () => {
    const h = new Hop();
    h.start();
    h.update(1 / 60);
    expect(h.start()).toBe(false);
    h.land();
    expect(h.y).toBe(0);
    expect(h.air).toBe(false);
    expect(h.start()).toBe(true);
  });

  it("three presses, three steps: the jump; a flip, once round and a little higher; the high jump, a moment's gathering, then much higher, twice round", () => {
    const run = (press: (h: Hop, frame: number) => void, dt = 1 / 60) => {
      const h = new Hop();
      h.start();
      let peak = 0, turned = 0, n = 0;
      while (h.air && n < 400) { press(h, n); h.update(dt); peak = Math.max(peak, h.y); turned = Math.max(turned, h.spin); n++; }
      return { h, peak, turned, frames: n };
    };
    const g = new Hop();
    expect(g.flip()).toBe(false); // not from the ground
    // one press: the jump, as it always was, and no turning
    const plain = run(() => {});
    expect(plain.peak).toBeGreaterThan(Hop.PEAK - 0.01);
    expect(plain.peak).toBeLessThanOrEqual(Hop.PEAK + 1e-6);
    expect(plain.turned).toBe(0);
    // two: the flip. Once head over heels, a third of a metre higher than the jump, whenever on the way up it is pressed
    expect(Hop.FLIP_LIFT).toBeGreaterThan(0.25);
    expect(Hop.FLIP_LIFT).toBeLessThan(0.45);
    for (const at of [0, 1, 4, 9, 16]) {
      const f = run((h, i) => { if (i === at) expect(h.flip()).toBe(true); });
      expect(f.peak, `the flip pressed at frame ${at}`).toBeGreaterThan(Hop.PEAK + Hop.FLIP_LIFT - 0.03);
      expect(f.peak).toBeLessThanOrEqual(Hop.PEAK + Hop.FLIP_LIFT + 1e-6);
      expect(f.turned).toBeGreaterThan(Math.PI * 1.9);
      expect(f.turned).toBeLessThanOrEqual(Math.PI * 2 + 1e-6);
      expect(f.h.flipped).toBe(true);
      expect(f.h.doubled).toBe(false);
      // upright again a moment after the landing at the latest
      for (let i = 0; i < 12; i++) f.h.update(1 / 60);
      expect(f.h.spin).toBe(0);
      expect(f.h.tuck).toBe(0);
    }
    // (the flip is done before the landing when it is pressed by the top of the jump)
    expect(Hop.FLIP_ONE).toBeLessThan(0.5);
    // three: the high jump. They hang where they are for a moment (gathered up), then go up much higher, twice round
    // in all, and are upright again a moment after the top. Three quick presses go as high as three well-timed ones.
    expect(Hop.TOP).toBeGreaterThan(2.7);
    expect(Hop.TOP).toBeLessThan(3);
    expect(Hop.HIGH_LIFT).toBeGreaterThan(1.3);
    for (const [second, third] of [[0, 1], [1, 2], [2, 6], [6, 9], [12, 16], [14, 17]]) {
      let hung = 0, last = -1;
      const t = run((h, i) => {
        if (i === second) expect(h.flip()).toBe(true);
        if (i === third) { expect(h.flip()).toBe(true); expect(h.flip()).toBe(false); }
        if (i > third && h.y === last && h.doubled) hung++;
        last = h.y;
      });
      expect(t.peak, `pressed at frames ${second} and ${third}`).toBeGreaterThan(Hop.TOP - 0.08);
      expect(t.peak).toBeLessThanOrEqual(Hop.TOP + 1e-6);
      expect(hung).toBeGreaterThanOrEqual(3);
      expect(hung).toBeLessThanOrEqual(6);
      // twice round in all: the flip's turn goes on into the two
      expect(t.turned).toBeGreaterThan(Math.PI * 3.9);
      expect(t.turned).toBeLessThanOrEqual(Math.PI * 4 + 1e-6);
      expect(t.h.doubled).toBe(true);
      for (let i = 0; i < 12; i++) t.h.update(1 / 60);
      expect(t.h.spin).toBe(0);
      expect(t.h.tuck).toBe(0);
    }
    expect(Hop.FLIP_TIME).toBeLessThan(Hop.V_HIGH / Hop.G + 0.25);
    // the turning never goes backwards
    let before = 0, back = false;
    run((h, i) => { if (i === 3 || i === 12) h.flip(); if (h.spin > 0 && h.spin < before - 1e-9) back = true; before = h.spin > 0 ? h.spin : before; });
    expect(back).toBe(false);
    // pressed while falling, each adds its own from where they are: the fall stops and they go up again
    const d = new Hop();
    d.start();
    while (d.vy > -3) d.update(1 / 60);
    const low = d.y;
    expect(d.flip()).toBe(true);
    let again = 0;
    while (d.air && d.vy >= 0) { d.update(1 / 60); again = Math.max(again, d.y); }
    expect(again).toBeGreaterThan(low + Hop.FLIP_LIFT - 0.03);
    while (d.vy > -3) d.update(1 / 60);
    const lower = d.y;
    expect(d.flip()).toBe(true);
    again = 0;
    while (d.air) { d.update(1 / 60); again = Math.max(again, d.y); }
    expect(again).toBeGreaterThan(lower + Hop.HIGH_LIFT - 0.03);
    // the next jump has its own; falling off an edge counts as being in the air
    for (let i = 0; i < 12; i++) d.update(1 / 60);
    expect(d.start()).toBe(true);
    d.update(1 / 60);
    expect(d.flip()).toBe(true);
    expect(d.doubled).toBe(false);
    const f = new Hop();
    f.land(0.9);
    f.update(1 / 60, 0);
    expect(f.air).toBe(true);
    expect(f.flip()).toBe(true);
    expect(f.flip()).toBe(true);
    expect(f.flip()).toBe(false);
    // a slow phone's long frames: as high, to a hand's width (the gathering may run a frame over)
    for (const dt of [1 / 30, 1 / 20]) {
      const slow = run((h, i) => { if (i === 1 || i === 2) h.flip(); }, dt);
      expect(slow.peak, `at ${Math.round(1 / dt)} frames a second`).toBeGreaterThan(Hop.TOP - 0.25);
      expect(slow.peak).toBeLessThanOrEqual(Hop.TOP + 1e-6);
      expect(run((h, i) => { if (i === 1) h.flip(); }, dt).peak).toBeGreaterThan(Hop.PEAK + Hop.FLIP_LIFT - 0.1);
    }
  });

  it("a slope's small steps down are followed, not fallen", () => {
    const h = new Hop();
    h.land(1.5);
    let fell = false;
    for (let g = 1.5; g > 0.9; g -= 0.1) for (let i = 0; i < 3; i++) { h.update(1 / 60, g); fell ||= h.air; }
    expect(fell).toBe(false);
    for (let i = 0; i < 20; i++) h.update(1 / 60, 0.9);
    expect(h.y).toBeCloseTo(0.9, 2);
  });

  it("lands on a seat that comes under it, stands there, and falls when it walks off the edge", () => {
    const h = new Hop();
    h.start();
    let landed = 0, t = 0;
    // over the street until the feet are above the seat (0.55 m), then over the seat
    while (h.air && t < 2) { landed = h.update(1 / 60, h.y > 0.55 && h.vy < 2 ? 0.55 : 0); t += 1 / 60; }
    expect(h.y).toBeCloseTo(0.55, 5);
    expect(h.lift).toBe(0);
    expect(landed).toBeGreaterThan(0);
    expect(landed).toBeLessThan(0.8); // a shorter drop onto it: a softer landing than onto the street
    // standing on it
    for (let i = 0; i < 30; i++) h.update(1 / 60, 0.55);
    expect(h.air).toBe(false);
    // off the edge: a fall, not a snap
    h.update(1 / 60, 0);
    expect(h.air).toBe(true);
    expect(h.y).toBeGreaterThan(0.5);
    let fell = 0;
    for (let i = 0; i < 60 && h.air; i++) fell = Math.max(fell, h.update(1 / 60, 0));
    expect(h.y).toBe(0);
    expect(fell).toBeGreaterThan(0);
  });

  it("follows the sand down into the shallows without falling, and a jump from there comes back to it", () => {
    const h = new Hop();
    for (let i = 0; i <= 40; i++) { h.update(1 / 60, -i * 0.01); expect(h.air).toBe(false); }
    expect(h.y).toBeCloseTo(-0.4, 5);
    h.start();
    let top = -1;
    for (let i = 0; i < 80 && h.air; i++) { h.update(1 / 60, -0.4); top = Math.max(top, h.y); }
    expect(top).toBeGreaterThan(0.2);
    expect(h.y).toBeCloseTo(-0.4, 5);
  });

  it("the walls and fences are on the ground plan: a jump changes nothing about where one can go", () => {
    // a fence 1 m high and 0.2 m thick between x 0.9 and 1.1; walking (or jumping) at it stops at it
    const c = new Colliders();
    c.addBox(1, 0, 0.2, 10);
    const p = new THREE.Vector3(0, 0, 0);
    for (let i = 0; i < 60; i++) { p.x += 0.1; c.resolve(p, 0.38, true); }
    expect(p.x).toBeLessThanOrEqual(0.9 - 0.38 + 1e-6);
  });
});

/** A street corner as the town builds one: a bench (a seat 0.55 m up, its back to 1.05 m, a collider thinner than the
 *  seat), a planter 0.5 m high, a fence 1 m high, a counter, a car, a café table with its chair, a pier's deck under its
 *  invisible edge, and someone standing (a collider with nothing built in it). */
function corner() {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry) => g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial()));
  const col = new Colliders();
  // the bench at (0, 0): seat z -0.25…0.25, back at z -0.22
  add(new THREE.BoxGeometry(1.8, 0.1, 0.5).translate(0, 0.5, 0));
  add(new THREE.BoxGeometry(1.8, 0.5, 0.08).translate(0, 0.8, -0.22));
  for (const s of [-0.75, 0.75]) add(new THREE.BoxGeometry(0.08, 0.5, 0.4).translate(s, 0.25, 0));
  col.addBox(0, 0, 2.2, 0.3);
  // the planter at (6, 0), 1.6 × 0.6, 0.5 m high
  add(new THREE.BoxGeometry(1.6, 0.5, 0.6).translate(6, 0.25, 0));
  col.addBox(6, 0, 1.7, 0.7);
  // the fence at (12, 0), 1 m high
  add(new THREE.BoxGeometry(0.2, 1, 6).translate(12, 0.5, 0));
  col.addBox(12, 0, 0.2, 6);
  // the counter at (18, 0), 1 m high and 0.7 m deep
  add(new THREE.BoxGeometry(3, 1, 0.7).translate(18, 0.5, 0));
  col.addBox(18, 0, 3, 0.7);
  // the car at (24, 0): a body from 0.3 to 1 m, bumpers 0.42 m up at its ends
  add(new THREE.BoxGeometry(1.9, 0.7, 4.2).translate(24, 0.65, 0));
  for (const s of [-2.17, 2.17]) add(new THREE.BoxGeometry(1.96, 0.16, 0.12).translate(24, 0.42, s));
  col.addBox(24, 0, 2, 4.4);
  // the café table at (30, 0) with a chair 0.5 m high beside it
  add(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 12).translate(30, 0.75, 0));
  add(new THREE.BoxGeometry(0.45, 0.5, 0.45).translate(30.8, 0.25, 0));
  col.addCircle(30, 0, 0.9);
  // the pier's deck (0.3 m thick, 10 m wide) and its edge at x 41: an invisible wall
  add(new THREE.BoxGeometry(10, 0.3, 8).translate(40, 0.15, 0));
  col.addBox(44.9, 0, 0.3, 8);
  // someone standing at (50, 0)
  col.addCircle(50, 0, 0.45);
  const led = Ledges.build(g, col);
  return { led, col };
}

describe("Ledges: what can be jumped onto, from the place's own geometry", () => {
  const { led, col } = corner();
  /** Walks from (x, z0) along +z or -z at ground level, jumping when asked; returns where they end up. */
  const walk = (x: number, z0: number, dz: number, jumpAt: number | null, steps = 140) => {
    const p = new THREE.Vector3(x, 0, z0), hop = new Hop();
    let on = 0;
    for (let i = 0; i < steps; i++) {
      if (jumpAt !== null && i === jumpAt) hop.start();
      p.z += dz * 4.4 / 60;
      col.resolve(p, 0.38, true);
      led.resolve(p, 0.38, hop.y, hop.air);
      const under = led.support(p.x, p.z, hop.y, hop.air);
      on = Math.max(on, under);
      hop.update(1 / 60, under);
    }
    return { z: p.z, y: hop.y, on };
  };

  it("low props get a height; narrow barriers offer clearance only", () => {
    expect(led.ready).toBe(true);
    // (the fence, the counter and the car have a height too now: more than a jump from a standstill reaches)
    const split = col.boxes.filter((b) => b.split).map((b) => Math.round((b.minX + b.maxX) / 2));
    expect(split).toEqual([0, 6, 12, 18, 24]);
    expect(col.circles[0].split).toBe(true);
    expect(col.circles[1].split).toBeFalsy();
    expect(led.support(12, 0, 1.1, true)).toBe(0);
    expect(led.things.find((t) => t.x === 12)?.vault).toBeCloseTo(1, 2);
    expect(led.support(24, 0, 1.1, true)).toBeCloseTo(1, 2);
    // the seat is the whole seat, wider than its collider; the back stays a wall
    expect(led.support(0, 0.1, 0.6, true)).toBeCloseTo(0.55, 2);
    expect(led.pieces.some((q) => q.wall && q.top > 0.9 && q.minZ < -0.2 && q.maxX > 0.5 && q.minX < -0.5 && q.maxX < 2)).toBe(true);
  });

  it("walking at a bench stops at it; a jump lands on its seat; its back still stops them", () => {
    const stopped = walk(0, 2, -1, null);
    expect(stopped.y).toBe(0);
    expect(stopped.z).toBeGreaterThan(0.25 + 0.38 - 0.13);
    for (const j of [8, 14, 20]) {
      const on = walk(0, 2, -1, j);
      expect(on.y, `jump at ${j}`).toBeCloseTo(0.55, 2);
      expect(on.z).toBeGreaterThan(-0.3 + 0.38 - 0.13); // held by the back, standing on the seat
      expect(on.z).toBeLessThan(0.3);
    }
  });

  it("a jump clears a planter; without one it is in the way", () => {
    expect(walk(6, 2, -1, null).z).toBeGreaterThan(0.3);
    const over = walk(6, 2, -1, 12, 200);
    expect(over.z).toBeLessThan(-1);
    expect(over.y).toBe(0);
  });

  it("a jump gets onto a counter and a car's body a metre high; walking doesn't", () => {
    for (const [x, edge] of [[18, 0.35], [24, 2.2]] as const) {
      const z0 = edge + 2.6;
      const stopped = walk(x, z0, -1, null);
      expect(stopped.on).toBe(0);
      expect(stopped.z, `x ${x}`).toBeGreaterThan(edge);
      // (taken so that the top of the jump is at the edge)
      const best = Math.max(...[14, 18, 22, 26].map((j) => walk(x, z0, -1, j, 60).on));
      expect(best, `x ${x}`).toBeCloseTo(1, 1);
    }
  });

  it("lands on café furniture while the pier boundary and people still block movement", () => {
    expect(led.support(30, 0, Hop.PEAK, true)).toBeCloseTo(0.78, 2);
    expect(led.support(30.8, 0, Hop.PEAK, true)).toBeCloseTo(0.5, 2);
    for (const [x, edge] of [[44.9, 4], [50, 0.45]] as const) {
      for (const jumpAt of [null, 4, 10, 16, 22, 28]) {
        const z0 = edge + 2.6;
        const r = walk(x, z0, -1, jumpAt);
        // never on it or over it (a round thing met off its middle is walked round, on the ground)
        expect(r.on, `x ${x}, jump at ${jumpAt}`).toBe(0);
        expect(r.y).toBe(0);
        if (x === 44.9) expect(r.z, `x ${x}, jump at ${jumpAt}`).toBeGreaterThan(Math.min(edge, 0.3));
      }
    }
  });
});

describe("Ledges: climbing higher, a step at a time", () => {
  /** A real car (car.ts), facing +z, at (0, 0); a thing 3.2 m high beside its roof; a table under a canopy; a
   *  column with a sloping foot in a basin; a counter with its clerk behind it; a van-high box; and a bus shelter (a
   *  bench, a back wall, a roof the town lists as one to stand on). */
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry) => g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial()));
  const col = new Colliders();
  add(carGeometry("#e45b4f"));
  col.addBox(0, 0, 2, 4.3, "car");
  add(new THREE.BoxGeometry(1, 3.2, 1).translate(1.7, 1.6, -0.2));
  col.addBox(1.7, -0.2, 1, 1);
  add(new THREE.BoxGeometry(2, 0.9, 1).translate(10, 0.45, 0));
  add(new THREE.BoxGeometry(3, 0.1, 2).translate(10, 2.75, 0));
  col.addBox(10, 0, 2, 1);
  add(new THREE.CylinderGeometry(2, 2, 0.8, 24).translate(20, 0.4, 0));
  add(new THREE.CylinderGeometry(0.4, 0.6, 2.2, 12).translate(20, 1.5, 0));
  col.addCircle(20, 0, 2.1);
  add(new THREE.BoxGeometry(3, 1, 0.7).translate(30, 0.5, 0));
  col.addBox(30, 0, 3, 0.7);
  // a deck 0.3 m thick with a post at its edge: an edge the town calls a ledge
  add(new THREE.BoxGeometry(10, 0.3, 8).translate(45, 0.15, 0));
  add(new THREE.CylinderGeometry(0.22, 0.22, 0.85, 8).translate(40.1, 0.425, 0));
  col.addBox(40.15, 0, 0.3, 8, "ledge");
  // a box as high as a van (2.2 m), 2 × 4 m
  add(new THREE.BoxGeometry(2, 2.2, 4).translate(60, 1.1, 0));
  col.addBox(60, 0, 2, 4);
  // the shelter at (70, 0): a bench 0.55 m up, a back wall 2.3 m high behind it, a roof slab from 2.54 to 2.66 m
  add(new THREE.BoxGeometry(2.4, 0.1, 0.45).translate(70, 0.5, 0.4));
  add(new THREE.BoxGeometry(3.6, 2.3, 0.1).translate(70, 1.15, 0.75));
  add(new THREE.BoxGeometry(3.6, 0.12, 1.6).translate(70, 2.6, 0));
  col.addBox(70, 0.55, 2.4, 0.18);
  col.addBox(70, 0.75, 3.6, 0.2);
  col.addRoof(70, 0, 3.6, 1.6);
  const led = Ledges.build(g, col);
  /** Runs or walks from (x, z0) along z, jumping (and flipping) when asked; where they end up and how high. */
  const go = (x: number, z0: number, dz: number, speed: number, jumps: number[], flips: number[] = [], steps = 160, y0 = 0) => {
    const p = new THREE.Vector3(x, y0, z0), hop = new Hop();
    hop.land(y0);
    /** The highest they stood (not what they passed over in the air). */
    let top = 0;
    for (let i = 0; i < steps; i++) {
      if (jumps.includes(i)) hop.start();
      if (flips.includes(i)) hop.flip();
      p.z += dz * speed / 60;
      col.resolve(p, 0.38, true);
      led.resolve(p, 0.38, hop.y, hop.air);
      hop.update(1 / 60, led.support(p.x, p.z, hop.y, hop.air));
      if (!hop.air) top = Math.max(top, hop.y);
    }
    return { z: p.z, y: hop.y, top };
  };

  it("a car is read as it is built: bumpers, a sloping hood, the windshield, the roof, the trunk", () => {
    expect(col.boxes[0].split).toBe(true);
    expect(led.support(0, 1.6, 2, true)).toBeGreaterThan(0.84);   // the hood
    expect(led.support(0, 1.6, 2, true)).toBeLessThan(0.95);
    expect(led.support(0, -0.2, 2, true)).toBeCloseTo(1.56, 1);    // the roof
    expect(led.support(0, -1.7, 2, true)).toBeGreaterThan(0.88);  // the trunk
    expect(led.support(0, -1.7, 2, true)).toBeLessThan(0.98);
    // the windshield slopes between them, each cell its own height
    const mid = led.support(0, 0.75, 2, true);
    expect(mid).toBeGreaterThan(1.05);
    expect(mid).toBeLessThan(1.4);
  });

  it("a plain jump gets onto the hood or the trunk; the roof is reached from there, or straight from the street with the three presses", () => {
    // walking at the car stops at it
    expect(go(0, 5, -1, 4.4, []).top).toBe(0);
    // from the front, whenever the jump is taken within a stride of the bumper
    const hood = go(0, 5, -1, 4.4, [24], [], 70);
    expect(hood.y).toBeGreaterThan(0.84);
    expect(hood.y).toBeLessThan(0.98);
    for (const j of [20, 23, 26, 29]) expect(go(0, 5, -1, 4.4, [j], [], 70).top, `jump at ${j}`).toBeGreaterThan(0.8);
    // from the side
    const p = new THREE.Vector3(3, 0, 1.6), hop = new Hop();
    let stood = 0;
    for (let i = 0; i < 50; i++) {
      if (i === 14) hop.start();
      p.x -= 4.4 / 60;
      led.resolve(p, 0.38, hop.y, hop.air);
      hop.update(1 / 60, led.support(p.x, p.z, hop.y, hop.air));
      if (!hop.air) stood = Math.max(stood, hop.y);
    }
    expect(stood).toBeGreaterThan(0.84);
    expect(stood).toBeLessThan(1);
    // and onto the trunk from behind
    const trunk = go(0, -5, 1, 4.4, [24], [], 70);
    expect(trunk.y).toBeGreaterThan(0.88);
    expect(trunk.y).toBeLessThan(1);
    // standing on the hood: walking at the windshield goes nowhere (no walking up it), a jump lands on it or the roof,
    // and one more is the roof
    expect(go(0, 1.7, -1, 4.4, [], [], 60, hood.y).top).toBeLessThan(1);
    expect(go(0, 1.7, -1, 4.4, [2, 34], [], 70, hood.y).top).toBeCloseTo(1.56, 1);
    expect(go(0, -1.7, 1, 4.4, [2, 34], [], 70, trunk.y).top).toBeCloseTo(1.56, 1);
    // straight from the street a plain jump never reaches the roof, at a walk or at a run
    for (const speed of [4.4, 7.4]) for (const dir of [1, -1]) for (let j = 6; j < 44; j += 2) expect(go(0, -7 * dir, dir, speed, [j]).top).toBeLessThan(1.3);
    // nor does the jump with the flip (it may come down on the windshield, never on the roof)
    for (const speed of [4.4, 7.4]) for (const dir of [1, -1]) for (let j = 6; j < 44; j += 2) for (const after of [1, 6, 14]) expect(go(0, -7 * dir, dir, speed, [j], [j + after]).top, `${speed} m/s, jump at ${j}, flip ${after} later`).toBeLessThan(1.5);
    // the three presses do: straight onto the roof, the very top, from the ground beside the car: timed (the flip
    // near the top of the jump, the high jump after it) or all three at once, a stride before the car
    for (const [second, third] of [[22, 25], [9, 10], [10, 14]]) {
      const q = new THREE.Vector3(0, 0, 4.2), up = new Hop();
      for (let i = 0; i < 140; i++) {
        if (i === 8) up.start();
        if (i === second || i === third) up.flip();
        if (q.z > -0.2) q.z -= 4.4 / 60;
        led.resolve(q, 0.38, up.y, up.air);
        up.update(1 / 60, led.support(q.x, q.z, up.y, up.air));
      }
      expect(up.air).toBe(false);
      expect(up.y, `pressed at ${second} and ${third}`).toBeCloseTo(1.56, 1);
    }
    // and from its side, standing still beside it and stepping in at the top
    const side = new THREE.Vector3(-1.5, 0, 0), sh = new Hop();
    for (let i = 0; i < 140; i++) {
      if (i === 2) sh.start();
      if (i === 3 || i === 4) sh.flip();
      if (sh.y > 1.7 && side.x < -0.1) side.x += 4.4 / 60;
      led.resolve(side, 0.38, sh.y, sh.air);
      sh.update(1 / 60, led.support(side.x, side.z, sh.y, sh.air));
    }
    expect(sh.air).toBe(false);
    expect(sh.y).toBeCloseTo(1.56, 1);
  });

  it("what is as high as a van takes the three presses; a plain jump or a flip stops at it", () => {
    expect(col.boxes[5].split).toBe(true);
    expect(led.support(60, 0, 2.3, true)).toBeCloseTo(2.2, 2);
    for (const j of [10, 16, 22, 28]) { expect(go(60, 5, -1, 4.4, [j], [], 80).top).toBe(0); expect(go(60, 5, -1, 4.4, [j], [j + 4], 80).top).toBe(0); }
    const q = new THREE.Vector3(60, 0, 4.4), up = new Hop();
    for (let i = 0; i < 120; i++) {
      if (i === 8) up.start();
      if (i === 22 || i === 25) up.flip();
      if (q.z > 0.5) q.z -= 4.4 / 60;
      led.resolve(q, 0.38, up.y, up.air);
      up.update(1 / 60, led.support(q.x, q.z, up.y, up.air));
    }
    expect(up.air).toBe(false);
    expect(up.y).toBeCloseTo(2.2, 2);
  });

  it("a roof the town lists is stood on: walked under, jumped up through, landed on from above; the wall under it is no wall up there", () => {
    const roofTop = 2.66;
    expect(led.pieces.some((q) => q.deck && Math.abs(q.top - roofTop) < 0.01)).toBe(true);
    // on the ground under it nothing is in the way and nothing is underfoot; the bench is as it was (its talker beside it or not)
    const under = { x: 70, z: -0.4 };
    led.resolve(under, 0.38, 0, false);
    expect(under).toEqual({ x: 70, z: -0.4 });
    expect(led.support(70, -0.4, 0, false)).toBe(0);
    expect(led.support(70, 0.4, 0.6, true)).toBeCloseTo(0.55, 2);
    // from above it is a floor, all over the roof, and the back wall under it (2.3 m) no longer pushes
    for (const [x, z] of [[70, 0], [68.4, -0.7], [71.7, 0.7], [70, 0.75]]) expect(led.support(x, z, roofTop + 0.3, true), `${x}, ${z}`).toBeCloseTo(roofTop, 2);
    const onRoof = { x: 70, z: 0.7 };
    led.resolve(onRoof, 0.38, roofTop, false);
    expect(onRoof).toEqual({ x: 70, z: 0.7 });
    // down on the ground that wall still stops them
    const p = new THREE.Vector3(70, 0, 0.2);
    for (let i = 0; i < 30; i++) { p.z += 0.05; col.resolve(p, 0.38, true); led.resolve(p, 0.38, 0, false); }
    expect(p.z).toBeLessThan(0.65 - 0.38 + 0.13);
    // from the street: walk up, jump, the flip, the high jump at the top: up through the roof's edge and down onto it
    const q = new THREE.Vector3(70, 0, -3.6), up = new Hop();
    for (let i = 0; i < 120; i++) {
      if (i === 8) up.start();
      if (i === 22 || i === 25) up.flip();
      if (q.z < -0.1) q.z += 4.4 / 60;
      col.resolve(q, 0.38, true);
      led.resolve(q, 0.38, up.y, up.air);
      up.update(1 / 60, led.support(q.x, q.z, up.y, up.air));
    }
    expect(up.air).toBe(false);
    expect(up.y).toBeCloseTo(roofTop, 2);
    // and from the bench, straight up through the roof
    const h = new Hop();
    h.land(0.55);
    h.start();
    let stood = 0;
    for (let i = 0; i < 120; i++) {
      if (i === 14 || i === 17) h.flip();
      h.update(1 / 60, led.support(70, 0.4, h.y, h.air));
      if (!h.air) stood = Math.max(stood, h.y);
    }
    expect(stood).toBeCloseTo(roofTop, 2);
    // a roof the town does not list (the canopy over the table) is no floor
    expect(led.support(10, 0, 3.2, true)).toBe(0);
    expect(led.pieces.some((q) => q.deck && q.minX < 12 && q.maxX > 8)).toBe(false);
  });

  it("walking off the roof down the windshield is a walk down, and off the hood a fall", () => {
    const p = new THREE.Vector3(0, 1.56, -0.2), hop = new Hop();
    hop.land(1.56);
    let fellOnGlass = false, fell = false;
    for (let i = 0; i < 80; i++) {
      p.z += 4.4 / 60;
      led.resolve(p, 0.38, hop.y, hop.air);
      hop.update(1 / 60, led.support(p.x, p.z, hop.y, hop.air));
      if (hop.air && p.z < 1.1) fellOnGlass = true;
      if (hop.air) fell = true;
    }
    expect(fellOnGlass).toBe(false);
    expect(fell).toBe(true);
    expect(hop.y).toBe(0);
  });

  it("uses the height of this jump, including when it starts on a higher surface", () => {
    expect(led.support(1.7, -0.2, Hop.TOP, true)).toBe(0);
    expect(led.support(1.7, -0.2, Hop.TOP + 1.56, true)).toBeCloseTo(3.2, 2);
  });

  it("no standing where there is no room overhead, nor on the flank of a column; the basin round it can be stood in", () => {
    expect(col.boxes[2].split).toBeFalsy(); // the table under the canopy
    expect(col.circles[0].split).toBe(true);
    expect(led.support(21.3, 0, 1, true)).toBeCloseTo(0.8, 2);
    for (const x of [20, 20.2, 20.35]) expect(led.support(x, 0, 1.7, true)).toBe(0);
    const p = { x: 20.2, z: 0 };
    led.resolve(p, 0.38, 1.7, true);
    expect(Math.hypot(p.x - 20, p.z)).toBeGreaterThan(0.6);
    // (the column's own top, 2.6 m, is a top; its sloping flank never is, from however high)
    expect(led.support(20, 0, 2.7, true)).toBeCloseTo(2.6, 2);
    for (const y of [1.2, 2, 2.5]) expect(led.support(20.75, 0, y, true)).toBeLessThanOrEqual(0.81);
  });

  it("an uncovered counter supports a jump beside an NPC", () => {
    expect(col.boxes[3].split).toBe(true);
    expect(led.support(30, 0, Hop.PEAK, true)).toBeCloseTo(1, 2);
  });

  it("a deck's edge the town calls a ledge: a wall to a walker, jumped onto, its post a step more", () => {
    const edge = col.boxes[4];
    expect(edge.split).toBe(true);
    expect(led.support(40.5, 2, 0.4, true)).toBeCloseTo(0.3, 2);
    expect(led.support(40.1, 0, 1, true)).toBeCloseTo(0.85, 2);
    const p = { x: 39.7, z: 2 };
    for (let i = 0; i < 30; i++) { p.x += 0.07; led.resolve(p, 0.38, 0, false); }
    expect(p.x).toBeLessThan(40 - 0.38 + 0.13);
  });

  it("a low wall with a boardwalk starting beside its end is still a wall to jump onto (the boards pass under nothing)", () => {
    const g2 = new THREE.Group(), c2 = new Colliders();
    const put = (geo: THREE.BufferGeometry) => g2.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial()));
    // the wall: 14 m long, 0.5 m thick, 0.78 m high, from x 0 to 14; the boards (0.3 m thick) from x 14.3 on, wide
    put(new THREE.BoxGeometry(14, 0.78, 0.5).translate(7, 0.39, 0));
    c2.addBox(7, 0, 14, 0.5);
    put(new THREE.BoxGeometry(5, 0.3, 14).translate(16.8, 0.15, 0));
    // and a deck's plain edge beside it: the boards under an invisible wall, as before
    c2.addBox(19.2, 0, 0.3, 14);
    const l2 = Ledges.build(g2, c2);
    expect(c2.boxes[0].split).toBe(true);
    expect(l2.support(7, 0, 1, true)).toBeCloseTo(0.78, 2);
    expect(l2.support(13.5, 0, 1, true)).toBeCloseTo(0.78, 2);
    expect(c2.boxes[1].split).toBeFalsy();
  });

  it("pieces that come and go (a car that has stopped) count like the others", () => {
    const l = new Ledges();
    const hood = { minX: -1, maxX: 1, minZ: 1, maxZ: 2, top: 0.9 };
    let there = false;
    l.dynamic = () => (there ? [hood] : []);
    expect(l.support(0, 1.5, 1, true)).toBe(0);
    there = true;
    expect(l.support(0, 1.5, 1, true)).toBe(0.9);
    const p = { x: 0, z: 2.2 };
    l.resolve(p, 0.38, 0, false);
    expect(p.z).toBeCloseTo(2.38, 5);
  });
});

describe("the shore: the sand under the sea, and wading", () => {
  it("the sand is flat up the beach, slopes under the water without a step, and is knee to waist deep at the limit", () => {
    expect(sandY(0, SHORE.top + 2)).toBe(0);
    let last = 0;
    for (let z = SHORE.top + 1; z > SHORE.limit; z -= 0.05) {
      const y = sandY(10, z);
      expect(y).toBeLessThanOrEqual(last + 1e-9);
      expect(last - y).toBeLessThan(0.03);
      last = y;
    }
    // the ground's edge is always under the water, whatever the swell
    for (let x = -100; x < 180; x += 7) expect(sandY(x, SHORE.edge)).toBeLessThan(SEA_LEVEL - 0.27);
    const deep = SEA_LEVEL - sandY(10, SHORE.limit);
    expect(deep).toBeGreaterThan(0.3);
    expect(deep).toBeLessThan(0.6);
  });

  it("a pier's boards hold one up over the sand that slopes away under them, and the step up onto them takes a moment", () => {
    DECKS.length = 0;
    expect(floorY(-30, SHORE.edge)).toBeLessThan(-0.4);
    DECKS.push({ x0: -32, x1: -28, z0: -76, z1: -62 });
    expect(floorY(-30, SHORE.edge)).toBe(0);
    expect(floorY(-30, -70)).toBe(0);
    expect(floorY(-20, SHORE.edge)).toBeLessThan(-0.4);
    DECKS.length = 0;
    // from the sand 15 cm under a terrace's boards onto them: up in a few frames, never a fall
    const h = new Hop();
    h.land(-0.15);
    h.update(1 / 60, 0);
    expect(h.y).toBeGreaterThan(-0.15);
    expect(h.y).toBeLessThan(0);
    for (let i = 0; i < 20; i++) { h.update(1 / 60, 0); expect(h.air).toBe(false); }
    expect(h.y).toBe(0);
  });

  it("the water slows a wader, and the seaward part of a step fades to nothing at the limit", () => {
    expect(Wading.pace(0)).toBe(1);
    expect(Wading.pace(0.4)).toBeLessThan(0.8);
    expect(Wading.pace(0.4)).toBeGreaterThan(0.45);
    expect(Wading.hold(-60, -0.1)).toBe(-0.1);
    expect(Wading.hold(SHORE.limit + 0.3, -0.1)).toBeGreaterThan(-0.05);
    expect(Wading.hold(SHORE.limit, -0.1)).toBeCloseTo(0, 9);
    expect(Wading.hold(SHORE.limit, 0.1)).toBe(0.1); // back towards the beach: free
    let z = SHORE.limit + 2;
    for (let i = 0; i < 600; i++) z += Wading.hold(z, -4.4 / 60);
    expect(z).toBeGreaterThanOrEqual(SHORE.limit);
    expect(z).toBeLessThan(SHORE.limit + 0.2);
  });

  it("the sea is closed to the passers-by and open to the player as far as the limit", () => {
    const c = new Colliders();
    c.addBox(0, -100, 200, 56, "sea"); // z -128…-72
    const walker = new THREE.Vector3(0, 0, -73), player = new THREE.Vector3(0, 0, -73);
    c.resolve(walker, 0.38);
    c.resolve(player, 0.38, true);
    expect(walker.z).toBeGreaterThan(-72);
    expect(player.z).toBe(-73);
  });
});

/** A small place: a 10 m × 10 m building 7 m high east of the origin (x 2…12), with a roof over its walls, a thin post,
 *  and an awning (no posts, 2.8 m up) along its west face, as a town's meshes and colliders give them. */
function place() {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry) => g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial()));
  add(new THREE.BoxGeometry(10, 7, 10).translate(7, 3.5, 0));
  add(new THREE.CylinderGeometry(0.08, 0.08, 4).translate(-6, 2, 0)); // a lamp post
  add(new THREE.BoxGeometry(1.6, 0.14, 6).translate(1.2, 2.85, 0)); // the awning, sticking out 1.6 m (x 0.4…2)
  const field = OcclusionField.fromObject(g, { minX: -20, maxX: 20, minZ: -20, maxZ: 20 });
  const col = new Colliders();
  col.addBox(7, 0, 10, 10);
  col.addCircle(-6, 0, 0.18);
  field.fillFootprints(col.boxes, col.circles);
  return field;
}

describe("OcclusionField: what blocks the camera's line, from the place's geometry", () => {
  const f = place();
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  it("rejects non-finite and runaway camera segments before sampling the field", () => {
    const field = new OcclusionField({ minX: -2, maxX: 2, minZ: -2, maxZ: 2 });
    const under = vi.spyOn(field, "under").mockImplementation(() => { throw new Error("Invalid segment reached the field"); });
    for (const x of [NaN, Infinity, 1.6e16]) {
      expect(field.free(V(0, 1.35, 0), V(x, 1.35, 0))).toBe(0);
    }
    expect(under).not.toHaveBeenCalled();
  });

  it("a building between the player and the camera blocks the line where it starts, a lamp post doesn't", () => {
    const t = f.free(V(0, 1.35, 4), V(14, 6, 4)); // east, through the building
    expect(t).toBeGreaterThan(0);
    expect(t).toBeLessThan(0.2);
    expect(f.free(V(0, 1.35, 3.5), V(-12, 6, 3.5))).toBe(1); // west, past nothing
    expect(f.free(V(-3, 1.6, 0), V(-9, 1.6, 0))).toBe(1); // through the post: a post is no wall
  });

  it("the building is solid inside, and the camera keeps off its top", () => {
    expect(f.solidAt(7, 3, 0)).toBe(true);
    expect(f.overSolid(7, 0)).toBe(true);
    expect(f.overSolid(-3, 0)).toBe(false);
  });

  it("a wall on the line between two cells belongs to the building, not to the pavement in front of it", () => {
    // the west wall stands at x 2: half a metre in front of it nothing is solid at head height
    expect(f.solidAt(1.75, 1.6, 4)).toBe(false);
    expect(f.solidAt(2.25, 1.6, 4)).toBe(true);
  });

  it("under an awning: the line goes on under it from a player under it, but not in under it from one outside", () => {
    expect(f.under(V(1.2, 1.35, 0))).toBe(true);
    expect(f.free(V(1.2, 1.35, 0), V(1.2, 1.9, -8))).toBe(1); // along the shopfront, under the awning
    expect(f.free(V(-3, 1.35, 0), V(1.5, 2.2, 0))).toBeLessThan(1); // from the street in under it
  });
});

describe("the follow camera", () => {
  const f = place();
  const space = { free: (a: THREE.Vector3, b: THREE.Vector3) => f.free(a, b), inside: (p: THREE.Vector3) => f.solidAt(p.x, p.y, p.z, 0.15), overSolid: (x: number, z: number) => f.overSolid(x, z) };

  it("with a wall right behind the player it stays clear of it (in front of it, up over their head)", () => {
    const rig = new CameraRig(1.6);
    rig.space = space;
    rig.target.set(-1, 0, 4); // a metre from the building's west wall, facing west, the camera to the east
    rig.yaw = -PI / 2;
    rig.snap();
    rig.update(1 / 60, 0, false, true, true);
    const p = rig.cam.position.clone();
    rig.update(1 / 60, 0, false, true, true);
    const q = rig.cam.position;
    expect(q.x).toBeLessThan(2); // not inside the building
    expect(f.solidAt(q.x, q.y, q.z)).toBe(false);
    expect(f.free(new THREE.Vector3(-1, 1.35, 4), q)).toBeGreaterThan(0.95); // the player in sight
    expect(q.distanceTo(p)).toBeLessThan(0.05); // settled where snap() put it
  });

  it("walking back towards it, after a moment it swings in behind them, the way they turned", () => {
    const rig = new CameraRig(1.6);
    rig.space = space;
    rig.target.set(-10, 0, -10);
    rig.yaw = 0;
    rig.snap();
    rig.motion.dir = PI - 0.3; // towards the camera, a little to one side
    rig.motion.speed = 4.4;
    rig.motion.next.set(-10, 0, -11);
    const yaws: number[] = [];
    for (let i = 0; i < 150; i++) { rig.update(1 / 60, 0, true, true, true); yaws.push(rig.yaw); }
    expect(Math.abs(angleDiff(yaws[5], 0))).toBeLessThan(0.05); // not at once
    expect(Math.abs(angleDiff(rig.yaw, PI - 0.3))).toBeLessThan(0.25); // behind them after 2.5 s
    // one way round, smoothly: never a jump of more than 3° a frame
    for (let i = 1; i < yaws.length; i++) expect(Math.abs(angleDiff(yaws[i], yaws[i - 1]))).toBeLessThan(0.05);
  });

  it("boxed in by a wall right behind them, it slides round to where there is room", () => {
    // a block 6 m high just behind her (she stands half a metre from its west face, facing west): nothing behind is
    // clear, nor above her
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(4, 6, 4).translate(4, 3, 0), new THREE.MeshBasicMaterial()));
    const f2 = OcclusionField.fromObject(g, { minX: -20, maxX: 20, minZ: -20, maxZ: 20 });
    const c2 = new Colliders();
    c2.addBox(4, 0, 4, 4);
    f2.fillFootprints(c2.boxes, c2.circles);
    const rig = new CameraRig(1.6);
    rig.space = { free: (a, b) => f2.free(a, b), inside: (p) => f2.solidAt(p.x, p.y, p.z, 0.15), overSolid: (x, z) => f2.overSolid(x, z) };
    rig.target.set(1.5, 0, 0);
    rig.yaw = -PI / 2;
    rig.snap();
    for (let i = 0; i < 180; i++) rig.update(1 / 60, 0, false, true, true);
    expect(Math.abs(angleDiff(rig.yaw, -PI / 2))).toBeGreaterThan(0.4);
    expect(rig.cam.position.distanceTo(new THREE.Vector3(1.5, 1.35, 0))).toBeGreaterThan(3);
    expect(f2.solidAt(rig.cam.position.x, rig.cam.position.y, rig.cam.position.z)).toBe(false);
  });

  it("the conversation's lens and near plane are as they were (50°, 0.1 m)", () => {
    const rig = new CameraRig(1.6);
    rig.mode = "talk";
    rig.talk = { pos: new THREE.Vector3(0, 3, 6), look: new THREE.Vector3(0, 1.3, 0) };
    expect(rig.fovFor(1280, 800, false)).toBe(50);
    expect(rig.fovFor(375, 812, true)).toBe(50);
    rig.snap();
    rig.update(0, 0, false, false, false);
    expect(rig.cam.near).toBe(0.1);
    expect(rig.cam.position.toArray()).toEqual([0, 3, 6]);
  });
});

describe("the trees fade out of the camera's way", () => {
  const sp = new Float32Array([5, 3, 0, 1.5]); // a crown 1.5 m round at (5, 3, 0)
  it("a crown on the line from the camera to the player, or right at the camera, fades; one beside it doesn't", () => {
    expect(wantFade(sp, 0, new THREE.Vector3(10, 4, 0), new THREE.Vector3(0, 1.35, 0))).toBe(1);
    expect(wantFade(sp, 0, new THREE.Vector3(5.5, 3.5, 0.5), new THREE.Vector3(-5, 1.35, 0))).toBe(1);
    expect(wantFade(sp, 0, new THREE.Vector3(10, 4, 6), new THREE.Vector3(0, 1.35, 6))).toBe(0);
    // behind the player's back (the line ends at their chest)
    expect(wantFade(sp, 0, new THREE.Vector3(-10, 4, 0), new THREE.Vector3(0, 1.35, 0))).toBe(0);
  });
});

describe("walking past someone standing in the way", () => {
  it("sidesteps around a person on the path and chooses the open side next to a wall", () => {
    const person = { x: 0.05, z: 1.0, r: 0.32 };
    const clear = avoidPeopleInWay(0, 0, 0, 1, [person]);
    expect(clear.blocked).toBe(true);
    expect(clear.x).toBeLessThan(-0.3);

    // A wall on the left (-x) makes the walk pass on the right (+x) instead.
    const walled = avoidPeopleInWay(0, 0, 0, 1, [person], (nx) => nx >= -0.15);
    expect(walled.blocked).toBe(true);
    expect(walled.x).toBeGreaterThan(0.3);

    // Simulate walking to (0, 4) with a person standing dead-center at (0, 2): reaches the goal instead of stalling.
    let px = 0, pz = 0;
    const stander = { x: 0, z: 2, r: 0.32 };
    for (let i = 0; i < 120 && Math.hypot(0 - px, 4 - pz) >= 0.35; i++) {
      const len = Math.hypot(0 - px, 4 - pz);
      const step = avoidPeopleInWay(px, pz, (0 - px) / len, (4 - pz) / len, [stander]);
      px += step.x * 3.2 * (1 / 30);
      pz += step.z * 3.2 * (1 / 30);
      const dx = px - stander.x, dz = pz - stander.z, d = Math.hypot(dx, dz);
      if (d < 0.7 && d > 1e-4) { px = stander.x + (dx / d) * 0.7; pz = stander.z + (dz / d) * 0.7; }
    }
    expect(Math.hypot(0 - px, 4 - pz)).toBeLessThan(0.35);
  });
});
