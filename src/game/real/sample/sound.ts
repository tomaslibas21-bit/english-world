// The sound of the look without the game (real-sound.html): a walk that was written down, or one made up here, is played again
// faster than life into a file, to be measured and to go under a film (tools/real/sound.mjs).
import { SEASON } from "../hero-season";
import type { Shoe } from "../sound/bank";
import { GROUNDS, make, thrifty } from "../sound/bank";
import { Ears, type Frame } from "../sound/ears";
import { groundAt } from "../sound/index";
import { AIRS, floorAt } from "../sound/rooms";
import { Store } from "../sound/store";
import { DOORS } from "../rooms/inside";
import { PLANS } from "../rooms/room";

/** From a log: people and cars have a name, so that the same one stays the same. */
export interface Noted extends Omit<Frame, "people" | "cars"> { t: number; people: { id: number; x: number; z: number }[]; cars: { id: number; x: number; z: number; v: number; model: string }[] }
const RATE = 48000;
/** Plays the frames; Gives the file (16 bits, two ears) as text. */
async function play(L: Noted[], shoe: Shoe, phone: boolean, more: string[] = []): Promise<{ wav: string; most: number; steps: number; bytes: number }> {
  if (SEASON) shoe = "boot";
  const store = new Store(phone, make), last = L[L.length - 1].t, ctx = new OfflineAudioContext(2, Math.ceil((last + 0.5) * RATE), RATE), ears = new Ears(ctx, ctx.destination, store, phone, shoe); ears.under = (x, z) => groundAt(x, z, 0.15, null); if (phone) thrifty();
  const as = <T extends { id: number }>(M: Map<number, T>, l: T[]) => l.map((q) => { const o = M.get(q.id); if (!o) { M.set(q.id, q); return q; } return Object.assign(o, q); }), P = new Map<number, Noted["people"][0]>(), C = new Map<number, Noted["cars"][0]>(), hear = (f: Noted) => ears.hear({ ...f, people: as(P, f.people), cars: as(C, f.cars) });
  // (all it may need is ready before it begins)
  hear(L[0]); store.want(...more, "trio", "radio", ...GROUNDS.filter((g) => L.some((f) => f.ground === g)).flatMap((g) => ["walk", "run", "land"].map((w) => `${g}-${shoe}-${w}`)), ...L.flatMap((f) => (f.room ? [...(AIRS[f.room.id]?.hum ?? []).map((q) => q[0]), ...(AIRS[f.room.id]?.talk ? [AIRS[f.room.id].talk![0]] : []), ...(AIRS[f.room.id]?.often ?? []).map((q) => q[0])] : []))); while (!store.done) await new Promise((ok) => setTimeout(ok, 30)); store.drop = () => {};
  let most = 0; for (const f of L.slice(1)) if (f.t > 0.01 && f.t < last) void ctx.suspend(f.t).then(() => { try { hear(f); most = Math.max(most, ears.desk.busy); } finally { void ctx.resume(); } }); const b = await ctx.startRendering(), n = b.length, B = new DataView(new ArrayBuffer(44 + n * 4)), s = (o: number, q: string) => { for (let i = 0; i < q.length; i++) B.setUint8(o + i, q.charCodeAt(i)); };
  s(0, "RIFF"); B.setUint32(4, 36 + n * 4, true); s(8, "WAVEfmt "); B.setUint32(16, 16, true); B.setUint16(20, 1, true); B.setUint16(22, 2, true); B.setUint32(24, RATE, true); B.setUint32(28, RATE * 4, true); B.setUint16(32, 4, true); B.setUint16(34, 16, true); s(36, "data"); B.setUint32(40, n * 4, true); const l = b.getChannelData(0), r = b.getChannelData(1); for (let i = 0; i < n; i++) { B.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i])) * 32767, true); B.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i])) * 32767, true); }
  let o = ""; const u = new Uint8Array(B.buffer); for (let i = 0; i < u.length; i += 0x8000) o += String.fromCharCode(...u.subarray(i, i + 0x8000)); return { wav: btoa(o), most, steps: ears.feet.count, bytes: store.size };
}
/** A made-up walk: from place to place at a pace (m/s), or standing (`stay` seconds), or in a room. */
type Leg = { to: [number, number]; pace: number } | { stay: number; room?: string };
function walk(from: [number, number], legs: Leg[], o: { people?: [number, number][]; cars?: boolean; clock?: [number, number] } = {}): Noted[] {
  const L: Noted[] = [], dt = 1 / 30; let [x, z] = from, t = 0, ph = 0, face = 0; const put = (v: number, room?: string) => { ph += (v * dt) / (v > 2.7 ? 2.3 : 1.45); const u = ph % 1, duty = v > 2.7 ? 0.36 : 0.6, P = room ? PLANS[room] : null, dw: [boolean, boolean] = v < 0.05 ? [true, true] : [u < duty, (u + 0.5) % 1 < duty], y = groundAt(x, z, 0.32, null) === "wood" && x > -42 && x < -18 ? 0.32 : 0;
      const cars = o.cars === false ? [] : [0, 1, 2].map((i) => { const a = ((t * 7.4 + i * 95) % 300) - 150; return { id: i, x: i % 2 ? -a : a, z: [-5.9, -10.1, 40][i], v: 7.4, model: ["taxi", "pickup", "hatchback"][i] }; });
      L.push({ t, dt, where: room ? "room" : "town", x: P ? P.spawn.x : x, z: P ? P.spawn.z - 2.5 : z, rx: Math.cos(face), rz: Math.sin(face), down: dw, speed: v, air: null, ground: room && P ? floorAt(room, P.spawn.x, P.spawn.z - 2.5) : groundAt(x, z, y, null), wet: false, leaves: 0, under: false, sea: t, people: (o.people ?? []).map(([a, b], i) => ({ id: i, x: a, z: b })), cars, radio: false, clock: o.clock ?? [10, 7], drive: null, room: P ? { id: room!, w: P.w, d: P.d, h: 3.4, guests: P.people.length + P.npcs.length, counter: P.npcs[0] ?? null, exit: 4, step: DOORS.find((q) => q.id === room) ?? { x, z } } : null }); t += dt; };
  for (const l of legs) { if ("stay" in l) { for (let s = 0; s < l.stay; s += dt) put(0, l.room); continue; } const dx = l.to[0] - x, dz = l.to[1] - z, d = Math.hypot(dx, dz), n = Math.max(1, Math.round(d / (l.pace * dt))), x0 = x, z0 = z; face = Math.atan2(dx, -dz); for (let i = 1; i <= n; i++) { x = x0 + (dx * i) / n; z = z0 + (dz * i) / n; put(l.pace); } } return L;
}
Object.assign(window, { play, walk, rooms: Object.keys(PLANS), ready: true });
