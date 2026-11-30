import { Vector3 } from "three";
import type { LedgeAudit, LedgeSource, Ledges, Piece } from "../../src/game/ledges";
import { ledgeExclusion, STEP } from "../../src/game/ledges";
import { followsTerrain, Hop } from "../../src/game/movement";
import type { Colliders } from "../../src/game/world/util";

const RADIUS = 0.38;
const SPEED = 7.4;
const directions = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);
type Floor = (x: number, z: number) => number;

/** Drive the same collider resolver and Hop used by Game, from a clear spot beside the top. */
export function jumpBeside(col: Colliders, ledges: Ledges, piece: Piece, floor: Floor, dt: number, standingAt?: (piece: Piece, x: number, z: number) => boolean, speed = SPEED) {
  const p = new Vector3(), hop = new Hop();
  let attempts = 0, buried = 0, occupied = 0, launchOutOfRange = 0, launchObstructed = 0;
  const stats = () => ({ attempts, buried, occupied, launchOutOfRange, launchObstructed });
  for (const fx of [0.5, 0.2, 0.8]) for (const fz of [0.5, 0.2, 0.8]) {
    const x = piece.minX + fx * (piece.maxX - piece.minX), z = piece.minZ + fz * (piece.maxZ - piece.minZ);
    if (floor(x, z) >= piece.top - 0.001) { buried++; continue; }
    const support = ledges.supportPiece(x, z, piece.top, true);
    if (!support || Math.abs(support.top - piece.top) > 0.001) { occupied++; continue; }
    p.set(x, piece.top, z);
    col.resolve(p, RADIUS, true);
    ledges.resolve(p, RADIUS, piece.top, true);
    if (Math.hypot(p.x - x, p.z - z) > 0.02) { occupied++; continue; }
    for (const [dx, dz] of directions) for (const gap of [0.42, 0.68, 1.05, 1.55, 2.1]) {
      const edge = Math.min(dx > 1e-8 ? (piece.maxX - x) / dx : dx < -1e-8 ? (piece.minX - x) / dx : Infinity,
        dz > 1e-8 ? (piece.maxZ - z) / dz : dz < -1e-8 ? (piece.minZ - z) / dz : Infinity);
      const x0 = x + dx * (edge + gap), z0 = z + dz * (edge + gap);
      const terrain = floor(x0, z0);
      const start = Math.max(terrain, ledges.support(x0, z0, piece.top - STEP, true));
      if (piece.top - start > Hop.TOP + 1e-5 || piece.top <= start) { launchOutOfRange++; continue; }
      p.set(x0, start, z0);
      col.resolve(p, RADIUS, true);
      ledges.resolve(p, RADIUS, start, false);
      if (Math.hypot(p.x - x0, p.z - z0) > 0.02) { launchObstructed++; continue; }
      // The direct path must be open at the apex. A fence completely encircling the target
      // or a taller neighbor can rule out this launch point even when the height is in range.
      if (!ledges.clear(x0, z0, x, z, start + Hop.TOP, RADIUS)) { launchObstructed++; continue; }
      attempts++;
      for (const presses of [1, 2, 3]) for (const delay of [0, 0.18]) {
        const reach = presses === 1 ? Hop.PEAK : presses === 2 ? Hop.PEAK + Hop.FLIP_LIFT : Hop.TOP;
        if (piece.top > start + reach + 1e-5) continue;
        p.set(x0, start, z0);
        hop.land(start);
        hop.start();
        for (let tap = 1; tap < presses; tap++) hop.flip();
        for (let frame = 0; frame < 2.0 / dt; frame++) {
          const dist = Math.hypot(x - p.x, z - p.z);
          if (dist > 0.001 && frame * dt >= delay) {
            const step = Math.min(1, speed * dt / dist);
            p.x += (x - p.x) * step;
            p.z += (z - p.z) * step;
          }
          const feet = hop.clearance(dt);
          col.resolve(p, RADIUS, true);
          ledges.resolve(p, RADIUS, feet, hop.air);
          hop.update(dt, Math.max(floor(p.x, p.z), ledges.support(p.x, p.z, feet, hop.air)));
          if (!hop.air) {
            const support = ledges.supportPiece(p.x, p.z, hop.y, true);
            if (support && Math.abs(hop.y - piece.top) < 0.04
              && p.x >= piece.minX - 0.08 && p.x <= piece.maxX + 0.08
              && p.z >= piece.minZ - 0.08 && p.z <= piece.maxZ + 0.08
              && (!standingAt || standingAt(support, p.x, p.z))) return { landed: true, ...stats() };
            break;
          }
        }
      }
    }
  }
  return { landed: false, ...stats() };
}

/** A fixed approach with a specific jump tier, followed by a walk back to the starting floor. */
export function crossLedge(col: Colliders, ledges: Ledges, floor: Floor, from: [number, number],
  target: [number, number], presses: number, dt: number) {
  const p = new Vector3(from[0], 0, from[1]), before = p.clone(), hop = new Hop();
  const start = floor(p.x, p.z);
  hop.land(start);
  hop.start();
  for (let press = 1; press < presses; press++) hop.flip();
  const move = ([x, z]: [number, number]) => {
    before.copy(p);
    const distance = Math.hypot(x - p.x, z - p.z);
    if (distance > 0.001) {
      const step = Math.min(1, SPEED * dt / distance);
      p.x += (x - p.x) * step;
      p.z += (z - p.z) * step;
    }
    const feet = hop.clearance(dt);
    col.resolve(p, RADIUS, true);
    ledges.resolve(p, RADIUS, feet, hop.air);
    const terrain = floor(p.x, p.z), surface = ledges.supportPiece(p.x, p.z, feet, hop.air);
    const ground = Math.max(terrain, surface?.top ?? -Infinity);
    hop.update(dt, ground, ground === terrain && !hop.air && hop.ground - terrain > Hop.WALK_DROP
      && followsTerrain(floor, before, p, hop.ground, terrain));
  };
  let peak = hop.y;
  for (let frame = 0; frame < 1.5 / dt && hop.air; frame++) {
    move(target);
    peak = Math.max(peak, hop.y);
  }
  const landed = hop.y, landing = [p.x, p.z] as const;
  let fell = false;
  for (let frame = 0; frame < 1.5 / dt; frame++) {
    move(from);
    fell ||= hop.air;
  }
  return { start, peak, landed, landing, fell, returned: hop.y };
}

function contains(area: Piece, x: number, z: number, margin = 0) {
  return x >= area.minX - margin && x <= area.maxX + margin && z >= area.minZ - margin && z <= area.maxZ + margin;
}

export class LandingAudit implements LedgeAudit {
  private sources = new Map<LedgeSource, { surfaces: Piece[]; pieces: Piece[]; reason?: string }>();

  private record(source: LedgeSource) {
    let entry = this.sources.get(source);
    if (!entry) this.sources.set(source, entry = { surfaces: [], pieces: [] });
    return entry;
  }

  surface(source: LedgeSource, area: Piece) { this.record(source).surfaces.push(area); }
  piece(source: LedgeSource, piece: Piece) { this.record(source).pieces.push(piece); }
  excluded(source: LedgeSource, reason: string) { this.record(source).reason = reason; }

  check(col: Colliders, ledges: Ledges, floor: Floor, speed = SPEED) {
    const colliders = [...col.boxes, ...col.circles, ...col.roofs];
    const report = { colliders: colliders.length + col.orientedBoxes.length,
      excluded: {} as Record<string, number>, landed: 0, levels: 0, decks: 0, failures: [] as string[] };
    const exclude = (reason: string, count = 1) => { report.excluded[reason] = (report.excluded[reason] ?? 0) + count; };
    const live = new Set(ledges.pieces);
    if (col.orientedBoxes.length) exclude("oriented ad stands", col.orientedBoxes.length);
    for (const c of colliders) {
      const denial = ledgeExclusion(c as { tag?: string; npc?: string });
      if (denial) { exclude(denial); continue; }
      const box = "r" in c ? { minX: c.x - c.r, maxX: c.x + c.r, minZ: c.z - c.r, maxZ: c.z + c.r } : c;
      const label = `${((box.minX + box.maxX) / 2).toFixed(2)},${((box.minZ + box.maxZ) / 2).toFixed(2)} ${"tag" in c ? c.tag ?? "prop" : "roof"}`;
      const entry = this.sources.get(c);
      if (!entry?.surfaces.length) {
        if (entry?.reason) exclude(entry.reason); else report.failures.push(`${label}: no geometry observation or exclusion`);
        continue;
      }
      const pieces = entry.pieces.filter(p => !p.wall && live.has(p));
      const coverage = new Set<Piece>();
      for (const area of entry.surfaces) {
        const x = (area.minX + area.maxX) / 2, z = (area.minZ + area.maxZ) / 2;
        const matches = pieces.filter(p => Math.abs(p.top - area.top) < 0.041 && contains(p, x, z));
        if (!matches.length) {
          report.failures.push(`${label}: source surface missing at ${x.toFixed(3)},${z.toFixed(3)}, y=${area.top.toFixed(3)} (piece heights ${pieces.filter(p => contains(p, x, z)).map(p => p.top.toFixed(3)).join(", ") || "none"})`);
          break;
        }
        matches.forEach(piece => coverage.add(piece));
      }
      if (!coverage.size) continue;
      // The candidate heights come from the geometry above. Adjacent cells on one gently sloped
      // surface can differ by a few cm. Each noticeably different level needs its own jump.
      const levels: Piece[][] = [];
      for (const piece of [...coverage].sort((a, b) => b.top - a.top)) {
        const level = levels.at(-1);
        if (level && level[0].top - piece.top < 0.10) level.push(piece);
        else levels.push([piece]);
      }
      let landed = false;
      for (const level of levels) {
        const standingAt = (actual: Piece, x: number, z: number) => level.some(p =>
          Math.abs(p.top - actual.top) < 0.041 && contains(p, x, z, 0.08));
        // Start with the fullest part of the level, then try the narrower and lower cells.
        level.sort((a, b) => (b.maxX - b.minX) * (b.maxZ - b.minZ) - (a.maxX - a.minX) * (a.maxZ - a.minZ));
        const results = [];
        let both = false;
        for (const piece of level) {
          const coarse = jumpBeside(col, ledges, piece, floor, 1 / 30, standingAt, speed);
          results.push(coarse);
          if (coarse.landed && jumpBeside(col, ledges, piece, floor, 1 / 60, standingAt, speed).landed) { both = true; break; }
        }
        if (both) { landed = true; report.levels++; }
        else if (results.some(r => r.attempts)) report.failures.push(`${label}: jump failed at y=${level[0].top.toFixed(3)}`);
        else if (results.every(r => r.buried === 9)) exclude("surface at or below terrain");
        else if (results.every(r => !r.launchObstructed && !r.launchOutOfRange)) exclude("standing space is occupied");
        else if (results.some(r => r.launchObstructed)) exclude("sampled launch path blocked by neighboring geometry");
        else exclude("sampled launch heights outside jump range");
      }
      if (landed && entry.surfaces[0].deck) report.decks++;
      else if (landed) report.landed++;
    }
    return report;
  }
}
