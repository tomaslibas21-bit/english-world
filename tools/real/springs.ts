// How a car goes over a speed bump, a kerb, a bend and a stop, in numbers and without a browser: npx tsx tools/real/springs.ts [bump|kerb|bend|stop] [speed m/s] [every n-th picture]
// Prints, 60 times a second: how high each axle's wheels stand, how high the body is over them (front, back), its lean and how low the front bumper is over the road.
import { Stance, ground, rideOf, type Wheels } from "../../src/game/real/drive/stance";
const [what = "bump", v0 = "4", every = "3"] = process.argv.slice(2), W: Wheels = { front: 1.33, back: -1.36, side: 0.74, r: 0.33 }, S = new Stance(), dt = 1 / 60, c = (v: number) => (v * 100).toFixed(1).padStart(6);
S.ride = rideOf(process.env.CAR ?? "convertible"); let x = what === "bump" ? 25.5 : 40, z = what === "kerb" ? -10 : -55, h = Math.PI / 2, v = +v0; if (what === "kerb") { x = 30; z = -14.5; h = 0; } const low = { gap: -1, shut: 1, jerk: 0 }; let last = 0, was = 0;
if (what === "bump") z = -55; console.log("   t    x    wheels f/b     body f/b over them    lean   nose over the road (cm)");
for (let i = 0; i < 150; i++) {
  const t = i * dt; let yaw = 0, a = 0; if (what === "bend" && t > 0.4 && t < 1.8) yaw = 0.55; if (what === "stop" && t > 0.4 && v > 0) { a = -(+(process.env.A ?? 6)); v = Math.max(0, v + a * dt); } if (what === "go" && t > 0.4 && t < 1.6) { a = +(process.env.A ?? 5); v += a * dt; } h += yaw * dt; x += Math.sin(h) * v * dt; z += Math.cos(h) * v * dt;
  S.place(dt, { x, z, heading: h, up: 0, pitch: 0, roll: 0, side: yaw * v, ahead: a } as never, W); const at = (u: number, k = 0) => S.y + S.body.y - Math.sin(S.pitch + S.body.pitch) * u + Math.sin(S.roll + S.body.roll) * k, wf = (S.wheel[0] + S.wheel[1]) / 2 + S.y - Math.sin(S.pitch) * W.front, wb = (S.wheel[2] + S.wheel[3]) / 2 + S.y - Math.sin(S.pitch) * W.back, gf = at(W.front) - wf, gb = at(W.back) - wb, nose = at(2.05) - ground(x + 2.05 * Math.sin(h), z + 2.05 * Math.cos(h));
  low.gap = Math.max(low.gap, gf, gb); low.shut = Math.min(low.shut, gf, gb); const y = at(W.front), u = (y - last) / dt; if (i > 1) low.jerk = Math.max(low.jerk, Math.abs(u - was) / dt); last = y; was = i ? u : 0;
  if (i % +every === 0) console.log(t.toFixed(2).padStart(5), x.toFixed(1).padStart(5), c(wf), c(wb), " ", c(gf), c(gb), " ", ((S.roll + S.body.roll) * 57.3).toFixed(1).padStart(5) + "°", ((S.pitch + S.body.pitch) * 57.3).toFixed(1).padStart(5) + "°", c(nose));
}
console.log("body over the wheels: at most", c(low.gap), "cm out, ", c(low.shut), "cm in; hardest push up", (low.jerk / 9.8).toFixed(1), "g");
