import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { watch } from "../src/game/real/shaders/warm";
import { atOnce, before, bits, heavy, pictures, Unwanted } from "../src/game/real/turns";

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
  it("one thing that takes the card long in each picture, while pictures are being shown", async () => {
    let pictures = 0; const at: number[] = [], raf = globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame = ((f: FrameRequestCallback) => setTimeout(() => { pictures++; before(); f(performance.now()); }, 5)) as unknown as typeof requestAnimationFrame;
    try {
      function* five() { for (let i = 0; i < 5; i++) { at.push(pictures); heavy(); yield; } }
      for (let i = 0; i < 40; i++) before(); /* (pictures came quickly so far) */ await bits(five()); expect(new Set(at).size).toBe(5); // (each in a picture of its own)
      at.length = 0; atOnce(five()); expect(new Set(at).size).toBe(1); // (nobody sees it: in one go)
      let quick = 0; const from = pictures; before(); await bits((function* () { for (let i = 0; i < 200; i++) { quick++; yield; } })()); expect(quick).toBe(200); expect(pictures - from).toBeLessThan(3); // (what is quick for the card doesn't wait)
      globalThis.requestAnimationFrame = ((f: FrameRequestCallback) => setTimeout(() => { pictures++; before(); f(performance.now()); }, 60)) as unknown as typeof requestAnimationFrame;
      function* many(n: number) { for (let i = 0; i < n; i++) { heavy(); yield; } } before(); await bits(many(20)); const p0 = pictures; await bits(many(12)); expect(pictures - p0).toBeLessThan(7); // (few pictures a second: more of them for each)
    } finally { globalThis.requestAnimationFrame = raf; }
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
