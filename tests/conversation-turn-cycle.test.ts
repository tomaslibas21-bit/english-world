import { afterEach, describe, expect, it, vi } from "vitest";
import type { ConvUI, Settings, TranscriptLine } from "../src/state/store";
import { usePartnerTurnSpace } from "../src/ui/conversationSplit";
import { useTranscriptScroll } from "../src/ui/conversationScroll";
import { useConversationRows } from "../src/ui/conversationRows";

type Effect = { setup(): (() => void) | undefined; deps: unknown[]; cleanup?: () => void };
const hooks = vi.hoisted(() => ({ cursor: 0, slots: [] as unknown[], pending: [] as number[] }));
vi.mock("react", async (load) => ({
  ...await load<typeof import("react")>(),
  useRef: (value: unknown) => {
    const index = hooks.cursor++;
    return hooks.slots[index] ??= { current: value };
  },
  useLayoutEffect: (setup: Effect["setup"], deps: unknown[]) => {
    const index = hooks.cursor++;
    const previous = hooks.slots[index] as Effect | undefined;
    if (previous && deps.every((value, i) => Object.is(value, previous.deps[i]))) return;
    hooks.slots[index] = { setup, deps, cleanup: previous?.cleanup };
    hooks.pending.push(index);
  },
}));

class Styles {
  values = new Map<string, string>();
  left = "";
  top = "";
  width = "";
  getPropertyValue(name: string) { return this.values.get(name) ?? ""; }
  setProperty(name: string, value: string) { this.values.set(name, value); }
  removeProperty(name: string) { this.values.delete(name); }
}

class Box {
  style = new Styles();
  attributes = new Map<string, string>();
  hidden = true;
  listeners = new Map<string, Set<EventListener>>();
  parentElement: Box | null = null;
  scrollTop = 0;
  clientTop = 0;
  clientLeft = 0;
  clientWidth = 360;
  height = 0;
  offset = 0;
  kind = "";
  classList = { contains: (name: string) => this.kind === `.${name}` };
  word = "";
  firstChild?: { textContent: string };
  children: Box[] = [];
  rect = () => ({ top: 0, height: this.height, bottom: this.height });
  getBoundingClientRect() { return { left: 0, width: this.clientWidth, ...this.rect() }; }
  getClientRects() { return [this.rect()]; }
  get clientHeight() { return this.getBoundingClientRect().height; }
  setAttribute(name: string, value = "") { this.attributes.set(name, value); }
  getAttribute(name: string) { return this.attributes.get(name) ?? null; }
  toggleAttribute(name: string, force: boolean) { if (force) this.setAttribute(name); else this.removeAttribute(name); }
  removeAttribute(name: string) { this.attributes.delete(name); }
  hasAttribute(name: string) { return this.attributes.has(name); }
  addEventListener(name: string, listener: EventListener) {
    if (!this.listeners.has(name)) this.listeners.set(name, new Set());
    this.listeners.get(name)!.add(listener);
  }
  removeEventListener(name: string, listener: EventListener) { this.listeners.get(name)?.delete(listener); }
  fire(name: string, target: Box = this) {
    for (const listener of [...this.listeners.get(name) ?? []]) listener({ target, stopPropagation() {} } as unknown as Event);
  }
  dispatchEvent(event: Event) {
    for (const listener of [...this.listeners.get(event.type) ?? []]) listener(event);
    return true;
  }
  scrollTo({ top }: ScrollToOptions) { this.scrollTop = top ?? 0; }
  focus() {}
  matches(selector: string) {
    const button = ["button", ".yt-read-switch", ".rp-btn", ".play"].includes(this.kind);
    return selector.split(",").some((part) => part.trim() === this.kind || part.trim() === "button" && button);
  }
  closest(selector: string): Box | null {
    if (this.matches(selector)) return this;
    return this.parentElement?.closest(selector) ?? null;
  }
  querySelector(selector: string): Box | null {
    return selector === ".en" && this.word ? Object.assign(new Box(), { firstChild: { textContent: this.word } }) : null;
  }
  querySelectorAll(selector: string) {
    if (selector === ".bubble-content .il > .u") return this.children.flatMap((child) => child.children.filter((row) => row.kind === "unit"));
    if (selector.startsWith(".msg .meta")) return this.children.flatMap((child) => child.children.filter((row) => row.kind === "meta"));
    if (selector === ":scope > .msg") return this.children;
    return this.children.filter((child) => child.kind === ".msg.npc");
  }
}

const disposals: (() => void)[] = [];
afterEach(() => {
  for (const dispose of disposals.splice(0)) dispose();
  hooks.slots = [];
  hooks.pending = [];
  hooks.cursor = 0;
  vi.unstubAllGlobals();
});

function scene(viewportHeight = 844, finalSentenceHeight = 0) {
  const visualViewport = new Box();
  const baseTop = viewportHeight <= 700 ? viewportHeight * 0.2 : 211;
  const root = new Box(), panel = new Box(), transcript = new Box(), choices = new Box(), answers = new Box();
  const header = new Box(), heading = new Box(), input = new Box(), windowBox = new Box();
  const readingBox = Object.assign(new Box(), { kind: ".transcript-window", parentElement: panel });
  const choicesBox = Object.assign(new Box(), { kind: ".choices-window", parentElement: answers });
  panel.kind = ".convo";
  answers.kind = ".yourturn";
  const switchButton = Object.assign(new Box(), { kind: ".yt-read-switch" });
  const more = Object.assign(new Box(), { kind: ".transcript-more" });
  const footer = Object.assign(new Box(), { kind: ".transcript-footer", height: 46 });
  const bubble = new Box(), body = new Box();
  const tail = Object.assign(new Box(), { height: finalSentenceHeight });
  if (finalSentenceHeight) {
    footer.rect = () => ({ top: 0, height: 46 + (tail.hidden ? 0 : tail.height),
      bottom: 46 + (tail.hidden ? 0 : tail.height) });
    const line = new Box();
    line.querySelectorAll = () => transcript.children.at(-1)!.children.filter((row) => row.kind === "unit");
    body.querySelectorAll = () => [line];
  }
  const currentTurn = () => transcript.children.filter((child) => child.kind === ".msg.npc").at(-1)!.rect();
  bubble.rect = () => {
    const turn = currentTurn();
    return { top: turn.top + 40, bottom: turn.bottom, height: turn.height - 40 };
  };
  body.rect = () => {
    const turn = currentTurn();
    return { top: turn.top + 48, bottom: turn.bottom - 8, height: turn.height - 56 };
  };
  more.parentElement = footer;
  footer.parentElement = bubble;
  body.parentElement = bubble;
  footer.querySelector = (selector) => selector === ".transcript-more" ? more
    : selector === ".transcript-tail" && finalSentenceHeight ? tail : null;
  bubble.querySelector = (selector) => selector === ".bubble-content" ? body : null;
  transcript.querySelector = (selector) => selector === ".transcript-footer" ? footer : null;
  heading.querySelector = (selector) => selector === ".yt-read-switch" ? switchButton : null;
  const replies = [new Box(), new Box(), new Box()];
  for (const [index, reply] of replies.entries()) {
    reply.height = 100;
    reply.offset = 32 + index * 108;
    reply.rect = () => {
      const top = choices.rect().top + reply.offset - choices.scrollTop;
      return { top, height: reply.height, bottom: top + reply.height };
    };
  }
  choices.querySelectorAll = () => replies;
  choices.querySelector = () => replies[0];
  Object.defineProperty(choices, "scrollHeight", { get: () => Math.ceil(replies.at(-1)!.offset + replies.at(-1)!.height + 8) });
  choices.scrollTo = ({ top }: ScrollToOptions) => {
    choices.scrollTop = Math.max(0, Math.min(top ?? 0, (choices as unknown as HTMLElement).scrollHeight - choices.clientHeight));
  };
  header.height = 100;
  heading.height = 57;
  input.height = 67;
  input.rect = () => ({ top: viewportHeight - input.height, height: input.height, bottom: viewportHeight });
  transcript.parentElement = readingBox;
  choices.parentElement = choicesBox;
  readingBox.rect = () => transcript.rect();
  choicesBox.rect = () => choices.rect();
  panel.querySelector = (selector) => ({
    ".yt-scroll": choices, ".yt-bottom": input, ".convo-tools": header, ".yourturn > .yt-title": heading,
  })[selector] ?? null;
  panel.rect = () => {
    const top = panel.hasAttribute("data-reading-turn")
      ? Number.parseFloat(root.style.getPropertyValue("--conversation-reading-top") || String(baseTop)) : baseTop;
    return { top, height: viewportHeight - top, bottom: viewportHeight };
  };
  transcript.rect = () => {
    const top = panel.rect().top + header.height;
    const height = panel.hasAttribute("data-reading-turn")
      ? Number.parseFloat(readingBox.style.getPropertyValue("--partner-turn-height") || "152") : 152;
    return { top, height, bottom: top + height };
  };
  choices.rect = () => {
    const top = transcript.rect().bottom + heading.height + 1;
    const bottom = viewportHeight - input.height;
    return { top, height: bottom - top, bottom };
  };
  const contentHeight = () => {
    const last = transcript.children.at(-1);
    const tail = parseFloat(transcript.style.getPropertyValue("--transcript-tail-space")) || 0;
    return last ? Math.ceil(last.offset + last.height + 8 + tail) : 0;
  };
  const scrollTo = vi.fn(({ top }: ScrollToOptions) => {
    transcript.scrollTop = Math.max(0, Math.min(top!, contentHeight() - transcript.clientHeight));
  });
  Object.assign(transcript, { clientTop: 0, scrollTo });
  Object.defineProperty(transcript, "scrollHeight", { get: contentHeight });
  const append = (id: number, who: "npc" | "you", height: number, offset: number) => {
    const box = new Box();
    box.kind = who === "npc" ? ".msg.npc" : ".msg.you";
    box.height = height;
    box.offset = offset;
    box.rect = () => {
      const top = transcript.rect().top + box.offset - transcript.scrollTop;
      return { top, height: box.height, bottom: top + box.height };
    };
    const count = Math.max(1, Math.ceil((height - 48) / 80));
    const rowHeight = (height - 48 - (count - 1) * 8 - 8) / count;
    for (let i = -1; i < count; i++) {
      const row = new Box();
      row.kind = i < 0 ? "meta" : "unit";
      row.word = i === 0 ? "Hello." : "next";
      row.rect = () => {
        const top = box.rect().top + (i < 0 ? 0 : 48 + i * (rowHeight + 8));
        const rowSize = i < 0 ? 40 : rowHeight;
        return { top, height: rowSize, bottom: top + rowSize };
      };
      box.children.push(row);
    }
    transcript.children.push(box);
    return { id, who } as TranscriptLine;
  };
  let conv = {
    active: true, run: 1, introOpen: false, note: null, reveal: {}, phase: "you", typing: false,
    mic: { status: "off", heard: "" }, transcript: [append(1, "npc", 133.1875, 8)],
  } as ConvUI;
  const settings = { lt: true, ipa: true, ltNatural: false, textSize: 1 } as Settings;
  const frames = new Map<number, FrameRequestCallback>();
  let serial = 0;
  const observers: { callback(): void; watched: Map<Box, number> }[] = [];
  const mutations: { callback(): void; active: boolean }[] = [];
  const portrait = Object.assign(new Box(), { matches: true });
  const sideways = Object.assign(new Box(), { matches: false });
  vi.stubGlobal("Element", Box);
  vi.stubGlobal("document", { documentElement: root });
  vi.stubGlobal("window", {
    visualViewport,
    get innerHeight() { return viewportHeight; },
    matchMedia: (query: string) => query.includes("orientation: portrait") ? portrait : sideways,
    addEventListener: windowBox.addEventListener.bind(windowBox),
    removeEventListener: windowBox.removeEventListener.bind(windowBox),
  });
  vi.stubGlobal("getComputedStyle", (element: Box) => element === panel
    ? { top: String(panel.rect().top), bottom: "0" } : { paddingTop: "8", paddingBottom: "8" });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++serial, callback);
    return serial;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.stubGlobal("ResizeObserver", class {
    entry: typeof observers[number];
    constructor(callback: () => void) {
      this.entry = { callback, watched: new Map() };
      observers.push(this.entry);
    }
    observe(box: Box) { this.entry.watched.set(box, box.clientHeight); }
    unobserve(box: Box) { this.entry.watched.delete(box); }
    disconnect() { this.entry.watched.clear(); }
  });
  vi.stubGlobal("MutationObserver", class {
    entry: typeof mutations[number];
    constructor(callback: () => void) { this.entry = { callback, active: false }; mutations.push(this.entry); }
    observe() { this.entry.active = true; }
    disconnect() { this.entry.active = false; }
  });
  // React's ref object is stable across renders, just as each useRef slot in this simulation is.
  const ref = { current: transcript as unknown as HTMLDivElement };
  const render = (patch: Partial<ConvUI> = {}) => {
    conv = { ...conv, ...patch };
    hooks.cursor = 0;
    hooks.pending = [];
    usePartnerTurnSpace(ref, conv);
    useTranscriptScroll(ref, conv, settings);
    useConversationRows(ref, conv, settings);
    const pending = hooks.pending.map((index) => hooks.slots[index] as Effect);
    for (const effect of pending) effect.cleanup?.();
    for (const effect of pending) effect.cleanup = effect.setup() ?? undefined;
  };
  const settle = () => {
    for (let step = 0; step < 8; step++) {
      let resized = false;
      for (const observer of observers) {
        for (const [box, before] of observer.watched) {
          if (box.clientHeight === before) continue;
          observer.watched.set(box, box.clientHeight);
          resized = true;
          observer.callback();
        }
      }
      if (!frames.size && !resized) return;
      const pending = [...frames.values()];
      frames.clear();
      for (const callback of pending) callback(0);
    }
    throw new Error("Layout did not settle within eight frames");
  };
  const dispose = () => {
    for (const value of hooks.slots) (value as Effect)?.cleanup?.();
  };
  disposals.push(dispose);
  render();
  settle();
  return {
    panel, transcript, answers, choices, heading, switchButton, more, footer, bubble, tail, portrait, sideways, replies, settings, append, render, settle,
    lines: () => conv.transcript,
    resize: (height: number, keyboardOpen: boolean) => {
      viewportHeight = height;
      panel.toggleAttribute("data-keyboard", keyboardOpen);
      visualViewport.fire("resize");
      settle();
    },
    reply: (lateDom: boolean, turnHeight = 209.375) => {
      const line = { id: 3, who: "npc" } as TranscriptLine;
      if (!lateDom) append(3, "npc", turnHeight, 237.515625);
      render({ phase: "npc", transcript: [...conv.transcript, line] });
      if (lateDom) { append(3, "npc", turnHeight, 237.515625); for (const m of mutations) if (m.active) m.callback(); }
      settle();
      render({ phase: "you" });
      settle();
    },
  };
}

describe("learner answer followed by a new partner turn", () => {
  const cases = (["tap", "mic", "typed"] as const).flatMap((path) => [false, true].map((lateDom) => ({ path, lateDom })));
  it.each(cases)("$path reopens and anchors the next turn (later DOM commit=$lateDom)", ({ path, lateDom }) => {
    const view = scene();
    const control = Object.assign(new Box(), { kind: path === "typed" ? "input" : "button" });
    const oldInteraction = [...view.answers.listeners.get("click")!][0];
    if (path === "mic") {
      const height = view.choices.clientHeight;
      const top = view.transcript.scrollTop;
      view.render({ mic: { status: "listening", heard: "" } });
      expect(view.panel.hasAttribute("data-reading-turn")).toBe(true);
      view.render({ mic: { status: "listening", heard: "I'm good, thanks." } });
      expect(view.choices.clientHeight).toBe(height);
      expect(view.transcript.scrollTop).toBe(top);
    } else {
      if (path === "tap") view.answers.fire("click", control);
    }
    if (path === "typed") {
      view.panel.setAttribute("data-keyboard");
      view.render({ typing: true });
    }
    expect(view.panel.hasAttribute("data-reading-turn")).toBe(path !== "tap");

    const answer = view.append(2, "you", 76.328125, 151.1875);
    view.render({ phase: "thinking", transcript: [...view.lines(), answer] });
    view.settle();
    view.reply(lateDom);
    // A delayed event from the previous reply must not release the new partner's reading state.
    oldInteraction({ target: control } as unknown as Event);

    expect(view.panel.hasAttribute("data-reading-turn")).toBe(true);
    expect(view.panel.rect().top).toBe(211);
    expect(view.transcript.clientHeight).toBeGreaterThanOrEqual(136);
    expect(view.choices.clientHeight).toBeGreaterThanOrEqual(path === "typed" ? 170 : 208);
    const top = view.transcript.children.at(-1)!.getBoundingClientRect().top - view.transcript.getBoundingClientRect().top;
    expect(top).toBeGreaterThanOrEqual(0);
    expect(top).toBeLessThanOrEqual(32);
    expect(view.transcript.scrollTop).toBeGreaterThan(200);
  });

  it("resplits and reanchors the new turn after the keyboard closes", () => {
    const view = scene();
    view.render({ typing: true });
    view.resize(440, true);
    const answer = view.append(2, "you", 76, 151);
    view.render({ phase: "thinking", transcript: [...view.lines(), answer] });
    view.reply(true, 300);
    view.transcript.scrollTop = 0;
    view.resize(844, false);
    const turn = view.transcript.children.at(-1)!.rect();
    expect(turn.top).toBeGreaterThanOrEqual(view.transcript.rect().top);
    expect(turn.top).toBeLessThan(view.transcript.rect().bottom);
    expect(view.panel.rect().top).toBe(211);
    expect(view.choices.clientHeight).toBeGreaterThanOrEqual(100);
  });

  it.each([667, 844])("the heading opens a taller reply area at %i and restores the reading position on return", (viewportHeight) => {
    const view = scene(viewportHeight);
    view.reply(false, 357.75);
    const readingHeight = view.transcript.clientHeight;
    const readingTop = view.transcript.scrollTop;
    for (const [index, reply] of view.replies.entries()) {
      reply.height = 240;
      reply.offset = 32 + index * 248;
    }
    view.heading.fire("click", view.switchButton);
    view.settle();
    expect(view.panel.hasAttribute("data-choice-reading")).toBe(true);
    expect(view.switchButton.getAttribute("aria-expanded")).toBe("true");
    expect(view.choices.clientHeight - 16).toBeGreaterThanOrEqual(240);
    expect(view.transcript.clientHeight).toBeGreaterThanOrEqual(44);
    expect(view.transcript.clientHeight).toBeLessThan(readingHeight);
    for (const [index, reply] of view.replies.entries()) {
      reply.height = 100;
      reply.offset = 32 + index * 108;
    }
    view.transcript.fire("click");
    view.settle();
    expect(view.panel.hasAttribute("data-choice-reading")).toBe(false);
    expect(view.transcript.clientHeight).toBe(readingHeight);
    expect(view.transcript.scrollTop).toBe(readingTop);
  });

  it.each([667, 844])("scrolling replies at %i keeps the transcript and choice layout in place", (viewportHeight) => {
    const view = scene(viewportHeight);
    view.reply(false, 357.75);
    const reading = view.transcript.rect();
    const choices = view.choices.rect();
    view.choices.scrollTop = 73;
    view.choices.fire("scroll");
    view.choices.fire("scrollend");
    view.settle();
    expect(view.panel.hasAttribute("data-choice-reading")).toBe(false);
    expect(view.transcript.rect()).toEqual(reading);
    expect(view.choices.rect()).toEqual(choices);
    expect(view.choices.scrollTop).toBe(73);
  });

  it("opens a capped turn in place and keeps its first row anchored", () => {
    const view = scene(667);
    view.reply(false, 357.75);
    expect(view.panel.getBoundingClientRect().top).toBeCloseTo(133.4);
    const readingHeight = view.transcript.clientHeight;
    expect(readingHeight).toBeLessThan(357.75);
    expect(view.footer.hidden).toBe(false);
    view.more.fire("click");
    view.settle();
    expect(view.panel.hasAttribute("data-partner-expanded")).toBe(true);
    expect(view.transcript.clientHeight).toBeGreaterThan(readingHeight);
    expect(view.transcript.children.at(-1)!.rect().top - view.transcript.rect().top).toBeLessThan(1);
    expect(view.footer.hidden).toBe(true);
  });

  it("keeps the choices visible while expanding the first reply and reopening the partner turn", () => {
    const view = scene(667);
    view.reply(false, 357.75);
    const readingHeight = view.transcript.clientHeight;
    const first = view.replies[0].rect(), second = view.replies[1].rect(), choices = view.choices.rect();
    expect(first.top).toBeGreaterThanOrEqual(choices.top);
    expect(choices.bottom - second.top).toBeGreaterThan(30);
    expect(view.choices.hasAttribute("data-complete-rows")).toBe(false);
    view.heading.fire("click", view.switchButton);
    view.settle();
    expect(view.panel.hasAttribute("data-choice-reading")).toBe(true);
    view.more.fire("click");
    view.settle();
    expect(view.panel.hasAttribute("data-choice-reading")).toBe(false);
    expect(view.transcript.clientHeight).toBeGreaterThan(readingHeight);
    expect(view.panel.hasAttribute("data-partner-expanded")).toBe(true);
  });

  it("keeps the last sentence when sideways replies leave no room for an earlier sentence", () => {
    const view = scene(844, 64);
    Object.assign(view.portrait, { matches: false });
    Object.assign(view.sideways, { matches: true });
    view.reply(false, 650);
    view.heading.fire("click", view.switchButton);
    view.settle();
    expect(view.panel.hasAttribute("data-choice-reading")).toBe(true);
    expect(view.footer.hidden).toBe(false);
    expect(view.tail.hidden).toBe(false);
    const footerTop = view.bubble.rect().top + Number.parseFloat(view.footer.style.top);
    expect(footerTop + view.footer.rect().height).toBeLessThanOrEqual(view.transcript.rect().bottom);
  });

  it("keeps the last sentence available while typing in an expanded turn", () => {
    const view = scene(667, 64);
    view.reply(false, 650);
    view.more.fire("click");
    view.settle();
    expect(view.panel.hasAttribute("data-partner-expanded")).toBe(true);
    view.render({ typing: true });
    view.resize(440, true);
    expect(view.footer.hidden).toBe(false);
    expect(view.tail.hidden).toBe(false);
    const footerTop = view.bubble.rect().top + Number.parseFloat(view.footer.style.top);
    expect(footerTop + view.footer.rect().height).toBeLessThanOrEqual(view.transcript.rect().bottom);
    view.more.fire("click");
    view.settle();
    expect(view.footer.hidden).toBe(true);
    expect(view.tail.hidden).toBe(true);
  });

  it("places the reply controls immediately after a fitting partner phrase", () => {
    const view = scene();
    expect(view.panel.hasAttribute("data-short-turn")).toBe(false);
    expect(view.transcript.clientHeight).toBe(Math.ceil(133.1875 + 16));
    expect(view.footer.hidden).toBe(true);
    view.heading.fire("click", view.switchButton);
    view.settle();
    expect(view.panel.hasAttribute("data-short-turn")).toBe(false);
    expect(view.transcript.clientHeight).toBe(Math.ceil(133.1875 + 16));
  });

  it("keeps partially visible options in the native scroll area in both directions", () => {
    const view = scene();
    view.reply(false);
    view.choices.rect = () => ({ top: 500, height: 190, bottom: 690 });
    view.replies[0].offset = 4;
    view.replies[0].height = 110;
    view.replies[1].offset = 122;
    view.choices.scrollTop = 36;
    view.choices.fire("scroll");
    view.choices.fire("scrollend");
    view.settle();
    expect(view.choices.scrollTop).toBe(36);
    expect(view.replies[0].rect().bottom).toBeGreaterThan(view.choices.rect().top);
    expect(view.replies[1].rect().top).toBeLessThan(view.choices.rect().bottom);
    expect(view.choices.hasAttribute("data-complete-rows")).toBe(false);
    view.choices.scrollTop = 0;
    view.choices.fire("scroll");
    view.settle();
    expect(view.replies[0].rect().top - view.choices.rect().top).toBe(4);
  });

  it("the learner heading always opens the first reply instead of collapsing the choices", () => {
    const view = scene();
    view.reply(false);
    view.heading.fire("click", view.switchButton);
    view.settle();
    const height = view.transcript.clientHeight;
    view.choices.scrollTop = 150;
    view.heading.fire("click", view.switchButton);
    view.settle();
    expect(view.panel.hasAttribute("data-choice-reading")).toBe(true);
    expect(view.transcript.clientHeight).toBe(height);
    expect(view.replies[0].rect().top - view.choices.rect().top).toBe(4);
  });

  it("playing or practicing a reply keeps the choices expanded", () => {
    const view = scene();
    view.reply(false);
    view.heading.fire("click", view.switchButton);
    view.settle();
    const height = view.transcript.clientHeight;
    for (const kind of [".rp-btn", ".play"]) {
      view.answers.fire("click", Object.assign(new Box(), { kind }));
      view.settle();
      expect(view.panel.hasAttribute("data-choice-reading")).toBe(true);
      expect(view.transcript.clientHeight).toBe(height);
    }
  });

  it("ends a portrait preview at a sentence and reveals the following words without skipping them", () => {
    const view = scene(667);
    view.reply(false, 357.75);
    const turn = view.transcript.children.at(-1)!;
    const sentenceEnd = turn.children[1];
    sentenceEnd.rect = () => {
      const top = turn.rect().top + 54;
      return { top, bottom: top + 45, height: 45 };
    };
    sentenceEnd.word = "cat.";
    turn.children[2].rect = () => {
      const top = turn.rect().top + 152;
      return { top, bottom: top + 69, height: 69 };
    };
    const following = Object.assign(new Box(), { kind: "unit", word: "Second dates", rect: sentenceEnd.rect });
    turn.children.splice(2, 0, following);
    view.transcript.fire("scroll");
    expect(following.hasAttribute("data-after-preview")).toBe(true);
    expect(sentenceEnd.hasAttribute("data-after-preview")).toBe(false);
    expect(view.footer.hidden).toBe(false);
    view.more.fire("click");
    view.settle();
    expect(following.hasAttribute("data-after-preview")).toBe(false);
    const row = following.rect(), viewport = view.transcript.rect();
    expect(row.top).toBeGreaterThanOrEqual(viewport.top);
    expect(row.bottom).toBeLessThanOrEqual(viewport.bottom);
  });

  it("a new partner turn returns from choice browsing and gets a fresh anchor", () => {
    const view = scene();
    view.reply(false);
    view.heading.fire("click", view.switchButton);
    view.settle();
    expect(view.panel.hasAttribute("data-choice-reading")).toBe(true);
    const next = view.append(4, "npc", 209.375, 500);
    view.render({ phase: "npc", transcript: [...view.lines(), next] });
    view.settle();
    expect(view.panel.hasAttribute("data-choice-reading")).toBe(false);
    expect(view.transcript.getAttribute("data-reading-position")).toBeNull();
    expect(view.transcript.scrollTop).toBeGreaterThanOrEqual(480);
  });

  it("reanchors a restored reading view when IPA changes after browsing replies", () => {
    const view = scene();
    view.reply(false);
    view.heading.fire("click", view.switchButton);
    view.transcript.fire("click");
    view.settle();
    view.transcript.scrollTop = 230;
    view.transcript.fire("scroll");
    expect(view.transcript.getAttribute("data-reading-position")).toBe("230");
    view.settings.ipa = false;
    view.render();
    view.settle();
    expect(view.transcript.getAttribute("data-reading-position")).toBeNull();
    expect(view.transcript.scrollTop).toBeGreaterThan(200);
    view.settings.ipa = true;
    view.render();
    view.settle();
    expect(view.transcript.scrollTop).toBeGreaterThan(200);
  });
});

it("folds the greeting, never the question or its replay row, even after a retry", () => {
  const view = scene(640);
  const more = Object.assign(new Box(), { kind: ".transcript-more" });
  more.setAttribute("data-question-prefix", "1");
  view.transcript.querySelector = (selector) => selector === "[data-question-prefix]" ? more : null;
  const line = view.append(2, "npc", 370, 158);
  const turn = view.transcript.children.at(-1)!;
  const words = turn.children.slice(1);
  turn.querySelectorAll = () => words;
  turn.rect = () => {
    const top = view.transcript.rect().top + turn.offset - view.transcript.scrollTop;
    const height = turn.hasAttribute("data-folded") ? 168 : 370;
    return { top, bottom: top + height, height };
  };
  view.render({ transcript: [...view.lines(), line] });
  view.heading.fire("click", view.switchButton);
  view.settle();
  const check = () => {
    expect(turn.hasAttribute("data-folded")).toBe(true);
    expect(words[0].hasAttribute("data-before-question")).toBe(true);
    expect(words.slice(1).some((w) => w.hasAttribute("data-before-question"))).toBe(false);
    expect(turn.rect().top).toBeGreaterThanOrEqual(view.transcript.rect().top);
    expect(turn.rect().bottom).toBeLessThanOrEqual(view.transcript.rect().bottom);
  };
  check();
  // A replay tap must reach React without switching out of the suggestions.
  view.transcript.fire("click", Object.assign(new Box(), { kind: "button" }));
  view.settle();
  expect(view.panel.hasAttribute("data-choice-reading")).toBe(true);
  const miss = view.append(3, "you", 48, 538);
  view.render({ transcript: [...view.lines(), { ...miss, answerDisplay: "retry" }] });
  view.settle();
  check();
  more.fire("click");
  view.settle();
  expect(turn.hasAttribute("data-folded")).toBe(false);
});
