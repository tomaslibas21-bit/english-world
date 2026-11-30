import { afterEach, describe, expect, it, vi } from "vitest";
import type { ConvUI, Settings } from "../src/state/store";
import { useTranscriptScroll } from "../src/ui/conversationScroll";

const hooks = vi.hoisted(() => ({ effect: undefined as (() => (() => void) | undefined) | undefined }));
vi.mock("react", async (load) => ({
  ...await load<typeof import("react")>(),
  useRef: (value: unknown) => ({ current: value }),
  useLayoutEffect: (effect: typeof hooks.effect) => { hooks.effect = effect; },
}));

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  vi.unstubAllGlobals();
});

function mount(height = 152, landscape = false, turnHeight = 357.75) {
  const layout = { panelTop: 311, turnOffset: 285.078125, turnHeight };
  const panel = {
    querySelector: () => null, hasAttribute: () => false,
  };
  const attributes = new Map<string, string>();
  const styles = new Map<string, string>();
  const transcript = {
    clientHeight: height, clientTop: 0, scrollHeight: 1000, scrollTop: 0, parentElement: panel,
    style: {
      getPropertyValue: (name: string) => styles.get(name) ?? "",
      setProperty: (name: string, value: string) => styles.set(name, value),
      removeProperty: (name: string) => styles.delete(name),
    },
    getAttribute: (name: string) => attributes.get(name) ?? null,
    hasAttribute: (name: string) => attributes.has(name),
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
    toggleAttribute: (name: string, value: boolean) => value ? attributes.set(name, "") : attributes.delete(name),
    addEventListener() {}, removeEventListener() {},
    getBoundingClientRect: () => ({ top: layout.panelTop }),
    querySelectorAll: () => [turn],
    scrollTo: vi.fn(({ top }: ScrollToOptions) => {
      transcript.scrollTop = Math.max(0, Math.min(top!, transcript.scrollHeight - transcript.clientHeight));
    }),
  };
  const turn = {
    previousElementSibling: landscape ? {
      getBoundingClientRect: () => ({ top: layout.panelTop + 200 - transcript.scrollTop, height: 75 }),
    } : null,
    getBoundingClientRect: () => ({
      top: layout.panelTop + layout.turnOffset - transcript.scrollTop,
      height: layout.turnHeight,
    }),
  };
  if (landscape) {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
    Object.defineProperty(transcript, "scrollHeight", { get: () =>
      Math.ceil(layout.turnOffset + layout.turnHeight + 8 + Number.parseFloat(styles.get("--transcript-tail-space") || "0") + 10) });
  }
  const frames = new Map<number, FrameRequestCallback>();
  let serial = 0, resized!: () => void;
  const observe = vi.fn(), disconnect = vi.fn();
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++serial, callback);
    return serial;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { resized = callback; }
    observe = observe;
    disconnect = disconnect;
  });
  vi.stubGlobal("MutationObserver", class { observe() {} disconnect() {} });
  const conv = {
    run: 1, introOpen: false, note: null, reveal: {}, phase: "npc",
    transcript: [{ id: 1, who: "npc" }],
  } as ConvUI;
  const settings = { lt: true, ipa: true, ltNatural: false, textSize: 1 } as Settings;
  useTranscriptScroll({ current: transcript as unknown as HTMLDivElement }, conv, settings);
  const cleanup = hooks.effect!()!;
  cleanups.push(cleanup);
  return {
    layout, panel, transcript, frames, observe, disconnect, cleanup,
    resize: () => resized(),
    frame: () => {
      const pending = [...frames.entries()];
      frames.clear();
      for (const [, callback] of pending) callback(0);
    },
  };
}

describe("conversation scroll after layout", () => {
  it("reanchors one frame after the panel grows and moves upward after a turn arrives", () => {
    const scene = mount();
    expect(scene.transcript.scrollTop).toBe(285);
    scene.frame();

    scene.transcript.clientHeight = 250;
    scene.resize();
    // Finish the split's layout before the scheduled measurement, including a browser scroll clamp.
    scene.transcript.clientHeight = 374;
    scene.layout.panelTop = 293;
    scene.transcript.scrollTop = 119;
    expect(scene.transcript.scrollTop).toBe(119);
    scene.frame();

    expect(scene.transcript.scrollTop).toBe(269);
    const top = scene.layout.turnOffset - scene.transcript.scrollTop;
    expect(top).toBeGreaterThanOrEqual(0);
    expect(top).toBeLessThanOrEqual(Math.min(32, 374 - scene.layout.turnHeight));
    expect(top + scene.layout.turnHeight).toBeLessThanOrEqual(374);
    expect(scene.frames.size).toBe(0);
  });

  it("watches the parent panel and corrects a clamped scroll even when the target is unchanged", () => {
    const scene = mount(374);
    scene.frame();
    expect(scene.observe).toHaveBeenCalledWith(scene.panel);
    expect(scene.transcript.scrollTop).toBe(269);

    scene.transcript.scrollTop = 119;
    scene.resize();
    scene.frame();
    expect(scene.transcript.scrollTop).toBe(269);
  });

  it("coalesces resize notifications, leaves manual scrolling alone, and cancels pending work on cleanup", () => {
    const scene = mount(374);
    scene.frame();
    scene.resize();
    scene.resize();
    scene.resize();
    expect(scene.frames.size).toBe(1);
    scene.frame();
    expect(scene.frames.size).toBe(0);
    expect(scene.transcript.scrollTo).toHaveBeenCalledTimes(1);

    scene.transcript.scrollTop = 340;
    scene.frame();
    expect(scene.transcript.scrollTop).toBe(340);
    scene.resize();
    scene.cleanup();
    scene.frame();
    expect(scene.transcript.scrollTop).toBe(340);
    expect(scene.disconnect).toHaveBeenCalledOnce();
  });

  it("landscape starts at the newest label when a previous bubble cannot fit", () => {
    const scene = mount(274, true, 209.375);
    scene.frame();
    expect(scene.transcript.scrollTop).toBe(285);
    expect(scene.layout.turnOffset - scene.transcript.scrollTop).toBeLessThan(1);
  });

  it("landscape shows the entire previous bubble when both messages fit", () => {
    const scene = mount(274, true, 120);
    scene.frame();
    expect(scene.transcript.scrollTop).toBe(200);
    expect(scene.layout.turnOffset + scene.layout.turnHeight - scene.transcript.scrollTop).toBeLessThan(274);
  });
});
