// What the town sounds like, from where one stands in it: the sea and its single waves, the wind in the palms, birds in their trees,
// people, the trio under the kiosk, the church, a seller, a dog, a moped streets away; and the traffic. Everything has its place;
// behind a house it is weaker and duller. Nothing comes round after a fixed time.
import { PARK } from "../../world/layout";
import { BAND } from "../band";
import { PALMS, TREES } from "../plants";
import { LOTS } from "../town/plan";
import { BASIN } from "../town/basin";
import { AIRS, FLAGS } from "../town/parts";
import { WIND_TIME, gust } from "../wind";
import type { Desk } from "./desk";
import { NOISY, type Noisy } from "./noisy";
import { EIGHTH, TUNE } from "./tune";

export interface Car { x: number; z: number; v: number; model: string }
/** What the town has to tell just now. */
export interface Now { t: number; dt: number; /** the sea's own clock, by which its waves are drawn */ sea: number; people: readonly { x: number; z: number }[]; cars: readonly Car[]; /** the radio plays: no music of the town's */ radio: boolean; /** the learner is in a room: only what comes through the wall is worth its channel */ indoors: boolean; /** hours and minutes of the day */ clock: [number, number]; /** in their own car: how fast (m/s), how much the engine turns (0 to 1) */ drive: { v: number; revs: number; model: string } | null }
interface XZ { x: number; z: number }

/** Random moments: about every `mean` seconds, never sooner than a third of that. */
class When { private next = -1; constructor(private mean: number, private first = mean * 0.4) {} due(t: number, k = 1): boolean { if (this.next < 0) this.next = t + this.first * (0.4 + Math.random() * 1.2); if (t < this.next) return false; this.next = t + (this.mean * (0.35 - Math.log(1 - Math.random() * 0.95) * 0.65)) / Math.max(0.2, k); return true; } }
const R = Math.random, pick = <T>(l: readonly T[]): T => l[Math.floor(R() * l.length)], far = (a: XZ, b: XZ) => Math.hypot(a.x - b.x, a.z - b.z);
const SHORE = -70, trees: XZ[] = TREES.map(([x, z]) => ({ x, z })), palms: XZ[] = PALMS.map(([x, z]) => ({ x, z })), MARKET = { x: -52, z: -46.5 }, SQUARE = { x: 29, z: -36 }, KIOSK = { x: 30, z: -30.5 }, CHURCH = { x: 52, z: -41 }, CANTINA = { x: -13, z: 29 }, STATION = { x: 45, z: 67 }, POOL = { x: (BASIN[0] + BASIN[2]) / 2, z: (BASIN[1] + BASIN[3]) / 2 }, FOUNTAIN = { x: 106, z: -36 };
const DIESEL = new Set(["van", "pickup", "bus", "truck"]);

export class Town {
  private w = { grackle: new When(9, 3), kiskadee: new When(26, 9), dove: new When(21, 6), warbler: new When(11, 5), parrots: new When(170, 60), gull: new When(12, 4), dog: new When(48, 20), moped: new When(75, 30), horn: new When(95, 45), pipe: new When(150, 50), steam: new When(210, 120), cart: new When(110, 70), flag: new When(5, 2), brake: new When(55, 20), door: new When(70, 30), china: new When(6, 3) };
  private wave = -1; private gust = { k: 0.5, aim: 0.5, next: 0 }; private blown = 0; private slots: (Car | null)[]; private tick = 0; private rang = ""; private reply: { t: number; name: string; at: XZ; loud: number }[] = []; private seen = new Map<string, number>(); private asked = false;
  constructor(private desk: Desk, private phone: boolean) { this.slots = Array.from({ length: phone ? 2 : 3 }, () => null); desk.hidden = (x, z) => this.behind(x, z); }
  /** what the first minute needs, the most important first */
  want() { this.desk.store.want("air", "palms", "sea", "wave", "grackle", "leaves", "crowd", "warbler", "engine", "tyres", "dove", "few", "gull", "kiskadee", "diesel", "crickets", "brush", "push", "dog", "cat", "wings", "moped", "bell", "chime", "horn", "pipe", "steam", "cart", "flag", "water", "parrots", "brake", "china", "cutlery"); }
  /** How much of a house stands between the ears and a place: 0 to 1, soft at its corners. */
  private behind(x: number, z: number): number {
    const e = this.desk.step, key = `${Math.round(e.x)} ${Math.round(e.z)} ${Math.round(x)} ${Math.round(z)}`, had = this.seen.get(key); if (had !== undefined) return had; const cut = (ax: number, az: number, bx: number, bz: number) => LOTS.some((l) => { const x0 = l.x - l.w / 2 + 0.6, x1 = l.x + l.w / 2 - 0.6, z0 = l.z - l.d / 2 + 0.6, z1 = l.z + l.d / 2 - 0.6; let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[ax, bx - ax, x0, x1], [az, bz - az, z0, z1]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; } const a = (lo - p) / d, b = (hi - p) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } return t1 - t0 > 0.02; });
    const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz) || 1, nx = (-dz / d) * 2.4, nz = (dx / d) * 2.4; let k = 0; for (const s of [-1, 0, 1]) if (cut(e.x + nx * s * 0.4, e.z + nz * s * 0.4, x + nx * s, z + nz * s)) k += 1 / 3; if (this.seen.size > 400) this.seen.clear(); this.seen.set(key, k); return k;
  }
  private perch(from: readonly XZ[], reach: number): XZ | null { const e = this.desk.step, l = from.filter((p) => far(p, e) < reach); return l.length ? pick(l) : null; }
  update(N: Now) {
    const D = this.desk, e = D.step, { t } = N, W = this.w, sea = Math.max(0, e.z - SHORE), beach = Math.max(0, 1 - sea / 60), S = { way: "street" as const };
    // ---- what goes on all the time: looked after ten times a second
    if (t - this.tick > 0.1) {
      this.tick = t; const G = this.gust; /* (the gust one hears is the one that bends the palms: wind.ts) */ const blows = WIND_TIME.value !== this.blown; this.blown = WIND_TIME.value; if (blows) G.aim = 0.2 + 0.95 * gust(e.x, e.z, this.blown); else if (t > G.next) { G.next = t + 2.5 + R() * 6; G.aim = R() < 0.3 ? 0.85 + R() * 0.3 : 0.25 + R() * 0.5; } G.k += (G.aim - G.k) * (blows ? 0.12 : 0.045); const g = G.k * (0.8 + 0.35 * beach), dB = 20 * Math.log10(Math.max(0.2, g));
      D[this.phone ? "loop" : "pair"]("air", "air", N.indoors ? null : -24 + dB * 0.7 + 3 * beach + (N.drive ? Math.min(12, N.drive.v * 0.9) : 0), S, 1);
      const leafy = (from: readonly XZ[], reach: number) => { let k = 0, x = 0, z = 0; for (const p of from) { const d = far(p, e); if (d < reach) { const w = (1 - d / reach) ** 2; k += w; x += p.x * w; z += p.z * w; } } return k ? { k: Math.min(1.6, k), at: { x: x / k, z: z / k } } : null; }, P = leafy(palms, 26), L = leafy(trees, 24);
      D.pair("palms", "palms", P && !N.indoors ? -21 + 1.35 * dB + 6 * Math.log10(P.k + 0.05) : null, { ...S, at: P?.at, near: 14, far: 40 }, 1.2); D.loop("leaves", "leaves", L && !N.indoors ? -23 + dB + 6 * Math.log10(L.k + 0.05) : null, { ...S, at: L?.at, near: 14, far: 40 }, 1.2);
      D[this.phone ? "loop" : "pair"]("sea", "sea", -17, { ...S, at: { x: e.x + (R() - 0.5), z: Math.min(e.z - 3, SHORE - 6) }, near: 9, far: 135 }, 0.8);
      const inPark = Math.max(0, PARK.x1 - e.x, e.x - PARK.x2, PARK.z1 - e.z, e.z - PARK.z2), south = Math.max(0, 1 - Math.max(0, 74 - e.z) / 22), west = Math.max(0, 1 - Math.max(0, e.x + 100) / 20), quiet = Math.max(Math.max(0, 1 - inPark / 26), south, west); D.loop("crickets", "crickets", quiet > 0.02 && !N.indoors ? -25 + 14 * Math.log10(quiet) : null, { ...S, dull: 6500 }, 1.5);
      D.pair("market", "crowd", -13, { ...S, at: MARKET, near: 6, far: 62 }, 0.8); D.loop("square", "crowd", -19, { ...S, at: SQUARE, near: 9, far: 58, rate: 1.04 }, 0.8);
      // (people who sit or stand together close by: a few voices, from where they are)
      { let k = 0, n = 0, x = 0, z = 0; for (const p of N.people) { const d = far(p, e); if (d < 15 && d > 0.8) { n++; const w = 1 / (1 + (d / 4) ** 2); k += w; x += p.x * w; z += p.z * w; } } D.loop("few", "few", k > 0.45 && n > 2 && !N.indoors ? -21 + 5 * Math.log10(Math.min(3, k)) : null, { ...S, at: k ? { x: x / k, z: z / k } : undefined, near: 5, far: 24, rate: 0.98 }, 1.2); }
      D.loop("pool", "water", far(POOL, e) < 40 ? -24 : null, { ...S, at: POOL, near: 6, far: 40, take: 0 });
      D.loop("bus", "diesel", -21, { ...S, at: STATION, near: 7, far: 55, rate: 0.62, dull: 900 }, 0.8);
      D.loop("fountain", "water", far(FOUNTAIN, e) < 32 ? -20 : null, { ...S, at: FOUNTAIN, near: 4, far: 32, take: 0, rate: 1.12 });
      { let g: XZ | null = null; for (const a of AIRS) if (a.is === "grill" || a.is === "plate") { const q = { x: a.p[0], z: a.p[2] }; if (far(q, e) < Math.min(14, g ? far(g, e) : 99)) g = q; } if (g) D.store.want("fry"); D.loop("fry", "fry", g && !N.indoors ? -23 : null, { ...S, at: g ?? undefined, near: 2.5, far: 14 }, 0.6); }
      this.noisy(N);
      this.trio(N); { const d = far(CANTINA, e); if (d < 40 && !N.indoors) D.store.want("radio"); D.loop("cantina", "radio", N.radio || N.indoors ? null : -21, { ...S, at: CANTINA, near: 3, far: 26, dull: 2200 }); }
      this.traffic(N);
    }
    // ---- waves: as the sea shows them, one after the other along the beach, now and then a bigger one
    { const n = Math.floor((N.sea * 0.95) / (Math.PI * 2)); if (n !== this.wave) { const first = this.wave < 0; this.wave = n; if (!first && sea < 75) { const x = e.x + (R() - 0.5) * 26; D.shot("wave", -9 + (R() < 0.25 ? 2.5 : 0) - R() * 3, { ...S, at: { x, z: SHORE - 3 }, near: 9, far: 85, in: R() * 1.2, rate: 0.9 + R() * 0.2, rank: 0.7 }); if (sea < 24 && R() < 0.6) D.shot("wave", -14 - R() * 4, { ...S, at: { x: x + (R() < 0.5 ? -1 : 1) * (18 + R() * 16), z: SHORE - 4 }, near: 9, far: 85, in: 2.4 + R() * 1.8, rate: 1.05 + R() * 0.2, rank: 0.4 }); } } }
    if (N.indoors) return;
    // ---- birds: in the trees round about, and one answers the other
    // A talk, a room or a stalled frame may span an entire hour strike. Never play missed strokes together.
    this.reply = this.reply.filter((q) => { if (t < q.t) return true; if (t - q.t > 0.5) return false; D.shot(q.name, q.loud, { ...S, at: q.at, near: 7, far: 80 }); return false; });
    const bird = (name: string, loud: number, from: readonly XZ[], reach: number, answers: number) => { const at = this.perch(from, reach); if (!at) return; D.shot(name, loud - R() * 4, { ...S, at, near: 7, far: 80, rate: 0.95 + R() * 0.1 }); if (R() < answers) { const b = this.perch(from, reach * 1.4); if (b) this.reply.push({ t: t + 1 + R() * 2.2, name, at: b, loud: loud - 3 - R() * 4 }); } };
    if (W.grackle.due(t)) bird("grackle", -12, trees, 46, 0.55); if (W.kiskadee.due(t)) bird("kiskadee", -15, trees, 60, 0.3); if (W.warbler.due(t, 1 - 0.7 * beach)) bird("warbler", -17, trees, 34, 0.35);
    if (W.dove.due(t, 1 - 0.8 * beach)) { const l = pick(LOTS.filter((q) => far(q, e) < 55).concat(LOTS[5])); D.shot("dove", -14, { ...S, at: { x: l.x, z: l.z + 7 }, near: 9, far: 75 }); }
    if (W.gull.due(t, beach > 0.05 ? 0.5 + beach : 0.2) && beach > 0.05) D.shot("gull", -15 - R() * 5, { ...S, at: { x: e.x + (R() - 0.5) * 70, z: SHORE - 8 - R() * 25 }, near: 12, far: 110 });
    if (W.parrots.due(t)) { const x = e.x + (R() - 0.5) * 30, z = e.z + (R() - 0.5) * 30, l = D.shot("parrots", -19, { ...S, at: { x, z }, near: 12, far: 90 }); if (l) this.reply.push({ t: t + l * 0.9, name: "parrots", at: { x: x + 25, z: z - 20 }, loud: -21 }); }
    // ---- somewhere in the town
    const away = (a: number, b: number): XZ => { const q = R() * 6.28, d = a + R() * (b - a); return { x: Math.max(-105, Math.min(130, e.x + Math.cos(q) * d)), z: Math.max(-58, Math.min(90, e.z + Math.sin(q) * d)) }; };
    if (W.dog.due(t)) { const at = away(35, 80), l = D.shot("dog", -12, { ...S, at, near: 14, far: 130, rate: 0.85 + R() * 0.35 }); if (l && R() < 0.35) this.reply.push({ t: t + l + 0.4 + R() * 1.5, name: "dog", at: away(50, 90), loud: -14 }); }
    if (W.moped.due(t)) D.shot("moped", -13, { ...S, at: away(40, 75), near: 14, far: 130, rank: 0.4 }); if (W.horn.due(t)) D.shot("horn", -17, { ...S, at: away(55, 95), near: 16, far: 140 });
    if (W.pipe.due(t)) D.shot("pipe", -17, { ...S, at: away(25, 60), near: 12, far: 100 }); if (W.steam.due(t)) D.shot("steam", -21, { ...S, at: away(35, 70), near: 12, far: 110 }); if (W.cart.due(t) && far(SQUARE, e) < 60) D.shot("cart", -22, { ...S, at: { x: SQUARE.x + (R() - 0.5) * 24, z: SQUARE.z + 12 }, near: 7, far: 60 });
    if (W.flag.due(t)) { const f = this.perch(FLAGS.map((q) => ({ x: q.foot[0], z: q.foot[2] })), 26); if (f) D.shot("flag", -22 + 8 * (this.gust.k - 0.5), { ...S, at: f, near: 5, far: 24 }); } if (W.brake.due(t)) D.shot("brake", -15, { ...S, at: STATION, near: 9, far: 70 });
    if (W.china.due(t)) { const p = N.people.filter((q) => far(q, e) < 14); if (p.length > 3) D.shot(R() < 0.6 ? "china" : "cutlery", -25, { ...S, at: pick(p), near: 3.5, far: 16 }); }
    if (W.door.due(t)) { const c = N.cars.filter((q) => q.v < 0.2 && far(q, e) < 40); D.store.want("carDoor"); if (c.length) D.shot("carDoor", -18, { ...S, at: pick(c), near: 6, far: 50 }); }
    // ---- the church: its hours by the learner's own clock, and one or two strokes at the quarters
    { const [h, m] = N.clock, id = `${h}:${m}`; if (id !== this.rang) { const first = !this.rang; this.rang = id; if (!first || m % 15 === 0) { const q = { ...S, at: CHURCH, near: 22, far: 260, rank: 0.9 }; if (m === 0) { const n = h % 12 || 12; for (let i = 0; i < n; i++) this.reply.push({ t: t + 2 + i * 2.3, name: "bell", at: CHURCH, loud: -9 }); } else if (m % 15 === 0) for (let i = 0; i < m / 15; i++) D.shot("chime", -13, { ...q, in: 1 + i * 1.5 }); } } }
  }
  /** What others have put into the town (noisy.ts): the three nearest that go round, and whoever calls. */
  private heard: (Noisy | null)[] = [null, null, null];
  private noisy(N: Now) {
    const D = this.desk, e = D.step, near = [...NOISY].filter((q) => q.loop && far(q, e) < 55).sort((a, b) => far(a, e) - far(b, e)).slice(0, N.indoors ? 1 : 3); this.heard.forEach((q, i) => { if (q && !near.includes(q)) this.heard[i] = null; }); for (const q of near) if (!this.heard.includes(q)) { const i = this.heard.indexOf(null); if (i >= 0) this.heard[i] = q; }
    this.heard.forEach((q, i) => { if (q) { D.store.want(q.loop!); if (q.loop !== this.names[i]) D.end(`noisy${i} ${this.names[i]}`); } D.loop(`noisy${i} ${q?.loop ?? this.names[i]}`, q?.loop ?? this.names[i], q ? q.loud ?? -20 : null, { way: "street", at: q ? { x: q.x, z: q.z } : undefined, near: 3.5, far: 55, rate: q?.rate }, 0.25); if (q) this.names[i] = q.loop!; });
    for (const q of NOISY) if (q.call) { D.store.want(q.call); D.shot(q.call, q.callLoud ?? -17, { way: "street", at: { x: q.x, z: q.z }, near: 6, far: 70, rank: 0.6 }); q.call = null; }
  }
  private names = ["bike", "bike", "bike"];
  /** The trio: from where they stand, and exactly with their hands. */
  private trio(N: Now) {
    const D = this.desk, d = far(KIOSK, D.step); if (d < 95 && !this.asked) { this.asked = true; D.store.want("trio"); } else if (d > 125 && this.asked) { this.asked = false; D.store.drop("trio"); }
    const on = this.asked && !N.radio && d < 78, l = D.loop("trio", "trio", on ? -12.5 : null, { way: "street", at: KIOSK, near: 5.5, far: 78, start: (((BAND.at % (TUNE.length * 2)) + TUNE.length * 2) % (TUNE.length * 2)) * EIGHTH, rate: 1 }, 0.5), late = (D.ctx as AudioContext).outputLatency || 0;
    BAND.heard = !!l && on; this.since = BAND.heard ? l!.from + late : null;
  }
  /** when the tune began, by the clock of the sound */ private since: number | null = null;
  /** every picture: the hands where the music is */
  hands() { if (this.since !== null) BAND.at = Math.max(0, this.desk.ctx.currentTime - this.since) / EIGHTH; }
  /** The nearest cars, each with its engine and its tyres; and the learner's own, heard from inside. */
  private traffic(N: Now) {
    const D = this.desk, e = D.step, own = N.drive, gear = (v: number) => { const G = [0, 3.2, 6.8, 11, 16, 23], i = Math.max(0, G.findIndex((q, k) => v >= q && v < (G[k + 1] ?? 1e9))), a = G[i], b = G[i + 1] ?? 32; return v < 0.3 ? 0.56 : 0.78 + ((v - a) / (b - a)) * 0.55 + (i ? 0.06 : 0); };
    const near = N.cars.filter((c) => far(c, e) < 62 && far(c, e) > (own ? 3 : 0) && (c.v > 0.1 || far(c, e) < 14)).sort((a, b) => far(a, e) - far(b, e)).slice(0, this.slots.length); this.slots.forEach((c, i) => { if (c && !near.includes(c)) this.slots[i] = null; }); for (const c of near) if (!this.slots.includes(c)) { const i = this.slots.indexOf(null); if (i >= 0) this.slots[i] = c; }
    this.slots.forEach((c, i) => { const o = c ? { way: "street" as const, at: { x: c.x, z: c.z }, near: 4, far: 62 } : { way: "street" as const }; D.loop(`engine${i}`, "engine", c ? -18 + Math.min(4, c.v * 0.5) : null, { ...o, rate: c ? gear(c.v) * (DIESEL.has(c.model) ? 0.8 : 1) : undefined }, 0.25); D.loop(`tyre${i}`, "tyres", c && c.v > 0.4 ? -14 + 16 * Math.log10(Math.min(14, c.v) / 7) : null, { ...o, rate: c ? 0.6 + c.v * 0.055 : undefined }, 0.25); });
    D.loop("own", own && DIESEL.has(own.model) ? "diesel" : "engine", own ? -21 + 7 * own.revs : null, { way: "me", dull: 1500 + 1300 * (own?.revs ?? 0), rate: own ? gear(Math.abs(own.v)) * (0.9 + 0.15 * own.revs) : undefined }, 0.2); D.loop("ownTyre", "tyres", own && Math.abs(own.v) > 0.4 ? -20 + 18 * Math.log10(Math.min(20, Math.abs(own.v)) / 8) : null, { way: "me", dull: 1300, rate: own ? 0.6 + Math.abs(own.v) * 0.05 : undefined }, 0.25);
  }
  /** the musicians go on by their own count */
  rest() { this.since = null; BAND.heard = false; }
}
