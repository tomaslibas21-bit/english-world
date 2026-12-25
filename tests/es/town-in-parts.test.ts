import { createHash } from "node:crypto";
import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { townCanvasDocument } from "../../tools/town-canvas-stub";
import { Ambient } from "../../src/game/ambient";
import type { NavGrid } from "../../src/game/nav";
import { DECKS, FLOORS, POOLS } from "../../src/game/water";
import { buildTown, townInParts, type Town } from "../../src/game/world/town";
import { townWalkerPlaces, townWalkingNav } from "../../src/game/world/walkerPlaces";

const sum = (a: ArrayBufferView | string) => createHash("sha1").update(typeof a === "string" ? a : new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest("hex").slice(0, 12);
/** Everything the game asks its town for, and every shape in it, without three.js's own running numbers. */
function facts(t: Town) {
  const seen = new Set<unknown>(), plain = function (this: Record<string, unknown>, k: string): unknown {
    const v = this[k]; /* (as it is, before three.js turns it into a text of its own) */ if (typeof v === "function") return undefined; if (v instanceof THREE.Object3D) return `<${v.name || v.type}>`; if (v instanceof THREE.BufferGeometry || v instanceof THREE.Material || v instanceof THREE.Texture) return `<${v.type}>`;
    if (ArrayBuffer.isView(v)) return sum(v); if (v instanceof Map) return [...v]; if (v instanceof Set) return [...v]; if (v && typeof v === "object" && !Array.isArray(v)) { if (seen.has(v)) return "<again>"; seen.add(v); } return v;
  }, say = (v: unknown) => { seen.clear(); return JSON.stringify(v, plain); };
  const shapes: string[] = []; t.group.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; shapes.push([o.type, o.name, o.visible, o.position.toArray().map((x) => x.toFixed(6)), o.quaternion.toArray().map((x) => x.toFixed(6)), g ? Object.entries(g.attributes).map(([k, a]) => `${k} ${a.count} ${sum(a.array)}`) : "", g?.index ? sum(g.index.array) : ""].join("|")); });
  return { walls: say(t.colliders), doors: say(t.doors), photos: say(t.photoSpots), seats: say(t.seats), portals: say(t.portals), cars: say(t.parkedCars.fleet.cars.map((c) => c.spot)), taxi: say(t.parkedCars.taxi), signs: [...t.roadSigns.keys()], floors: say([FLOORS, DECKS, POOLS]), shapes };
}

// (the realistic look makes the game's own town and its passers-by behind the title page, a bit at a time: real/early.ts, townSlot.ts)
describe("the town made a bit at a time", () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it("has the same walls, doors, places and shapes as the one made at once", { timeout: 60_000 }, async () => {
    vi.stubGlobal("document", townCanvasDocument()); vi.stubGlobal("HTMLCanvasElement", class {});
    const how = { movableParking: true, finalParking: true }, whole = facts(buildTown(how)), w = townInParts(how); let n = 0, q = w.next();
    while (!q.done) { n++; if (n % 7 === 0) await new Promise((ok) => setTimeout(ok, 0)); q = w.next(); }
    expect(n).toBeGreaterThan(30); const parts = facts(q.value); for (const k of Object.keys(whole) as (keyof typeof whole)[]) expect(parts[k], k).toEqual(whole[k]);
    expect(whole.doors.length).toBeGreaterThan(500); expect(whole.shapes.length).toBeGreaterThan(50);
  });
  it("has the same passers-by, who stand in its walls only once the game takes them", { timeout: 60_000 }, async () => {
    vi.stubGlobal("document", townCanvasDocument()); vi.stubGlobal("HTMLCanvasElement", class {});
    const how = { movableParking: true, finalParking: true }, who = (a: Ambient, nav: NavGrid, t: Town) => ({
      people: a["walkers"].map((w) => [w.kind, w.female, JSON.stringify(w.look), w.ch.root.position.toArray(), w.ch.root.rotation.y, w.heading, w.lastTarget, w.speed, w.wait, !!w.dog, w.dog?.root.position.toArray(), !!w.chat, w.ch.root.children.length]),
      cars: a.traffic.map((c) => [c.kind, c.model, c.x, c.lane, c.dir, c.max]), chats: a["chats"].length, blocked: sum(nav.blocked), walls: t.colliders.circles.map((c) => [c.x, c.z, c.r]),
    });
    for (const quality of ["high", "low"] as const) {
      const a = buildTown(how), na = townWalkingNav(a.colliders), whole = who(new Ambient(na, townWalkerPlaces(a.doors), quality, a.seats, a.colliders, true), na, a);
      const b = buildTown(how), nb = townWalkingNav(b.colliders), before = b.colliders.circles.length, later = new Ambient(nb, townWalkerPlaces(b.doors), quality, b.seats, b.colliders, true, true);
      let n = 0; for (const w = later.come(quality, b.seats, true); !w.next().done;) if (++n % 5 === 0) await new Promise((ok) => setTimeout(ok, 0)); expect(n).toBeGreaterThan(8);
      expect(b.colliders.circles.length, "nobody in the walls yet").toBe(before); later.settle(); expect(who(later, nb, b), quality).toEqual(whole); later.settle(); expect(b.colliders.circles.length).toBe(whole.walls.length); expect(whole.walls.length).toBeGreaterThan(before);
    }
  });
});
