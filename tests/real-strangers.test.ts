// Whoever comes up to the learner in the street is seen in the realistic look too: one of its townspeople stands exactly where the game has its own figure (src/game/real/town/strangers.ts), and the game
// lets nobody come where that look has a trunk, a car or a wall. (The same file in both towns' projects.)
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { Strangers, type Street } from "../src/game/real/town/strangers";
import type { Folk, One, Spot } from "../src/game/real/folk";
import type { Stranger } from "../src/game/street/world";
import type { StreetCast } from "../src/game/street/types";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
function scene(more: Partial<Street> = {}) {
  const made: { s: Spot; o: One }[] = [], group = new THREE.Group(), shade = new THREE.Group(), people: { x: number; z: number }[] = [], cam = new THREE.PerspectiveCamera(); cam.position.set(0, 1.6, 0);
  const folk = { people, add: (s: Spot) => { const o = { s, x: s.x, z: s.z, rot: s.rot, v: 0, heed: null } as unknown as One; made.push({ s, o }); return o; } } as unknown as Folk;
  const street = new Strangers(folk, { tier: "pc", group, shade, floor: () => 0.15, eye: () => cam, ground: { floor: () => 0.15, room: () => 0.5, resolve: () => {} }, view: () => null, cars: () => 1, ...more });
  return { made, group, shade, street, people, cam, step: (here: Stranger[], n = 1) => { for (let i = 0; i < n; i++) { street.update(here, { x: 0, z: 0 }); for (const { s, o } of made) s.led!(o, 1 / 30); } } };
}
function person(key: string, more: Partial<StreetCast> = {}, x = 4, z = -3): Stranger {
  const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = 0.4;
  return { person: { root }, key, cast: { id: "a", gender: "m", age: "adult", role: "", voice: "v", ...more } as StreetCast, look: { skin: "#d9a47e", hair: { style: "short", color: "#e8e4dc" }, top: "#3d5a80", bottom: "#222222" } as Stranger["look"], things: new THREE.Group() };
}

describe("people who speak to one in the street, in the realistic look", () => {
  it("stand where the game has them, look at the learner, and are gone when they have left", () => {
    const { made, street, step } = scene(), singer = person("r_trovador:Don Chucho", { prop: "guitar", age: "old" });
    step([singer], 3); expect(made).toHaveLength(1); const { s, o } = made[0];
    expect([o.x, o.z]).toEqual([4, -3]); expect(s.play).toBe("guitar"); expect(o.heed).toEqual({ voice: 0 });
    singer.person.root.position.x = 5; step([singer], 60); expect(o.x).toBeCloseTo(5, 1);
    step([], 2); expect(o.x).toBeGreaterThan(1000); expect(o.heed).toBeNull();
    step([person("r_trovador:Don Chucho", { prop: "guitar", age: "old" }, 1, 2)], 2); expect(made).toHaveLength(1); expect([o.x, o.z]).toEqual([1, 2]); street.dispose();
  });
  it("are men and women as the words say, carry what the game gives them, and only the old have white hair", () => {
    const { made, step } = scene(), women = new Set(["itzel", "ana", "lucy", "ines", "pili", "sophie", "tona", "maggie"]);
    step([person("a", { prop: "flowers" }), person("b", { age: "old" }), person("c", { prop: "wallet" }), person("d", { prop: "shoeshine_box", propKind: "newspaper" })]);
    expect(made[0].s.busy).toEqual({ do: "flowers" }); expect(made[2].s.busy).toEqual({ do: "free" }); expect(made[3].s.busy).toEqual({ do: "paper" });
    expect(made[0].s.wear!.hair).not.toBe("#e8e4dc"); expect(made[1].s.wear!.hair).toBe("#e8e4dc");
    const all = scene(), cast = (["m", "f"] as const).flatMap((gender) => (["kid", "teen", "young", "adult", "old"] as const).flatMap((age) => ["x", "y", "z", "w"].map((k) => person(gender + age + k, { gender, age })))); all.step(cast);
    all.made.forEach(({ s }, i) => expect(women.has(s.who), `${cast[i].key} ${s.who}`).toBe(cast[i].cast.gender === "f"));
  });
  it("what lies about them is shown on this town's ground with its shade, and goes with them", () => {
    const { group, shade, step } = scene(), p = person("a", { prop: "glove" }), glove = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true })), own = glove.material;
    p.things.add(glove); step([p]); expect(p.things.parent).toBe(group); expect(p.things.position.y).toBe(0.15); expect(glove.material).not.toBe(own); expect(shade.children).toHaveLength(1); expect(shade.children[0].visible).toBe(true);
    const hand = new THREE.Group(); hand.add(glove); step([p]); expect(shade.children[0].visible).toBe(false);
    p.things.removeFromParent(); step([]); expect(shade.children).toHaveLength(0);
  });
  it("nobody comes where they would stand behind a trunk or a car, in a wall or in somebody else", () => {
    const at = V(0, 0, 6); expect(scene().street.whole(at, 1.75)).toBe(1);
    // (a trunk beside the line to the middle of them hides a shoulder)
    const trunk = { between: (a: THREE.Vector3, b: THREE.Vector3) => { const t = (3 - a.z) / (b.z - a.z), x = a.x + (b.x - a.x) * t; return t > 0 && t < 1 && Math.abs(x - 0.2) < 0.08; }, way: () => 1 };
    const wood = scene({ view: () => trunk }); expect(wood.street.clear(wood.cam.position, V(0, 1.6, 6))).toBe(true); expect(wood.street.whole(at, 1.75)).toBe(0);
    expect(scene({ cars: () => 0.6 }).street.whole(at, 1.75)).toBe(0); expect(scene({ ground: { floor: () => 0.15, room: () => 0.5, resolve: (p) => { p.x += 0.6; } } }).street.whole(at, 1.75)).toBe(0);
    const crowd = scene(); crowd.people.push({ x: 0.3, z: 3 }); expect(crowd.street.whole(at, 1.75)).toBe(0);
    // (a low bin beside the line leaves them there, but another place is better)
    const bin = { between: () => false, way: (p: number[], q: number[]) => { const t = (5 - p[2]) / (q[2] - p[2]), x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; return x > 0.2 && y < 1 ? 0.8 : 1; } };
    const part = scene({ view: () => bin }).street.whole(at, 1.75); expect(part).toBeGreaterThan(0); expect(part).toBeLessThan(1);
    const tight = scene({ ground: { floor: (x) => (x > 5 ? null : 0.15), room: () => 0.3, resolve: () => {} } }).street; expect(tight.room(at, 0.55)).toBe(false); expect(tight.room(at, 0.22)).toBe(true); expect(tight.room(V(6, 0, 0), 0.22)).toBe(false);
  });
  it("without a picture of this look the game goes by its own", () => {
    const off = scene({ eye: () => null }); expect(off.street.eye()).toBeNull(); const on = scene(); expect(on.street.eye()).toBe(on.cam); on.street.dispose(); expect(on.street.eye()).toBeNull();
  });
});
