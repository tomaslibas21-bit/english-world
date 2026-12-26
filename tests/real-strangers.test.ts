// Whoever comes up to the learner in the street is seen in the realistic look too: one of its townspeople stands exactly where the game has its own figure (src/game/real/town/strangers.ts).
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { Strangers } from "../src/game/real/town/strangers";
import type { Folk, One, Spot } from "../src/game/real/folk";
import type { Stranger } from "../src/game/street/world";
import type { StreetCast } from "../src/game/street/types";

function scene() {
  const made: { s: Spot; o: One }[] = [], group = new THREE.Group(), shade = new THREE.Group();
  const folk = { add: (s: Spot) => { const o = { s, x: s.x, z: s.z, rot: s.rot, v: 0, heed: null } as unknown as One; made.push({ s, o }); return o; } } as unknown as Folk;
  const street = new Strangers(folk, { tier: "pc", group, shade, floor: () => 0.15 });
  return { made, group, shade, street, step: (here: Stranger[], n = 1) => { for (let i = 0; i < n; i++) { street.update(here, { x: 0, z: 0 }); for (const { s, o } of made) s.led!(o, 1 / 30); } } };
}
function person(name: string, more: Partial<StreetCast> = {}, x = 4, z = -3): Stranger {
  const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = 0.4;
  return { person: { root }, key: name, cast: { id: "a", gender: "m", age: "adult", role: "", voice: "v", ...more } as StreetCast, look: { skin: "#d9a47e", hair: { style: "short", color: "#e8e4dc" }, top: "#3d5a80", bottom: "#222222" } as Stranger["look"], things: new THREE.Group() };
}

describe("people who speak to one in the street, in the realistic look", () => {
  it("stand where the game has them, look at the learner, and are gone when they have left", () => {
    const { made, street, step } = scene(), eli = person("Eli", { prop: "guitar", age: "young" });
    step([eli], 3); expect(made).toHaveLength(1); const { s, o } = made[0];
    expect([o.x, o.z]).toEqual([4, -3]); expect(s.play).toBe("guitar"); expect(o.heed).toEqual({ voice: 0 });
    eli.person.root.position.x = 5; step([eli], 60); expect(o.x).toBeCloseTo(5, 1);
    step([], 2); expect(o.x).toBeGreaterThan(1000); expect(o.heed).toBeNull();
    step([person("Eli", { prop: "guitar", age: "young" }, 1, 2)], 2); expect(made).toHaveLength(1); expect([o.x, o.z]).toEqual([1, 2]); street.dispose();
  });
  it("carry what the game gives them, and only the old have white hair", () => {
    const { made, step } = scene(); step([person("a", { prop: "flowers" }), person("b", { age: "old" }), person("c", { prop: "wallet" })]);
    expect(made[0].s.busy).toEqual({ do: "flowers" }); expect(made[2].s.busy).toEqual({ do: "free" });
    expect(made[0].s.wear!.hair).not.toBe("#e8e4dc"); expect(made[1].s.wear!.hair).toBe("#e8e4dc");
  });
  it("what lies about them is shown on this town's ground with its shade, and goes with them", () => {
    const { group, shade, step } = scene(), p = person("a", { prop: "glove" }), glove = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true })), own = glove.material;
    p.things.add(glove); step([p]); expect(p.things.parent).toBe(group); expect(p.things.position.y).toBe(0.15); expect(glove.material).not.toBe(own); expect(shade.children).toHaveLength(1); expect(shade.children[0].visible).toBe(true);
    const hand = new THREE.Group(); hand.add(glove); step([p]); expect(shade.children[0].visible).toBe(false);
    p.things.removeFromParent(); step([]); expect(shade.children).toHaveLength(0);
  });
});
