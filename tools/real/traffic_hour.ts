// Follow the game's drivers for an hour. Use their painted dimensions and the actual bends, then stand in their way.
// VITE_EDITION=es node tools/real/wheels_check.mjs traffic_hour (also en)
import { bendGap, streetPose } from "../../src/game/real/drive/traffic";
import { Vector3 } from "three";
import { Ambient } from "../../src/game/ambient";
import type { NavGrid } from "../../src/game/nav";
import { EDITION } from "../../src/edition";
import { RIDES } from "../../src/game/world/rides";
import { PARKED_CARS } from "../../src/game/world/layout";
import { carModelEntry } from "../../src/game/world/carModels";
import { CAR } from "../../src/game/rides/drive";
import { SIZES } from "../../src/game/real/taxi";
import { onRoad } from "../../src/game/real/town/ground";
import { exitY } from "../../src/game/real/drive/exits";

const nav = { nearestFree: () => -1, center: () => [0, 0], path: () => null } as unknown as NavGrid;
const parked = [
  ...RIDES.cars.map(({ x, z, rot }) => ({ x, z, heading: rot, hl: CAR.half, hw: CAR.wide, model: "convertible" })),
  ...PARKED_CARS.map(({ x, z, rot, model }) => {
    const box = carModelEntry(model).collisionBox;
    return { x, z, heading: rot, hl: box.length / 2, hw: box.width / 2, model, modeCar: true };
  }),
];
const body = (x: number, z: number, h: number, model: string) => {
  const size = SIZES[model] ?? SIZES.sedan;
  return { x, z, c: Math.cos(h), s: Math.sin(h), l: size.A, w: size.B, model };
};
type Body = ReturnType<typeof body>;
const still = parked.map(p => body(p.x, p.z, p.heading, p.model));
function gap(a: Body, b: Body) {
  const x = b.x - a.x, z = b.z - a.z, c = Math.abs(a.c * b.c + a.s * b.s), s = Math.abs(a.s * b.c - a.c * b.s);
  return Math.max(Math.abs(x*a.s+z*a.c) - a.l - b.l*c - b.w*s, Math.abs(x*a.c-z*a.s) - a.w - b.w*c - b.l*s,
    Math.abs(x*b.s+z*b.c) - b.l - a.l*c - a.w*s, Math.abs(x*b.c-z*b.s) - b.w - a.w*c - a.l*s);
}
for (const quality of ["low", "high"] as const) {
  const world = new Ambient(nav, [[0, 0]], quality, [], undefined, true);
  world.rideBoxes = parked;
  world.bendGap = bendGap;
  world.setStreetPose(streetPose);
  const cars = world.traffic, me = new Vector3(0, 0, -200), dt = 1/20;
  if (!process.env.CROSSINGS) {
    const stats = cars.map(() => ({ laps: 0, wait: 0 })), seen = new Set<string>();
    let longest = 0, moving = Infinity, standing = Infinity, angle = 0, pavement = 0;
    let where = "", collision = "";
    for (let k = 0; k < 3600/dt; k++) {
      const on: Body[] = [];
      for (const t of cars) {
        const was = t.hidden, x = t.x, z = t.mesh.position.z;
        world["updateCar"](t, dt, me, 0, false, true);
        const q = stats[t.index];
        if (t.hidden > 0) { if (was <= 0) q.laps++; continue; }
        q.wait = t.speed < 0.05 ? q.wait + dt : 0;
        longest = Math.max(longest, q.wait);
        if (t.x < -112 || t.x > 182) continue;
        const b = body(t.x, t.mesh.position.z, t.mesh.rotation.y, t.model ?? t.kind);
        for (const a of on) if (Math.abs(a.x-b.x) < 12) { const d = gap(a,b); if (d < moving) { moving = d; collision = [a.model,a.x,a.z,b.model,b.x,b.z].join(" "); } }
        for (const a of still) if (Math.abs(a.x-b.x) < 12) {
          const d = gap(a,b);
          if (d < standing) { standing = d; where = b.model + " / " + a.model + " at " + [a.x,a.z]; }
        }
        on.push(b);
        if (t.speed > 0.1) angle = Math.max(angle, Math.abs(Math.atan2((t.x-x)*b.c-(b.z-z)*b.s, (t.x-x)*b.s+(b.z-z)*b.c)));
        const key = t.index + "/" + Math.floor(t.x*2);
        if (seen.has(key)) continue;
        seen.add(key);
        for (const i of [-1,1]) for (const j of [-1,1]) {
          const X = t.x + i*b.l*b.s + j*b.w*b.c, Z = b.z + i*b.l*b.c - j*b.w*b.s;
          if (!onRoad(X,Z) && exitY(X,Z) === null && ++pavement <= 2) console.log("off asphalt", b.model, X,Z);
        }
      }
    }
    console.log(EDITION.id, quality, { laps: stats.map(q => q.laps), longest, moving, collision, standing, where, angle: angle*180/Math.PI, pavement });
    if (longest > 10 || angle > Math.PI / 12 || moving < 0 || standing < 0 || !stats.every(q => q.laps)) process.exitCode = 1;
  }
  world.rideBoxes = [];
  let nearest = Infinity, at = "";
  const crossings = [-100, 0, 105, 115, 125, 135, 145];
  for (const t of cars) {
    const points = crossings.map(x => streetPose(t, x));
    if (t.route.west.bend?.radius) {
      points.push(streetPose(t, -104.76), streetPose(t, -98.8));
      if (t.kind === "bus") points.push({ ...streetPose(t, -100), z: -0.566109 });
    }
    for (const lane of points) {
      const X = lane.x;
      for (const other of cars) other.hidden = 1;
      me.set(X, 0, lane.z);
      t.x = X - t.dir * 24; t.speed = t.max; t.hidden = 0; t.whole = true;
      world["poseCar"](t);
      for (let k = 0; k < 7/dt; k++) {
        world["updateCar"](t, dt, me, 0, false, true);
        const b = body(t.x, t.mesh.position.z, t.mesh.rotation.y, t.model ?? t.kind), dx = me.x - b.x, dz = me.z - b.z;
        const d = Math.hypot(Math.max(0, Math.abs(dx*b.s+dz*b.c)-b.l), Math.max(0, Math.abs(dx*b.c-dz*b.s)-b.w));
        if (d < nearest) { nearest = d; at = b.model + " at " + [X, lane.z]; }
      }
    }
  }
  console.log(EDITION.id, quality, { nearest, at });
  if (nearest < .3) process.exitCode = 1;
}
