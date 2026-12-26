import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { restBones } from "../src/game/real/bones";

describe("bones that carry nothing are not looked at", () => {
  const person = () => { const g = new THREE.Group(), root = new THREE.Bone(), arm = new THREE.Bone(), hand = new THREE.Bone(); root.add(arm); arm.add(hand); g.add(root); return { g, root, hand }; };
  it("passes an empty skeleton over, and looks at it again once a cup is in its hand", () => {
    const world = new THREE.Scene(), { g, root, hand } = person(), cup = new THREE.Mesh(); world.add(g); restBones(world);
    expect(root.visible).toBe(false); hand.add(cup); expect(root.visible).toBe(true); hand.remove(cup); expect(root.visible).toBe(false);
  });
  it("leaves a skeleton alone that holds something from the start, and still moves the others", () => {
    const world = new THREE.Scene(), a = person(), b = person(); a.hand.add(new THREE.Mesh()); world.add(a.g, b.g); restBones(world); expect(a.root.visible).toBe(true);
    b.root.position.x = 3; world.updateMatrixWorld(); expect(b.hand.getWorldPosition(new THREE.Vector3()).x).toBe(3);
  });
  it("sees a thing hung on a thing in the hand", () => { const world = new THREE.Scene(), { g, root, hand } = person(), bag = new THREE.Group(); world.add(g); restBones(world); bag.add(new THREE.Mesh()); hand.add(bag); expect(root.visible).toBe(true); });
});
