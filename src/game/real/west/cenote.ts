// Cenote Ka'an: its rock, the water, the deck, the ticket hut, El Salto, the ways into the grotto.
import * as THREE from "three";
import type { Kit, V3 } from "../kit";
import { materials, type Look } from "../materials";
import { makeAlive } from "./alive";
import { boards, buildDeck, buildHut, buildStones, slabs } from "./hut";
import { CEN, base, polar, ss } from "./plan";
import { POOL, Water } from "./pool";
import { Swim } from "./swim";
import { loadRock, putRock, rockMeshes, type Rock } from "./rock";
import type { Life, WestHost } from "./west";
import { growWild } from "./wild";

let rock: Rock | null = null, piece: Kit["pieces"][number] | null = null, kit: Kit | null = null;
/** Fetches what the cenote's shapes need (before `buildCenote`). */
export async function readyCenote(at: string, pc: boolean) { rock ??= await loadRock(`${at}west-rock${pc || /[?&]bake/.test(location.search) ? "" : "-s"}.bin`).catch((e) => { console.warn("cenote rock", e); return null; }); }
/** Everything that stands still (it has a place in the light map). */
export function buildCenote(k: Kit, stone: Kit) {
  kit = stone; if (rock) piece = putRock(stone, rock, 255);
  slabs(); buildDeck(k); buildHut(k); buildStones(k);
  // the ground goes on in under the rim's stones (not where the cave's mouth is)
  const n = 96, a0 = Math.PI + 0.42, a1 = Math.PI * 3 - 0.42; for (let q = 0; q < 8; q++) { const rows: V3[][] = []; for (const t of [0, 0.3, 0.65, 1]) { const r: V3[] = []; for (let i = q * 12; i <= q * 12 + 12; i++) { const a = a0 + ((a1 - a0) * i) / n, w = ss(0.02, -0.2, Math.cos(a)), d = 8.6 - t * (1.75 - 1.05 * w), [x, z] = polar(a, d); r.push([x, base(x, z) - 0.01 * t, z]); } rows.push(r); } k.grid("w-ground", rows.reverse(), { lm: 9, noCast: true }); }
}
/** Once the camera's shapes are made: the stone is drawn by itself (rock.ts), its piece only keeps its place in the light map. */
export function hideRock() { if (piece) piece.o = { ...piece.o, gone: true }; }
/** Once all of it stands: its numbers go (14 MB; another west, after the card has lost everything, fetches them again). */
export function forgetRock() { rock = piece = kit = null; }
/** Water, vines, birds, signs: what moves or is drawn its own way. */
export async function cenoteLife(h: WestHost, look: Look, pause: () => Promise<unknown> = async () => 0): Promise<Life> {
  const g = new THREE.Group(); if (!rock || !piece || !kit) return { group: g };
  await pause(); const water = new Water(h.renderer, h.tier, h.sun), mats = materials(look); await pause();
  const R = rock, making = rockMeshes(kit, piece, R, mats("w-kaan"), 2048); let q = making.next(); while (!q.done) { await pause(); q = making.next(); } g.add(q.value, water.mesh, boards(h.tier)); await pause();
  const alive = makeAlive(h.tier); await pause(); const swim = new Swim(water, h.renderer, h.tier === "pc"); g.add(alive.group); return { group: g, bathe: (hero, dt, p, f, s, c, px) => swim.step(hero, dt, p, f, s, c, px), film: (...a) => swim.film(...a), grow: (B, r) => growWild(B, r, R), update(dt, cam, me) { POOL.uPT.value += dt; void cam; let top: THREE.Object3D = g; while (top.parent) top = top.parent; const near = Math.hypot(me.x - CEN.x, me.z - CEN.z); if ((top as THREE.Scene).isScene) water.look(top, near, alive.hide, still()); alive.update(dt, me, water); }, dispose() { swim.dispose(); water.dispose(); alive.dispose(); } };
}
/** (for the tools' pictures: all six sides of the mirror at once) */
const still = () => !!(globalThis as { STILL?: boolean }).STILL;
