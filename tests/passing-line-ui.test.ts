import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PassingLine } from "../src/game/life/passingLine";
import { PassingLineClose, PassingLinePin, PassingLineTap } from "../src/ui/PassingLineTap";
import { ReactBubble, watchReactionBubble } from "../src/ui/ReactBubble";
import { L } from "../src/ui/i18n";
import { useStreet } from "../src/game/street/StreetLife";
import StreetBubbles from "../src/ui/street/StreetBubbles";
import { StreetLight } from "../src/ui/street/StreetLight";

// Read current external state for static rendering and direct button-event checks.
vi.mock("react", async (load) => {
  const actual = await load<typeof import("react")>();
  return { ...actual, useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot() };
});
vi.mock("../src/game/street/StreetLife", async (load) => {
  const actual = await load<typeof import("../src/game/street/StreetLife")>();
  type State = ReturnType<typeof actual.useStreet.getState>;
  return { ...actual, useStreet: Object.assign((select: (state: State) => unknown) => select(actual.useStreet.getState()), actual.useStreet) };
});

// Exercise the component's layout and RAF loop without a browser. Sizes include the border, just as
// getBoundingClientRect does; pinning adds the two 44 px actions, 6 px gap and 8 px padding/border.
function reactionLayout(width: number, height: number) {
  const rect = (left: number, top: number, width: number, height: number) =>
    ({ left, right: left + width, top, bottom: top + height, width, height });
  const touch = Math.min(width, height) < 600;
  const bottom = touch ? height - 158 : height;
  const cards = [rect(8, 8, Math.min(270, width - 120), 48), rect(width - 102, 14, 88, 88)];
  let prompt: ReturnType<typeof rect> | null = null;
  const hud = {
    classList: { contains: () => touch },
    querySelector: () => prompt && { getBoundingClientRect: () => prompt },
    querySelectorAll: (selector: string) => (selector.includes(".joy") ? [rect(18, bottom, 140, 140)] : cards)
      .map((bounds) => ({ getBoundingClientRect: () => bounds })),
  };
  const size = { width: 220, height: 52 };
  let anchor = { x: width / 2, y: height / 2, opacity: 1 };
  const attributes = new Set<string>();
  const style = { transform: "", visibility: "", opacity: "", setProperty: vi.fn() };
  const box = () => {
    const [x, y] = style.transform.match(/-?[\d.]+/g)?.map(Number) ?? [0, 0];
    return rect(x, y, size.width, size.height);
  };
  const el = { closest: () => hud, style, getBoundingClientRect: box,
    toggleAttribute: (name: string, on: boolean) => on ? attributes.add(name) : attributes.delete(name) };
  let notifyResize = () => {};
  const observe = vi.fn(), disconnect = vi.fn();
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { notifyResize = callback; }
    observe = observe;
    disconnect = disconnect;
  });
  const frames = new Map<number, FrameRequestCallback>();
  let frameId = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frames.set(++frameId, callback); return frameId; });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.stubGlobal("document", { documentElement: { clientWidth: width, clientHeight: height } });
  const stop = watchReactionBubble(el as unknown as HTMLDivElement, () => anchor);
  return { el, box, size, cards, bottom, attributes, frames, observe, disconnect, stop,
    resize: () => notifyResize(),
    prompt: (left: number, top: number, width: number, height: number) => { prompt = rect(left, top, width, height); },
    project: (x: number, y: number) => { anchor = { x, y, opacity: 1 }; },
    step: () => { for (const [id, callback] of [...frames]) if (frames.delete(id)) callback(0); },
  };
}

describe("reaction bubble placement", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([[390, 844], [390, 664], [844, 390], [1280, 800]])(
    "clamps the translated, pinned box and tail in one frame at %i×%i", (width, height) => {
      const layout = reactionLayout(width, height);
      try {
        Object.assign(layout.size, { width: 260, height: 102 });
        layout.project(width + 100, height + 100);
        layout.step();
        const box = layout.box();
        expect(layout.el.style.visibility).toBe("visible");
        expect(box.right).toBeCloseTo(width - 12, 5);
        expect(box.bottom + 7).toBeCloseTo(layout.bottom - 12, 5);
        for (const card of layout.cards) {
          expect(box.right <= card.left || box.left >= card.right || box.bottom + 7 <= card.top || box.top >= card.bottom).toBe(true);
        }
      } finally { layout.stop(); }
    });

  it("re-places a resized box before paint without waiting for another virtual frame", () => {
    const layout = reactionLayout(390, 844);
    try {
      layout.project(490, 944);
      layout.step();
      Object.assign(layout.size, { width: 260, height: 130 });
      layout.resize();
      expect(layout.box().right).toBeCloseTo(378, 5);
      expect(layout.box().bottom + 7).toBeCloseTo(layout.bottom - 12, 5);
      expect(layout.frames.size).toBe(1);
      expect(layout.observe).toHaveBeenCalledWith(layout.el, { box: "border-box" });
    } finally { layout.stop(); }
    expect(layout.frames.size).toBe(0);
    expect(layout.disconnect).toHaveBeenCalledOnce();
  });

  it.each([[-12.44, 500.2], [402, 400], [195, -1], [195, 665]])(
    "keeps an off-screen speaker's pinned bubble readable without a misleading tail (%i, %i)", (x, y) => {
      const layout = reactionLayout(390, 664);
      try {
        Object.assign(layout.size, { width: 260, height: 102 });
        layout.project(x, y);
        layout.step();
        expect(layout.el.style.visibility).toBe("visible");
        expect(layout.attributes.has("data-tail-hidden")).toBe(true);
        expect(layout.box().left).toBeGreaterThanOrEqual(12);
        expect(layout.box().right).toBeLessThanOrEqual(378);
        layout.project(195, 400);
        layout.step();
        expect(layout.attributes.has("data-tail-hidden")).toBe(false);
        expect(layout.el.style.setProperty).toHaveBeenLastCalledWith("--tail", `${195 - layout.box().left}px`);
      } finally { layout.stop(); }
    });

  it("places the tail above the bubble when the speaker is under a top HUD card", () => {
    const layout = reactionLayout(390, 664);
    try {
      Object.assign(layout.size, { width: 260, height: 102 });
      layout.project(100, 48);
      layout.step();
      expect(layout.el.style.visibility).toBe("visible");
      expect(layout.attributes.has("data-below")).toBe(true);
      expect(layout.box().top - 7).toBeGreaterThanOrEqual(layout.cards[0].bottom + 12);
      expect(layout.box().bottom).toBeLessThanOrEqual(layout.bottom - 12);
    } finally { layout.stop(); }
  });

  it("keeps the bubble and tail above an overlapping desktop prompt", () => {
    const layout = reactionLayout(1280, 800);
    try {
      Object.assign(layout.size, { width: 260, height: 105.5 });
      layout.prompt(1000, 700, 240, 60);
      layout.project(1380, 900);
      layout.step();
      expect(layout.box().right).toBeCloseTo(1268, 5);
      expect(layout.box().bottom + 7).toBeCloseTo(688, 5);
    } finally { layout.stop(); }
  });

  it("still moves to another column when the final box would overlap the HUD", () => {
    const layout = reactionLayout(844, 390);
    try {
      Object.assign(layout.size, { width: 260, height: 150 });
      layout.project(944, 490);
      layout.step();
      const box = layout.box();
      expect(layout.el.style.visibility).toBe("visible");
      expect(box.right).toBeLessThan(832);
      expect(box.bottom + 7).toBeCloseTo(layout.bottom - 12, 5);
      for (const card of layout.cards) {
        expect(box.right <= card.left || box.left >= card.right || box.bottom + 7 <= card.top || box.top >= card.bottom).toBe(true);
      }
    } finally { layout.stop(); }
  });
});

describe("passing-line controls", () => {
  it("shows a decorative text-sized pushpin only while pinned", () => {
    const line = new PassingLine("Hey!", "Labas!", 0);
    const render = () => renderToStaticMarkup(createElement(PassingLinePin, { line }));
    expect(render()).toBe("");
    line.tap();
    const markup = render();
    expect(markup).toContain('class="ui-icon passing-line-pin"');
    expect(markup).toContain('width="15" height="15"');
    expect(markup).toContain('aria-hidden="true"');
    line.dismiss();
    expect(render()).toBe("");
  });

  it("shows the separate, labelled close action only while pinned", () => {
    const line = new PassingLine("Hey!", "Labas!", 0);
    const render = () => renderToStaticMarkup(createElement(PassingLineClose, { line, onDismiss() {} }));
    expect(render()).toBe("");
    line.tap();
    const markup = render();
    expect(markup).toContain('data-passing-close="true"');
    expect(markup).toContain(`aria-label="${L("Uždaryti")}"`);
    expect(markup).toContain(`title="${L("Uždaryti")}"`);
    expect(markup).toContain('width="16"');
    line.dismiss();
    expect(render()).toBe("");
  });

  it("keeps the second body tap and the close action as independent dismissal paths", () => {
    const line = new PassingLine("Hey!", "Labas!", 0);
    const onTap = vi.fn();
    const body = PassingLineTap({ line, className: "body", onTap });
    body.props.onClick();
    expect(onTap).toHaveBeenLastCalledWith("pin");
    expect(line.pinned).toBe(true);
    body.props.onClick();
    expect(onTap).toHaveBeenLastCalledWith("dismiss");
    expect(line.dismissed).toBe(true);

    const pinned = new PassingLine("Hey!", "Labas!", 0);
    pinned.tap();
    const onDismiss = vi.fn(), stopPropagation = vi.fn();
    const close = PassingLineClose({ line: pinned, onDismiss })!;
    close.props.onClick({ stopPropagation });
    expect(stopPropagation).toHaveBeenCalledOnce();
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(pinned.dismissed).toBe(true);
  });

  it("renders the reaction's controls without nesting buttons", () => {
    const passing = new PassingLine("Hey!", "Labas!", 0);
    const line = { id: 1, kind: "bump" as const, text: "Hey!", lt: "Labas!", speaker: "walker:1", passing };
    const render = () => renderToStaticMarkup(createElement(ReactBubble, { line }));
    expect(render()).not.toContain("data-passing-close");
    expect(render()).not.toContain("passing-line-pin");
    passing.tap();
    const markup = render();
    expect(markup).toContain('data-passing-pinned="true"');
    expect(markup).toContain("data-phrase-save");
    expect(markup).toContain("data-passing-close");
    expect(markup).toMatch(/passing-line-first-row[^>]*><svg[^>]*passing-line-pin/);
    expect(markup).toContain('class="street-tr"');
    expect(markup).toContain('class="ipa"');
    // Body, LT and IPA toggles, save, and close.
    expect(markup.match(/<button /g)).toHaveLength(5);
    expect(markup).toContain(`>${L("LT")}</button>`);
    expect(markup).toContain(">IPA</button>");
    expect(markup).not.toMatch(/<button\b[^>]*>(?:(?!<\/button>).)*<button\b/s);
    expect(passing.pinned).toBe(true);
    expect(passing.dismissed).toBe(false);
  });

  it.each(["street", "light"] as const)("shows the pushpin before the first row in %s chatter", (mode) => {
    const before = useStreet.getState();
    const passing = new PassingLine("Hey!", "Labas!", 0);
    const line = { key: "test", sentence: { en: "Hey!", nat: "Labas!", say: "Hey!", units: [] }, voice: "voice", gender: "f" as const };
    try {
      useStreet.setState({ moment: null, bubble: mode === "street" ? {
        key: 1, id: "test", line, anchor: null, translated: false, passing, translate() {},
      } : null, lightChatter: mode === "light" ? {
        key: 1, lines: [line], passing: [passing], play() {}, dismiss() {},
      } : null });
      const render = () => renderToStaticMarkup(createElement(mode === "street" ? StreetBubbles : StreetLight));
      expect(render()).not.toContain("passing-line-pin");
      passing.tap();
      const markup = render();
      expect(markup).toMatch(/passing-line-first-row[^>]*><svg[^>]*passing-line-pin/);
      expect(markup.match(/class="ui-icon passing-line-pin"/g)).toHaveLength(1);
      expect(markup).toContain("data-phrase-save");
      expect(markup).toContain("data-passing-close");
      expect(passing.pinned).toBe(true);
    } finally {
      useStreet.setState(before);
    }
  });
});
