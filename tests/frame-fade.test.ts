import { describe, expect, it, vi } from "vitest";
import { FrameFade } from "../src/game/kit/frameFade";

describe("frame fade", () => {
  it("keeps the default opaque swap and hold", () => {
    let opacity = 0;
    const fade = new FrameFade((value) => { opacity = value; });
    const swap = vi.fn(() => expect(opacity).toBe(1));
    fade.start(swap);
    fade.update(0.15);
    expect(opacity).toBe(0.5);
    expect(swap).not.toHaveBeenCalled();
    fade.update(0.15);
    fade.update(0.1);
    expect(opacity).toBe(1);
    fade.update(0.4);
    expect(swap).toHaveBeenCalledOnce();
    expect(opacity).toBe(0);
    expect(fade.active).toBe(false);
  });

  it("supports a short translucent swap without an opaque frame, even across a slow frame", () => {
    const frames: number[] = [];
    const fade = new FrameFade((value) => frames.push(value));
    const swap = vi.fn(() => expect(frames.at(-1)).toBe(0.88));
    fade.start(swap, 0, { ramp: 0.12, peak: 0.88 });
    fade.update(0.05);
    expect(swap).not.toHaveBeenCalled();
    fade.update(0.1);
    fade.update(0.1);
    expect(swap).toHaveBeenCalledOnce();
    expect(Math.max(...frames)).toBe(0.88);
    expect(frames.at(-1)).toBe(0);
    expect(fade.active).toBe(false);
  });
});
