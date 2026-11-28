import { afterEach, describe, expect, it, vi } from "vitest";
import { PassingLine } from "../src/game/life/passingLine";
import { ReactBubble } from "../src/ui/ReactBubble";
import { placeMeasuredBubble } from "../src/ui/bubbleSize";
import { createBubblePlacement } from "../src/ui/street/bubblePlacement";

const hooks = vi.hoisted(() => ({
  element: null as unknown,
  effect: undefined as (() => (() => void)) | undefined,
  anchor: { x: 0, y: 0, opacity: 1 },
}));

// Exercise the component's layout effect and RAF/resize callbacks without a browser renderer.
vi.mock("react", async (load) => ({
  ...await load<typeof import("react")>(),
  useRef: () => ({ current: hooks.element }),
  useMemo: (compute: () => unknown) => compute(),
  useLayoutEffect: (effect: () => () => void) => { hooks.effect = effect; },
  useSyncExternalStore: (_subscribe: unknown, snapshot: () => unknown) => snapshot(),
}));
vi.mock("../src/game/gameRef", () => ({ game: { reactPosition: () => hooks.anchor } }));

afterEach(() => { vi.unstubAllGlobals(); });

function mount(width: number, height: number, touch: boolean, blockers: DOMRect[] = []) {
  const bottom = touch ? height - 180 : height;
  let size = { width: 208.25, height: 80.5 };
  let nextSize: typeof size | undefined;
  let transform = "", below = false;
  const style = { visibility: "", opacity: "", setProperty: vi.fn() };
  Object.defineProperty(style, "transform", {
    set(value: string) {
      transform = value;
      if (nextSize) { size = nextSize; nextSize = undefined; }
    },
  });
  const hud = {
    classList: { contains: () => touch },
    querySelectorAll: (selector: string) => selector.startsWith(".joy")
      ? [{ getBoundingClientRect: () => ({ width: 140, height: 140, top: bottom }) }]
      : blockers.map((rect) => ({ getBoundingClientRect: () => rect })),
  };
  const element = {
    closest: () => hud, style,
    getBoundingClientRect: () => ({ ...size } as DOMRect),
    toggleAttribute: (_name: string, value: boolean) => { below = value; },
  };
  const frames = new Map<number, FrameRequestCallback>();
  let frameId = 0, resized!: () => void;
  const disconnect = vi.fn(), observe = vi.fn();
  vi.stubGlobal("document", { documentElement: { clientWidth: width, clientHeight: height } });
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => { frames.set(++frameId, frame); return frameId; });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { resized = callback; }
    observe = observe;
    disconnect = disconnect;
  });
  hooks.element = element;
  hooks.anchor = { x: width + 100, y: height + 100, opacity: 1 };
  const passing = new PassingLine("Wait till the cars stop!", "Palauk, kol mašinos sustos!", 0);
  passing.tap();
  ReactBubble({ line: { id: 1, kind: "honk", text: passing.text, lt: passing.translation, speaker: "traffic:0", passing } });
  const cleanup = hooks.effect!();
  const bounds = () => {
    const [x, y] = transform.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
    return { x, y, width: size.width, height: size.height, right: x + size.width, bottom: y + size.height, below };
  };
  return {
    bottom, bounds, observe, disconnect, cleanup,
    resizeDuringPlacement: (value: typeof size) => { nextSize = value; },
    resize: (value: typeof size) => { size = value; resized(); },
    frame: () => {
      const [id, callback] = frames.entries().next().value!;
      frames.delete(id);
      callback(0);
    },
  };
}

describe("reaction bubble placement", () => {
  it("keeps the right-hand lane when its preferred HUD gap is 3 px short", () => {
    const hud = { left: 700, right: 830, top: 12, bottom: 82, width: 130, height: 70 } as DOMRect;
    const bubble = mount(844, 390, true, [hud]);
    try {
      bubble.resize({ width: 259.375, height: 100 });
      const box = bubble.bounds();
      expect(box.right).toBeCloseTo(844 - 12, 5);
      expect(box.bottom + 7).toBeCloseTo(bubble.bottom - 12, 5);
      expect(box.y - hud.bottom).toBeCloseTo(9, 5);
      expect(box.y).toBeGreaterThanOrEqual(hud.bottom);
    } finally { bubble.cleanup(); }
  });

  it("moves sideways when the pinned box would overlap the HUD itself", () => {
    const hud = { left: 700, right: 830, top: 12, bottom: 92, width: 130, height: 80 } as DOMRect;
    const bubble = mount(844, 390, true, [hud]);
    try {
      bubble.resize({ width: 259.375, height: 100 });
      const box = bubble.bounds();
      expect(box.right).toBeLessThanOrEqual(hud.left);
      expect(box.bottom + 7).toBeCloseTo(bubble.bottom - 12, 5);
    } finally { bubble.cleanup(); }
  });

  it.each([[1280, 800, false], [390, 844, true], [390, 664, true]] as const)(
    "uses the final pinned border box within one frame at %ix%i",
    (width, height, touch) => {
      const bubble = mount(width, height, touch);
      try {
        bubble.resizeDuringPlacement({ width: 259.375, height: 123.625 });
        bubble.frame();
        expect(bubble.bounds().right).toBeCloseTo(width - 12, 5);
        expect(bubble.bounds().bottom + 7).toBeCloseTo(bubble.bottom - 12, 5);

        // A late font/content resize repositions immediately, with no further virtual RAF.
        bubble.resize({ width: 247.125, height: 151.25 });
        expect(bubble.bounds().right).toBeCloseTo(width - 12, 5);
        expect(bubble.bounds().bottom + 7).toBeCloseTo(bubble.bottom - 12, 5);
        expect(bubble.observe).toHaveBeenCalledExactlyOnceWith(hooks.element, { box: "border-box" });
      } finally { bubble.cleanup(); }
      expect(bubble.disconnect).toHaveBeenCalledOnce();
    },
  );

  it("keeps a resized bubble and its upper tail below the expanded task card", () => {
    const card = { left: 12, right: 280, top: 12, bottom: 160, width: 268, height: 148 } as DOMRect;
    const bubble = mount(390, 664, true, [card]);
    try {
      hooks.anchor = { x: 150, y: 152, opacity: 1 };
      bubble.resize({ width: 259.375, height: 123.625 });
      const box = bubble.bounds();
      expect(box.below).toBe(true);
      expect(box.y - 7).toBeGreaterThanOrEqual(card.bottom + 12);
      expect(box.right).toBeLessThanOrEqual(378);
      expect(box.bottom).toBeLessThanOrEqual(bubble.bottom - 12);
    } finally { bubble.cleanup(); }
  });

  it("also settles street placement and tail limits against the final box", () => {
    const placement = createBubblePlacement(0);
    let size = { width: 190.5, height: 60.25 };
    let result: ReturnType<typeof placement.place>;
    const element = { getBoundingClientRect: () => ({ ...size } as DOMRect) };
    placeMeasuredBubble(element, ({ width, height }) => {
      result = placement.place(490, 764, width, height, 390, 664, 0);
      size = { width: 245.375, height: 123.625 };
    });
    expect(result!.x + size.width).toBeCloseTo(382, 5);
    expect(result!.y + size.height).toBeCloseTo(656, 5);
    expect(result!.tail.x).toBeLessThanOrEqual(size.width);
    expect(result!.tail.y).toBeLessThanOrEqual(size.height);
  });
});
