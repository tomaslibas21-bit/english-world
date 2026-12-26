// The birds: pigeons on the square and crows and sparrows round the café tables (they walk, peck, and go up together when somebody runs at them, round the square and
// down again somewhere else), gulls on the sand and over the surf, cormorants on the pier's posts and in a line low over the water.
import * as THREE from "three";
import type { LifeKit, Now } from "@/game/real/life/part";
import { wildlife } from "../maple/s5-wildlife";
import { BIRDS, herd } from "@/game/real/life/kinds";
import { drift, mix, near, ss, turnTo } from "@/game/real/life/legs";
import { Voice, Yard, chance, type Habit } from "@/game/real/life/yard";
import { calm, wingPose, type Fly } from "@/game/real/life/wings";
import type { Beast, Kind } from "@/game/real/life/zoo";

interface Place { x: number; z: number; r: number }
interface Bird { b: Beast; p: Fly; home: number; act: string; left: number; tx: number; ty: number; tz: number; vx: number; vy: number; vz: number; way: [number, number, number][]; wait: number; rate: number; dice: () => number }
const make = (b: Beast, seed: number): Bird => { const dice = chance(seed), p = calm(); p.t = dice() * 60; return { b, p, home: 0, act: "stand", left: dice() * 3, tx: b.x, ty: 0, tz: b.z, vx: 0, vy: 0, vz: 0, way: [], wait: 0, rate: 0, dice }; };
/** Flies on: turns towards the next point of its way, climbs, brakes for the last one. True when it has come down. */
function wing(q: Bird, dt: number, speed: number, rate: number): boolean {
  const b = q.b, p = q.p, W = q.way, t = W[0], last = W.length === 1, dx = t[0] - b.x, dy = t[1] - b.y, dz = t[2] - b.z, d = Math.hypot(dx, dy, dz), flat = Math.hypot(dx, dz), v = Math.hypot(q.vx, q.vz), slow = last ? Math.min(1, 0.16 + flat / 5) : 1, want = speed * slow; const k = 1 - Math.exp(-dt * (last ? 4.5 : 2.4)), gx = (dx / Math.max(0.05, flat)) * want, gz = (dz / Math.max(0.05, flat)) * want, gy = Math.max(-3.4, Math.min(3.6, last ? (dy - Math.max(0, flat - 1.2) * -0.32) * 1.6 : (dy / Math.max(0.6, flat)) * speed * 1.1)); const h0 = Math.atan2(q.vx, q.vz); q.vx += (gx - q.vx) * k; q.vz += (gz - q.vz) * k; q.vy += (gy - q.vy) * k; b.x += q.vx * dt; b.y += q.vy * dt; b.z += q.vz * dt;
  const h1 = Math.atan2(q.vx, q.vz), turn = v > 0.4 ? turnTo(h0, h1) / Math.max(dt, 1e-3) : 0; b.h += turnTo(b.h, v > 0.3 ? h1 : b.h) * Math.min(1, dt * 9); p.roll = near(p.roll, Math.max(-0.9, Math.min(0.9, -turn * 0.32)), dt, 6); p.pitch = near(p.pitch, Math.atan2(q.vy, Math.max(1.2, v)) * 0.8, dt, 6); p.land = near(p.land, last ? ss(2.4, 0.5, flat) : 0, dt, 7); p.fly = near(p.fly, 1, dt, 16);
  // (hard work going up and braking, easy strokes on the level, gliding on the way down)
  const work = Math.max(ss(-0.4, 1.2, q.vy), p.land, ss(0.75, 0.3, v / speed)); p.amp = near(p.amp, mix(0.12, 1, Math.max(work, 0.55 + 0.45 * Math.sin(p.t * 1.9 + b.tint[3]))), dt, 5); q.rate = rate * mix(0.7, 1.1, work); p.beat += q.rate * dt; if (last ? d < 0.16 || (flat < 0.35 && b.y <= t[1] + 0.05) : flat < 1.8) { W.shift(); if (last) { b.x = t[0]; b.z = t[2]; return true; } } if (last && b.y < t[1]) { b.y = t[1]; q.vy = 0; } return false;
}
/** back on its feet */
const down = (q: Bird, dt: number) => { const p = q.p; p.fly = p.fly < 0.02 ? 0 : near(p.fly, 0, dt, 9); p.land = near(p.land, 0, dt, 8); p.roll = p.pitch = 0; p.amp = near(p.amp, 0.3, dt, 8); q.vx = q.vy = q.vz = 0; if (p.fly) p.beat += dt * q.rate * 0.8; };

/** A flock on the ground: `homes`: where it likes to be; `round`: round what it flies (x, z, radius, how high). */
function flock(K: LifeKit, Y: Yard, zoo: Record<string, Kind>, name: "pigeon" | "grackle", n: number, homes: Place[], round: [number, number, number, number], seed: number, o: { near: number; pace: number; speed: number; rate: number; groups: number }): Habit {
  // Both keep the small bird skeleton. The sparrows have a shorter stride
  // and a much quicker wing beat.
  const source=name==="grackle"?{...zoo,grackle:wildlife(zoo.grackle,"songbird")}:zoo;
  const H = herd(source, name, K.tier, K.field, name === "pigeon" ? n + 3 : n), B = BIRDS[name], r = chance(seed), all: Bird[] = []; for (let i = 0; i < n; i++) { const home = i % o.groups, h = homes[home], [x, z] = Y.free(h.x, h.z, 0.12, r, h.r), bird=name==="grackle",crow=i%3===0, b = H.add({ x, z, y: Y.floor(x, z), h: r() * 6.28, size: bird?(crow?1.39:.49)+.05*r():.94+.12*r(), tint: [...B.tints[bird?(crow?0:1):r() < 0.55 ? 0 : Math.floor(r() * B.tints.length)], r() * 9], soft: B.soft }), q = make(b, seed * 31 + i); q.home = home; all.push(q); } let quiet = 40 + r() * 40, clock = 0; const voice = new Voice(1.5), song = new Voice(name === "pigeon" ? 14 : 8);
  // Ruth's three visitors keep the game's hops, pecks and flights, but
  // share this flock's bones, plumage, light and drawing calls.
  const fed: Bird[] = [], at = new THREE.Matrix4(), angles = new THREE.Euler();
  function feeding(dt: number) {
    const host = K.folk()?.people.find(o => o.busy?.street?.birds), source = host?.busy?.street?.birds;
    for (let i = 0; i < 3; i++) {
      if (!host || !source || i >= source.count) { if (fed[i]) fed[i].b.seen = false; continue; }
      const { b, p } = fed[i] ??= make(H.add({ tint: [...B.tints[i], 11 + i], soft: B.soft }), 91 + i);
      source.getMatrixAt(i, at); angles.setFromRotationMatrix(at, "YXZ");
      // Feed on the pavement in front of the bench. The game's circular
      // scatter can put all three behind its back or beyond a phone's edge.
      const y = at.elements[13], free = ss(0.06, 1, y);
      const side = (i - 1) * 0.39, ahead = i === 1 ? 1.05 : 0.55 + i * 0.095;
      const c = Math.cos(host.rot), s = Math.sin(host.rot);
      b.x = mix(host.x + side * c + ahead * s, at.elements[12], free);
      b.z = mix(host.z - side * s + ahead * c, at.elements[14], free);
      b.seen = true; b.y = Y.floor(b.x, b.z) + y; b.h = angles.y;
      p.t += dt; p.peck = Math.max(0, angles.x / 0.7); p.fly = Math.min(1, y * 6);
      p.beat += dt * 30; p.pitch = -angles.x * p.fly;
    }
  }
  const off = (g: number, from: { x: number; z: number } | null) => {
    // (up and away from whoever it was, half way or once round the square, to another place where nobody is)
    const free = homes.map((_, i) => i).filter((i) => i !== g && !all.some((q) => q.home === i) && (!from || Math.hypot(homes[i].x - from.x, homes[i].z - from.z) > 9)); if (!free.length) return; voice.say("wings", homes[g].x, homes[g].z, -16, clock); const to = free[Math.floor(r() * free.length)], H0 = homes[g], T = homes[to], [cx, cz, R, up] = round, a0 = Math.atan2(H0.x - cx, H0.z - cz), a1 = Math.atan2(T.x - cx, T.z - cz), s = r() < 0.5 ? 1 : -1; let sweep = turnTo(a0, a1); if (Math.sign(sweep) !== s) sweep += s * 6.2832; if (Math.abs(sweep) < 1.6) sweep += s * 6.2832;
    for (const q of all) if (q.home === g) { q.home = to; const b = q.b, away = from ? Math.atan2(b.x - from.x, b.z - from.z) + (q.dice() - 0.5) * 1.0 : q.dice() * 6.28, hi = up * (0.8 + q.dice() * 0.45), w = R + (q.dice() - 0.5) * 3.4; q.act = "off"; /* (the nearest one goes first, the alarm runs through the others) */ q.wait = from ? Math.min(0.9, Math.max(0, Math.hypot(b.x - from.x, b.z - from.z) - o.near) * 0.13) + q.dice() * 0.16 : q.dice() * 0.5; q.way = [[b.x + Math.sin(away) * 3.2, b.y + 3.2 + q.dice() * 0.9, b.z + Math.cos(away) * 3.2]]; const m = Math.max(3, Math.ceil(Math.abs(sweep) / 0.7)); for (let i = 1; i < m; i++) { const a = a0 + (sweep * i) / m; q.way.push([cx + Math.sin(a) * w, hi * Math.min(1, 0.55 + i * 0.25, 0.55 + (m - i) * 0.25), cz + Math.cos(a) * w]); } const [x, z] = Y.free(T.x, T.z, 0.12, q.dice, T.r), y = Y.floor(x, z); q.way.push([x, y, z]); } };
  return { herd: H, voice: { say() {}, dispose() { voice.dispose(); song.dispose(); } } as unknown as Voice, floor: (b) => Y.floor(b.x, b.z, 0.15),
    live(n) {
      if (name === "pigeon") feeding(n.dt);
      const dt = n.dt, walkers = K.folk()?.at ?? []; clock = n.t; { const q = all[Math.floor(n.t * 3) % all.length]; if (q.act === "stand") name === "pigeon" && song.say("dove", q.b.x, q.b.z, -24, n.t); } quiet -= dt; if (quiet < 0) { quiet = 45 + r() * 60; const g = all[Math.floor(r() * all.length)]; if (g.act !== "off") off(g.home, null); }
      for (const q of all) { const b = q.b, p = q.p; p.t += dt; if (q.act === "off") { if (q.wait > 0) { q.wait -= dt; p.nod = near(p.nod, 0.25, dt, 12); p.peck = near(p.peck, 0, dt, 12); continue; } p.nod = near(p.nod, 0, dt, 6); p.v = 0; if (wing(q, dt, o.speed, name==="grackle"?(b.size>1?31:69):o.rate)) { q.act = "stand"; q.left = 0.5 + q.dice() * 1.5; b.y = Y.floor(b.x, b.z); } continue; }
        down(q, dt); const d = Math.hypot(n.me.x - b.x, n.me.z - b.z); if (d < (n.speed > 3 ? o.near * 2.4 : n.speed > 0.4 ? o.near : 0.7)) { off(q.home, n.me); if (q.act === "off") { q.wait = 0; continue; } }
        q.left -= dt; const h = homes[q.home]; let fear: { x: number; z: number } = n.me, shy = d < o.near + 1.6; /* (whoever walks through them: they trot out of the way) */ if (!shy) for (const w of walkers) if (Math.abs(w.x - b.x) < 1.1 && Math.abs(w.z - b.z) < 1.1) { shy = true; fear = w; if (q.act !== "walk") q.left = -1; break; } if (q.left < 0) { const k = q.dice(); if (shy || k < 0.42) { q.act = "walk"; q.left = 0.8 + q.dice() * 1.8; const a = shy ? Math.atan2(b.x - fear.x, b.z - fear.z) + (q.dice() - 0.5) * 1.2 : q.dice() * 6.28, l = 0.4 + q.dice() * 1.3; q.tx = b.x + Math.sin(a) * l; q.tz = b.z + Math.cos(a) * l; if (Math.hypot(q.tx - h.x, q.tz - h.z) > h.r && !shy) { q.tx = h.x + (q.dice() - 0.5) * h.r; q.tz = h.z + (q.dice() - 0.5) * h.r; } if (Y.room(q.tx, q.tz, b.y) < 0.12) q.tx = b.x + 0.01; } else if (k < 0.82) { q.act = "peck"; q.left = 0.9 + q.dice() * 2.2; } else if (k < 0.93) { q.act = "stand"; q.left = 1 + q.dice() * 3; } else { q.act = "preen"; q.left = 2 + q.dice() * 2.5; } }
        const go = q.act === "walk" && Math.hypot(q.tx - b.x, q.tz - b.z) > 0.06; p.v = near(p.v, go ? o.pace * (shy ? 1.7 : 1) : 0, dt, 10); if (go) { b.h += turnTo(b.h, Math.atan2(q.tx - b.x, q.tz - b.z)) * Math.min(1, dt * 8); const X = b.x + Math.sin(b.h) * p.v * dt, Z = b.z + Math.cos(b.h) * p.v * dt; if (Y.room(X, Z, b.y) > 0.07) { b.x = X; b.z = Z; } else q.left = 0; p.way += p.v * dt; b.y = near(b.y, Y.floor(b.x, b.z, b.y), dt, 16); }
        const beat = Math.sin(p.t * 7.5); p.peck = near(p.peck, q.act === "peck" ? ss(-0.35, 0.45, beat) : 0, dt, 22); p.preen = near(p.preen, q.act === "preen" ? 1 : 0, dt, 5); p.yaw = near(p.yaw, q.act === "stand" ? Math.round(drift(p.t * 1.1, 2) * 2.4) * 0.5 : 0, dt, 14); }
    },
    pose(b) { wingPose(b, (all.find(q => q.b === b) ?? fed.find(q => q.b === b))!.p, B.how); } };
}
export const pigeons = (K: LifeKit, Y: Yard, zoo: Record<string, Kind>) => flock(K, Y, zoo, "pigeon", K.tier === "pc" ? 24 : 12, [{ x: 20.5, z: -21.5, r: 2.2 }, { x: 33.5, z: -39.4, r: 1.9 }, { x: 38.6, z: -22.6, r: 1.7 }, { x: 19.8, z: -37.2, r: 1.8 }, { x: 29.5, z: -20.3, r: 1.8 }], [30, -30, 12.5, 7.2], 41, { near: 1.7, pace: 0.42, speed: 7.6, rate: 46, groups: 2 });
export const grackles = (K: LifeKit, Y: Yard, zoo: Record<string, Kind>) => flock(K, Y, zoo, "grackle", K.tier === "pc" ? 5 : 3, [{ x: -48.6, z: -2.2, r: 1.5 }, { x: -34, z: -14.6, r: 1.6 }, { x: -58.5, z: -14.2, r: 1.4 }, { x: -20, z: -14.5, r: 1.6 }], [-42, -8, 9, 6.2], 43, { near: 1.9, pace: 0.55, speed: 7, rate: 40, groups: 1 });

// ------------------------------------------------------------------------------------------ gulls
export function gulls(K: LifeKit, Y: Yard, zoo: Record<string, Kind>): Habit {
  const pc = K.tier === "pc", land = pc ? 4 : 2, high = pc ? 6 : 4, H = herd(zoo, "gull", K.tier, K.field, land + high), B = BIRDS.gull, r = chance(51), G: Bird[] = [], A: { q: Bird; x: number; z: number; w: number; y: number; R: number; s: number }[] = [], shore = (d: () => number): [number, number] => [-13 + d() * 62, -71.0 - d() * 0.8];
  for (let i = 0; i < land; i++) { const [x, z] = [8 + i * 2.3 + r(), -71.0 - r() * 0.8], b = H.add({ x, z, y: K.ground(x, z), h: 2.2 + r(), size: 0.95 + r() * 0.1, tint: [...B.tints[i % 3 ? 0 : 1], i], soft: B.soft }); G.push(make(b, 510 + i)); }
  for (let i = 0; i < high; i++) { const b = H.add({ tint: [...B.tints[i % 4 ? 0 : 1], i + 5], soft: [0, 0.3, 0.15], size: 0.95 + r() * 0.1 }); A.push({ q: make(b, 530 + i), x: -30 + i * 19 + r() * 8, z: -78 - r() * 9, w: 0.16 + r() * 0.09, y: 5.5 + r() * 8, R: 7 + r() * 8, s: r() < 0.5 ? 1 : -1 }); }
  const voice = new Voice(5); let last = [0, 0, 0]; const reach = H.reach[2]; H.reach = [H.reach[0], H.reach[1], reach * 1.5];
  return { herd: H, voice, floor: (b) => K.ground(b.x, b.z),
    live(n) {
      const dt = n.dt; for (const q of G) { const b = q.b, p = q.p; p.t += dt; const d = Math.hypot(n.me.x - b.x, n.me.z - b.z); if (q.act === "off") { if (wing(q, dt, 7.5, 24)) { q.act = "stand"; q.left = 2; b.y = K.ground(b.x, b.z); } continue; } down(q, dt); q.left -= dt; if (d < (n.speed > 3 ? 5.5 : 3)) { const a = Math.atan2(b.x - n.me.x, b.z - n.me.z), [x, z] = shore(q.dice), X = Math.abs(x - n.me.x) < 12 ? n.me.x + (x < n.me.x ? -15 : 15) : x; voice.say(q.dice() < 0.5 ? "gull" : "wings", b.x, b.z, -17, n.t); q.act = "off"; q.way = [[b.x + Math.sin(a) * 4, 2.6, Math.min(-73, b.z + Math.cos(a) * 4)], [(b.x + X) / 2, 5 + q.dice() * 2.5, -79 - q.dice() * 4], [X + (X > b.x ? -4 : 4), 2.6, -75], [Math.max(-13, Math.min(80, X)), K.ground(X, z), z]]; continue; }
        if (q.left < 0) { const k = q.dice(); q.act = k < 0.35 ? "walk" : k < 0.5 ? "preen" : k < 0.62 ? "peck" : "stand"; q.left = 2 + q.dice() * 5; q.tx = b.x + (q.dice() - 0.5) * 4; q.tz = Math.max(-71.9, Math.min(-70.6, b.z + (q.dice() - 0.5) * 1.6)); } const go = q.act === "walk" && Math.hypot(q.tx - b.x, q.tz - b.z) > 0.1; p.v = near(p.v, go ? 0.42 : 0, dt, 6); if (go) { b.h += turnTo(b.h, Math.atan2(q.tx - b.x, q.tz - b.z)) * Math.min(1, dt * 4); b.x += Math.sin(b.h) * p.v * dt; b.z += Math.cos(b.h) * p.v * dt; p.way += p.v * dt; b.y = K.ground(b.x, b.z); } p.peck = near(p.peck, q.act === "peck" ? ss(0.1, 0.7, Math.sin(p.t * 3)) : 0, dt, 9); p.preen = near(p.preen, q.act === "preen" ? 1 : 0, dt, 4); p.yaw = near(p.yaw, q.act === "stand" ? drift(p.t * 0.5, 4) * 1.1 : 0, dt, 3); }
      // in the air: round and round on the wind, drifting along the beach, some strokes, then a long glide
      for (const { q, x, z, w, y, R, s } of A) { const b = q.b, p = q.p, at = (t: number) => { const a = s * w * t; last = [x + Math.cos(a) * R + 26 * Math.sin(t * 0.021 + x), y + Math.sin(t * 0.17 + z) * 1.6, z + Math.sin(a) * R * 0.6 + 5 * Math.sin(t * 0.05 + x)]; return last; }; p.t += dt; const [X, Y0, Z] = at(p.t), [X1, Y1, Z1] = at(p.t + 0.25), [X2, , Z2] = at(p.t + 0.75), h = Math.atan2(X1 - X, Z1 - Z), h2 = Math.atan2(X2 - X1, Z2 - Z1); b.x = X; b.y = Y0; b.z = Z; b.h = h; p.fly = 1; p.roll = -turnTo(h, h2) * 1.5; p.pitch = (Y1 - Y0) * 0.5; const work = ss(0.25, 0.7, Math.sin(p.t * 0.42 + x)); p.amp = near(p.amp, 0.04 + 0.62 * work, dt, 2.5); p.beat += dt * mix(8, 17, work); p.yaw = drift(p.t * 0.6, 7) * 0.5; p.nod = -0.25 * ss(0.2, 0.8, drift(p.t * 0.3, 9)); }
    },
    pose(b) { wingPose(b, (G.find((q) => q.b === b) ?? A.find((a) => a.q.b === b)!.q).p, B.how); } };
}

// ------------------------------------------------------------------------------------------ cormorants
/** Tops of the three piles in the water. */
const POSTS: [number, number, number, number][] = [[-19.55, 1.335, -83.8, 1.3], [-19.55, 1.335, -77.2, 2.0], [-40.45, 1.335, -80.5, -1.4]];
export function pelicans(K: LifeKit, zoo: Record<string, Kind>): Habit {
  const pc = K.tier === "pc", line = pc ? 5 : 3, sit = pc ? 3 : 2, H = herd({...zoo,pelican:wildlife(zoo.pelican,"cormorant")}, "pelican", K.tier, K.field, line + sit), B = BIRDS.pelican, all: Bird[] = []; H.reach = pc ? [10, 32, 190] : [9, 20, 120]; for (let i = 0; i < sit; i++) { const [x, y, z, h] = POSTS[i], b = H.add({ x, y, z, h, size: .815, tint: [...B.tints[i % 2], i], soft: [0, 0.6, 0.3] }); all.push(make(b, 610 + i)); } const row: Bird[] = []; for (let i = 0; i < line; i++) { const b = H.add({ size: .765 + i * .013, tint: [...B.tints[i % 2], i + 3], soft: [0, 0.6, 0.3] }), q = make(b, 620 + i); row.push(q); all.push(q); }
  let s = -60, way = 1; /* (how far along, which way) */ const FROM = -170, TO = 230;
  return { herd: H, floor: () => -9,
    live(n) {
      const dt = n.dt; for (let i = 0; i < sit; i++) { const q = all[i], p = q.p; p.t += dt; q.left -= dt; if (q.left < 0) { const k = q.dice(); q.act = k < 0.25 ? "dry" : k < 0.5 ? "preen" : "stand"; q.left = 7 + q.dice() * 12; } p.open = near(p.open, q.act === "dry" ? 0.8 : 0, dt, 1.8); p.beat += dt * 1.5; p.preen = near(p.preen, q.act === "preen" ? 1 : 0, dt, 2); p.yaw = near(p.yaw, q.act === "stand" ? drift(p.t * 0.3, 1) * 0.9 : 0, dt, 2); p.nod = 0.05 * Math.sin(p.t * 0.7); }
      // the line: one behind the other close over the waves; the first one strikes its wings, the others after it, one by one, then all of them glide
      s += dt * 9.2; if (s > TO - FROM + 60) { s = -40 - all[0].dice() * 260; way = -way; } row.forEach((q, i) => { const b = q.b, p = q.p, a = s - i * 2.5, x = way > 0 ? FROM + a : TO - a, bend = (X: number) => -91 - 7 * Math.sin((X + 40) * 0.013) - 2.5 * Math.sin(X * 0.031); b.seen = a > 0 && a < TO - FROM; p.t += dt; b.x = x; b.z = bend(x) - (i % 2) * 0.5; const swell = Math.sin(a * 0.11 + i * 0.2) * 0.22; b.y = 0.55 + swell + 0.5 * Math.sin(a * 0.02); const dz = (bend(x + way) - bend(x)) / 1; b.h = Math.atan2(way, dz); p.fly = 1; p.pitch = Math.cos(a * 0.11 + i * 0.2) * 0.05; p.roll = -way * 0.10 * Math.sin((x + 40) * 0.013); const work = ss(0.1, 0.55, Math.sin((a + i * 0.4) * 0.16)); p.amp = near(p.amp, 0.02 + 0.6 * work, dt, 3); p.beat += dt * mix(4, 12, work); });
    },
    pose(b) { wingPose(b, all.find((q) => q.b === b)!.p, B.how); } };
}
