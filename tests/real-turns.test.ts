import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { watch } from "../src/game/real/shaders/warm";
import { before, bits, pictures, Unwanted } from "../src/game/real/turns";

describe("work between pictures", () => {
  it("releases the learner and everything they carry on each move", () => {
    const learner = new THREE.Group(), hand = new THREE.Group();
    learner.add(hand);
    const add = vi.spyOn(hand, "addEventListener"), remove = vi.spyOn(hand, "removeEventListener");
    for (let i = 0; i < 260; i++) {
      const room = new THREE.Scene();
      const stop = watch({} as THREE.WebGLRenderer, false, room, room, new THREE.Camera());
      room.add(learner);
      if (i % 2) learner.removeFromParent();
      stop();
    }
    expect(add.mock.calls.length).toBeGreaterThanOrEqual(260);
    expect(remove.mock.calls.length).toBe(add.mock.calls.length);
    for (const [type, fn] of add.mock.calls) expect(hand.hasEventListener(type, fn)).toBe(false);
  });
  it("a bad stroke rejects its own promise and leaves the next picture free", async () => {
    vi.useFakeTimers();
    try {
      before();
      const bad = pictures((function* () { throw Error("stroke"); })());
      const good = pictures((function* () { yield; })());
      expect(() => before()).not.toThrow();
      await expect(bad).rejects.toThrow("stroke");
      await good;
      vi.advanceTimersByTime(300);
      expect(vi.getTimerCount()).toBe(0);
    } finally { vi.useRealTimers(); }
  });
  it("closes a generator paused in a try block", async () => {
    const released = vi.fn();
    let cancelled = false;
    function* build() { try { cancelled = true; yield; } finally { released(); } }
    await expect(bits(build(), () => cancelled)).rejects.toBeInstanceOf(Unwanted);
    expect(released).toHaveBeenCalledOnce();
  });
  it("does not start a stroke after the scene has gone", async () => {
    before();
    const seen = vi.fn();
    const done = pictures((function* () { seen(); })(), () => true);
    before();
    await expect(done).rejects.toBeInstanceOf(Unwanted);
    expect(seen).not.toHaveBeenCalled();
  });
});
