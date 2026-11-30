import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { GatewayView } from "../src/game/gatewayView";

const gate = { x: 0, z: 0, halfWidth: 1 };

describe("gateway view", () => {
  it("reaches the shoulder before the wall and fits the lens under the lintel", () => {
    const view = new GatewayView();
    view.update(1 / 60, new Vector3(6, 0, 0), gate, true);
    expect(view.weight).toBe(0);
    view.update(1 / 60, new Vector3(3, 0, 0), gate, true);
    expect(view.weight).toBeGreaterThan(0);
    view.update(1 / 60, new Vector3(1, 0, 0), gate, true);
    expect(view.weight).toBe(1);
    view.update(1 / 60, new Vector3(-2.5, 0, 0), gate, true);
    expect(view.position.x).toBe(0);
    expect(view.position.y).toBeLessThan(2.5);
    expect(Math.abs(view.position.z)).toBeLessThan(gate.halfWidth);
  });

  it("holds when the walker pauses, then eases out in 350 ms", () => {
    const view = new GatewayView();
    view.update(1 / 60, new Vector3(0, 0, 0), gate, true);
    view.update(0.35, new Vector3(-1, 0, 0), gate, false);
    expect(view.weight).toBe(1);
    const clear = new Vector3(-5, 0, 0);
    view.update(0.175, clear, gate, true);
    expect(view.weight).toBeCloseTo(0.5);
    view.update(0.175, clear, gate, true);
    expect(view.weight).toBe(0);
  });

  it("leaves unrelated walking alone and clears immediately on manual look", () => {
    const view = new GatewayView();
    view.update(1 / 60, new Vector3(0, 0, 1.4), gate, true);
    expect(view.weight).toBe(0);
    view.update(1 / 60, new Vector3(0, 0, 0), gate, false);
    expect(view.weight).toBe(0);
    view.update(1 / 60, new Vector3(0, 0, 0), gate, true);
    view.update(0, new Vector3(0, 0, 0), undefined, false);
    expect(view.weight).toBe(0);
  });
});
