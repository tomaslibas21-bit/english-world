import { Vector3 } from "three";
import type { Ledges, Piece } from "../../src/game/ledges";
import { ledgeExclusion, STEP } from "../../src/game/ledges";
import { Hop } from "../../src/game/movement";
import type { Colliders } from "../../src/game/world/util";

const RADIUS = 0.38;
const SPEED = 7.4;
const directions = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);
type Floor = (x: number, z: number) => number;

/** Drive the same collider resolver and Hop used by Game, from a clear spot beside the top. */
export function jumpBeside(col: Colliders, ledges: Ledges, piece: Piece, floor: Floor, dt: number) {
  const p = new Vector3(), hop = new Hop();
  let attempts = 0;
  for (const fx of [0.5, 0.2, 0.8]) for (const fz of [0.5, 0.2, 0.8]) {
    const x = piece.minX + fx * (piece.maxX - piece.minX), z = piece.minZ + fz * (piece.maxZ - piece.minZ);
    if (floor(x, z) >= piece.top || ledges.support(x, z, piece.top, true) !== piece.top) continue;
    p.set(x, piece.top, z);
    col.resolve(p, RADIUS, true);
    ledges.resolve(p, RADIUS, piece.top, true);
    if (Math.hypot(p.x - x, p.z - z) > 0.02) continue;
    for (const [dx, dz] of directions) for (const gap of [0.42, 0.68, 1.05, 1.55, 2.1]) {
      const edge = Math.min(dx > 1e-8 ? (piece.maxX - x) / dx : dx < -1e-8 ? (piece.minX - x) / dx : Infinity,
        dz > 1e-8 ? (piece.maxZ - z) / dz : dz < -1e-8 ? (piece.minZ - z) / dz : Infinity);
      const x0 = x + dx * (edge + gap), z0 = z + dz * (edge + gap);
      const terrain = floor(x0, z0);
      const start = Math.max(terrain, ledges.support(x0, z0, piece.top - STEP, true));
      if (piece.top - start > Hop.TOP + 1e-5 || piece.top <= start) continue;
      p.set(x0, start, z0);
      col.resolve(p, RADIUS, true);
      ledges.resolve(p, RADIUS, start, false);
      if (Math.hypot(p.x - x0, p.z - z0) > 0.02) continue;
      // The direct path must be open at the apex. A fence completely encircling the target
      // or a taller neighbor can rule out this launch point even when the height is in range.
      if (!ledges.clear(x0, z0, x, z, start + Hop.TOP, RADIUS)) continue;
      attempts++;
      for (const presses of [1, 2, 3]) {
        const reach = presses === 1 ? Hop.PEAK : presses === 2 ? Hop.PEAK + Hop.FLIP_LIFT : Hop.TOP;
        if (piece.top > start + reach + 1e-5) continue;
        p.set(x0, start, z0);
        hop.land(start);
        hop.start();
        for (let tap = 1; tap < presses; tap++) hop.flip();
        for (let frame = 0; frame < 2.0 / dt; frame++) {
          const dist = Math.hypot(x - p.x, z - p.z);
          if (dist > 0.001) {
            const step = Math.min(1, SPEED * dt / dist);
            p.x += (x - p.x) * step;
            p.z += (z - p.z) * step;
          }
          const feet = hop.clearance(dt);
          col.resolve(p, RADIUS, true);
          ledges.resolve(p, RADIUS, feet, hop.air);
          hop.update(dt, Math.max(floor(p.x, p.z), ledges.support(p.x, p.z, feet, hop.air)));
          if (!hop.air) {
            if (Math.abs(hop.y - piece.top) < 0.04 && p.x >= piece.minX - 0.08 && p.x <= piece.maxX + 0.08
              && p.z >= piece.minZ - 0.08 && p.z <= piece.maxZ + 0.08) return { landed: true, attempts };
            break;
          }
        }
      }
    }
  }
  return { landed: false, attempts };
}

export function auditLandings(col: Colliders, ledges: Ledges, floor: Floor) {
  const tops = ledges.pieces.filter((p) => !p.wall && Number.isFinite(p.top));
  const colliders = [...col.boxes, ...col.circles];
  const report = { colliders: colliders.length + col.orientedBoxes.length, denied: col.orientedBoxes.length,
    noFooting: 0, beyondApproach: 0, landed: 0, decks: 0, failures: [] as string[] };
  for (const c of colliders) {
    if (ledgeExclusion(c)) { report.denied++; continue; }
    const box = "r" in c ? { minX: c.x - c.r, maxX: c.x + c.r, minZ: c.z - c.r, maxZ: c.z + c.r } : c;
    const pieces = c.split ? tops.filter((p) => !p.deck && p.minX < box.maxX && p.maxX > box.minX
      && p.minZ < box.maxZ && p.maxZ > box.minZ && (!("top" in c) || c.top === undefined || c.top === p.top)) : [];
    if (!pieces.length) { report.noFooting++; continue; }
    const label = `${((box.minX + box.maxX) / 2).toFixed(2)},${((box.minZ + box.maxZ) / 2).toFixed(2)} ${c.tag ?? "prop"}`;
    const ranked = pieces.sort((a, b) => b.top - a.top);
    let attempts = 0;
    const landed = ranked.some((p) => {
      const coarse = jumpBeside(col, ledges, p, floor, 1 / 30);
      attempts += coarse.attempts;
      return coarse.landed && jumpBeside(col, ledges, p, floor, 1 / 60).landed;
    });
    if (landed) report.landed++;
    else if (attempts === 0) report.beyondApproach++;
    else report.failures.push(label);
  }
  for (const roof of col.roofs) {
    const pieces = tops.filter((p) => p.deck && p.minX < roof.maxX && p.maxX > roof.minX && p.minZ < roof.maxZ && p.maxZ > roof.minZ);
    if (pieces.some((p) => jumpBeside(col, ledges, p, floor, 1 / 30).landed && jumpBeside(col, ledges, p, floor, 1 / 60).landed)) report.decks++;
    else if (pieces.some((p) => p.top <= floor((p.minX + p.maxX) / 2, (p.minZ + p.maxZ) / 2) + Hop.TOP)) {
      report.failures.push(`roof at ${roof.minX},${roof.minZ}`);
    }
  }
  return report;
}
