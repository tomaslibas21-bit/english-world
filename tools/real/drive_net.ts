// Follow both directions of every street at fixed steps with the real springs and driving camera.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/drive_net.ts (also en)
import { PerspectiveCamera } from "three";
import { EDITION } from "../../src/edition";
import { THROUGH_LANES } from "../../src/game/world/trafficRoad";
import { streetPose } from "../../src/game/real/drive/traffic";
import { Chase } from "../../src/game/real/drive/chase";
import type { Live } from "../../src/game/real/drive/fleet";
import { Stance } from "../../src/game/real/drive/stance";
import { buildTown } from "../../src/game/real/town/build";
import { townGround, townWays } from "../../src/game/real/town/solid";
import { NS } from "../../src/game/real/town/plan";
import { View } from "../../src/game/real/view";
const view = new View(Object.values(buildTown())), g = townGround(undefined, undefined, () => view), map = townWays();
const routes: { x: number; z: number; heading: number }[][] = [];
for (const lane of THROUGH_LANES) {
  const path = [];
  for (let i = 0; i <= 2840; i++) path.push(streetPose({ route: lane, kind: "car" }, lane.dir === 1 ? -108+i/10 : 176-i/10));
  routes.push(path);
}
for (const dir of [-1, 1]) {
  const heading = dir === 1 ? 0 : Math.PI;
  for (const [x] of NS) routes.push([{ x: x-dir*1.3, z: -55, heading }, { x: x-dir*1.3, z: x === 0 ? 93 : 76, heading }].sort((a,b) => dir*(a.z-b.z)));
  routes.push([{x:-102,z:76+dir*1.35,heading:dir*Math.PI/2},{x:124,z:76+dir*1.35,heading:dir*Math.PI/2}].sort((a,b) => dir*(a.x-b.x)));
}
const cam = new PerspectiveCamera(), wheels = { front: 1.33, back: -1.36, side: 0.74, r: 0.33 };
for (const hz of [20, 60]) {
  let n = 0, hits = 0, lens = 0, up = 0, down = 0, roll = 0, pitch = 0;
  let worst = "";
  const dt = 1/hz, v = 8, aspect = hz === 20 ? 390/844 : 16/9;
  for (const path of routes) {
    const chase = new Chase(), stance = new Stance(), live = { car: {size:[2.24,0.9,1.4], roofed:false}, stance, was:{h:0}, going:{v}, side:0, ahead:0 } as unknown as Live;
    let left = 0;
    for (let i=1; i<path.length; i++) {
      const a = path[i-1], b = path[i], d = Math.hypot(b.x-a.x,b.z-a.z);
      for (; left < d; left += dt*v) {
        const f = left/d, x = a.x + f*(b.x-a.x), z = a.z + f*(b.z-a.z), heading = a.heading + f*(b.heading-a.heading);
        const s = Math.sin(heading), c = Math.cos(heading);
        live.side = Math.max(-7, Math.min(7, -(b.heading-a.heading)*v*v/d));
        live.was.h = heading;
        stance.place(dt, { x,z,heading,side:live.side,up:0,pitch:0,roll:0 }, wheels);
        if (!Number.isFinite(stance.y + stance.pitch + stance.roll)) throw Error("bad stance");
        if (Math.max(...stance.lift) > up) worst = [x,z].map(q => q.toFixed(2)).join(",");
        up = Math.max(up,...stance.lift); down = Math.min(down,...stance.lift);
        pitch = Math.max(pitch, Math.abs(stance.pitch + stance.body.pitch));
        roll = Math.max(roll, Math.abs(stance.roll + stance.body.roll));
        chase.update(dt, cam, live, {yaw:heading,pitch:0.47}, aspect, g.free, view, []);
        const p = cam.position;
        if (view.way([p.x-0.1,p.y,p.z],[p.x+0.1,p.y,p.z]) < 1 || view.way([p.x,p.y,p.z-0.1],[p.x,p.y,p.z+0.1]) < 1) {
          if (++lens < 4) console.log("lens", x,z,p.toArray());
        }
        n++;
        for (const l of [-1.9,0,1.9]) for (const w of [-0.75,0,0.75]) {
          const X = x+s*l+c*w, Z = z+c*l-s*w;
          if (X > -109.5 && Z < 94 && (map.floor(X,Z) === null || map.room(X,Z,stance.y,0.3) < 0.09)) {
            if (++hits < 4) console.log("solid",X,Z);
          }
        }
      }
      left -= d;
    }
  }
  if (hits || lens || roll > 0.2 || pitch > 0.2) process.exitCode = 1;
  console.log(EDITION.id,hz,{ routes:routes.length, n,hits,lens,up,down,roll,pitch,worst });
}
