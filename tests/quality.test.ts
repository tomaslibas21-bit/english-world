import { afterEach, describe, expect, it, vi } from "vitest";
import { isPhoneDevice, reducedMotion, richFx, TOUCH_ONLY_QUERY } from "../src/game/quality";

function device({ touch = false, width = 1280, height = 800, coarse = false, reduce = false } = {}) {
  vi.stubGlobal("window", {
    navigator: { maxTouchPoints: touch ? 5 : 0 },
    screen: { width, height },
    innerWidth: width,
    matchMedia: (query: string) => ({ matches: query === TOUCH_ONLY_QUERY ? coarse : reduce }),
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("mini-game effects quality", () => {
  it("allows rich effects on desktop and respects a live reduced-motion preference", () => {
    device();
    expect(richFx()).toBe(true);
    expect(reducedMotion()).toBe(false);
    device({ reduce: true });
    expect(reducedMotion()).toBe(true);
    expect(richFx()).toBe(false);
  });

  it("identifies phones in either orientation and also keeps touch-only tablets lean", () => {
    for (const [width, height] of [[390, 844], [844, 390]]) {
      device({ touch: true, width, height });
      expect(isPhoneDevice()).toBe(true);
      expect(richFx()).toBe(false);
    }
    device({ touch: true, coarse: true });
    expect(isPhoneDevice()).toBe(false);
    expect(richFx()).toBe(false);
    device({ touch: true });
    expect(richFx()).toBe(true);
  });

  it("is safe outside the browser", () => {
    vi.stubGlobal("window", undefined);
    expect(richFx()).toBe(false);
    expect(reducedMotion()).toBe(false);
  });
});
