import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AMBIENT_HELLO } from "../src/content/ambient";
import { Game } from "../src/game/Game";
import { emptyProgress } from "../src/state/progress";
import { holdTownToasts, useStore } from "../src/state/store";
import { townNote } from "../src/state/townNotes";
import { TownToast } from "../src/ui/Toasts";
import { estimatedSpeech, readingHold } from "../src/game/life/passingLine";

// Read the live store when rendering through React's Node renderer.
vi.mock("../src/state/store", async (load) => {
  const actual = await load<typeof import("../src/state/store")>();
  type State = ReturnType<typeof actual.useStore.getState>;
  return { ...actual, useStore: Object.assign((select: (s: State) => unknown) => select(actual.useStore.getState()), actual.useStore) };
});

const state = useStore.getState;
const banner = { title: "Maple Harbor" };
const guide = { step: "walk", ok: false } as const;
const shown = () => {
  const first = state().townToasts[0];
  return first?.startedAt != null ? first.toast.title : undefined;
};

beforeEach(() => {
  vi.useFakeTimers();
  useStore.setState(useStore.getInitialState());
  state().setScreen("play");
});

afterEach(() => {
  holdTownToasts(false);
  useStore.setState(useStore.getInitialState());
  vi.useRealTimers();
});

describe("town toasts", () => {
  it.each(["town", "panel"] as const)("keeps a passing phrase through actual playback and the five-second hold in %s", async (context) => {
    if (context === "panel") state().setHud({ panel: "map" });
    let finish!: (completed: boolean) => void;
    const voice = new Promise<boolean>((resolve) => { finish = resolve; });
    state().toast({ kind: "info", title: AMBIENT_HELLO.en, body: AMBIENT_HELLO.lt, phrase: AMBIENT_HELLO, voice, ms: 1 });
    const current = () => context === "town" ? state().townToasts[0]?.toast : state().toasts[0];
    vi.advanceTimersByTime(20000);
    expect(current()?.phrase).toEqual(AMBIENT_HELLO);
    finish(true);
    await voice;
    vi.advanceTimersByTime(4999);
    expect(current()?.phrase).toEqual(AMBIENT_HELLO);
    vi.advanceTimersByTime(1);
    expect(current()).toBeUndefined();
  });

  it.each(["town", "panel"] as const)("pins a tapped phrase until the second tap and preserves its save in %s", (context) => {
    if (context === "panel") state().setHud({ panel: "map" });
    state().toast({ kind: "info", title: AMBIENT_HELLO.en, phrase: AMBIENT_HELLO });
    const current = () => context === "town" ? state().townToasts[0]?.toast : state().toasts[0];
    const passing = current()!.passing!;
    passing.tap();
    vi.advanceTimersByTime(120000);
    expect(current()?.passing).toBe(passing);
    expect(passing.translated).toBe(true);
    const markup = renderToStaticMarkup(createElement(TownToast, { toast: current()! }));
    expect(markup).toContain("data-phrase-save");
    expect(markup).toContain(AMBIENT_HELLO.lt);
    expect(passing.pinned).toBe(true);
    passing.tap();
    expect(current()).toBeUndefined();
  });

  it("shows the translation and IPA in a speech notice and keeps its instruction when they are off", () => {
    state().toast({ kind: "info", title: AMBIENT_HELLO.en, body: "Original instruction", phrase: AMBIENT_HELLO });
    const notice = state().townToasts[0].toast;
    const render = () => renderToStaticMarkup(createElement(TownToast, { toast: notice }));
    expect(render()).toContain(AMBIENT_HELLO.lt);
    expect(render()).toContain('class="ipa"');
    expect(render()).toContain("Original instruction");
    state().setSettings({ lt: false, ipa: false });
    expect(render()).not.toContain('class="street-tr"');
    expect(render()).not.toContain('class="ipa"');
    expect(render()).toContain("Original instruction");
    expect(render()).toContain("data-phrase-save");
  });

  it("uses the same speech estimate for an unvoiced greeting and gives queued phrases time to read", () => {
    state().setHud({ zoneBanner: banner });
    state().toast({ kind: "info", title: AMBIENT_HELLO.en, phrase: AMBIENT_HELLO });
    const passing = state().townToasts[0].toast.passing!;
    expect(passing.end - passing.start).toBeCloseTo(estimatedSpeech(AMBIENT_HELLO.en) + readingHold(AMBIENT_HELLO.en));
    vi.advanceTimersByTime(30000);
    state().setHud({ zoneBanner: null });
    expect(shown()).toBe(AMBIENT_HELLO.en);
    vi.advanceTimersByTime(4999);
    expect(shown()).toBe(AMBIENT_HELLO.en);
    vi.advanceTimersByTime(1);
    expect(shown()).toBeUndefined();
  });

  it("keeps passing lines through stack traffic and allows closing a pinned line", () => {
    state().setHud({ panel: "map" });
    state().toast({ kind: "info", title: AMBIENT_HELLO.en, phrase: AMBIENT_HELLO });
    const first = state().toasts[0];
    for (let index = 0; index < 6; index++) state().toast({ kind: "info", title: String(index) });
    expect(state().toasts.some((toast) => toast.id === first.id)).toBe(true);
    first.passing!.tap();
    state().dismissToast(first.id);
    vi.advanceTimersByTime(60000);
    expect(state().toasts.some((toast) => toast.id === first.id)).toBe(false);
  });

  it("pauses the active toast while the sideways task is manually reopened", () => {
    state().toast({ kind: "tip", title: "active", ms: 3000 });
    state().toast({ kind: "info", title: "phrase", phrase: AMBIENT_HELLO, ms: 3000 });
    vi.advanceTimersByTime(1000);

    holdTownToasts(true);
    vi.advanceTimersByTime(10000);
    expect(shown()).toBeUndefined();
    expect(state().townToasts[0]).toMatchObject({ startedAt: null, remaining: 2000 });

    holdTownToasts(false);
    vi.advanceTimersByTime(1999);
    expect(shown()).toBe("active");
    vi.advanceTimersByTime(1);
    expect(shown()).toBe("phrase");
  });

  it("waits for the banner and guide, gives each toast at least three seconds, and advances on close", () => {
    state().setHud({ zoneBanner: banner, coach: guide });
    state().toast({ kind: "info", title: "first", ms: 500 });
    state().toast({ kind: "tip", title: "second", ms: 500 });
    state().toast({ kind: "stamp", title: "third", ms: 500 });

    expect(townNote(state().hud)).toBe("banner");
    vi.advanceTimersByTime(2600);
    expect(shown()).toBeUndefined();
    state().setHud({ zoneBanner: null });
    expect(townNote(state().hud)).toBe("guide");
    vi.advanceTimersByTime(1000);
    expect(shown()).toBeUndefined();
    state().setHud({ coach: null });
    expect(shown()).toBe("first");
    vi.advanceTimersByTime(2999);
    expect(shown()).toBe("first");
    vi.advanceTimersByTime(1);
    expect(shown()).toBe("second");
    state().dismissToast(state().townToasts[0].toast.id);
    expect(shown()).toBe("third");
    vi.advanceTimersByTime(3000);
    expect(shown()).toBeUndefined();
  });

  it("drops only stale unseen tips and info, with no size limit on waiting rewards", () => {
    state().setHud({ coach: guide });
    state().toast({ kind: "tip", title: "stale tip" });
    state().toast({ kind: "info", title: "stale info" });
    for (const kind of ["stamp", "success", "stamp", "success", "stamp"] as const) state().toast({ kind, title: kind, ms: 1 });
    vi.advanceTimersByTime(20001);
    state().toast({ kind: "info", title: "recent", ms: 1 });
    state().setHud({ coach: null });
    for (const title of ["stamp", "success", "stamp", "success", "stamp"]) {
      expect(shown()).toBe(title);
      vi.advanceTimersByTime(3000);
    }
    expect(shown()).toBe("recent");
  });

  it("resumes a toast for its remaining time after a banner takes priority", () => {
    state().toast({ kind: "tip", title: "interrupted", ms: 1 });
    vi.advanceTimersByTime(1000);
    state().setHud({ zoneBanner: banner });
    vi.advanceTimersByTime(25000);
    expect(shown()).toBeUndefined();
    state().setHud({ zoneBanner: null });
    expect(shown()).toBe("interrupted");
    vi.advanceTimersByTime(1999);
    expect(shown()).toBe("interrupted");
    vi.advanceTimersByTime(1);
    expect(shown()).toBeUndefined();
  });

  it("waits behind a phone card, then resumes the previous toast", () => {
    state().toast({ kind: "tip", title: "interrupted", ms: 3000 });
    vi.advanceTimersByTime(1000);
    state().setHud({ phoneCard: "p24-flood" });
    state().toast({ kind: "success", title: "next" });
    expect(townNote(state().hud)).toBe("phone");
    vi.advanceTimersByTime(25000);
    expect(shown()).toBeUndefined();
    state().setHud({ phoneCard: null });
    expect(shown()).toBe("interrupted");
    vi.advanceTimersByTime(2000);
    expect(shown()).toBe("next");
  });

  it("renders a save on a named NPC's no-situation greeting with its original help text", () => {
    const game: Game = Object.assign(Object.create(Game.prototype), {
      quests: { handlesNpc: () => false }, secondary: new Map(), npcs: [],
      pickSituation: () => undefined,
    });
    game.talkTo("mrs_lee");
    const toast = state().townToasts[0].toast;
    expect(toast).toMatchObject({
      title: "Mrs. Lee: „Hi there!“", body: "Šis žmogus kol kas tik pasisveikina.", phrase: AMBIENT_HELLO,
    });
    expect(renderToStaticMarkup(createElement(TownToast, { toast }))).toContain("data-phrase-save");
    const system = { id: 10, kind: "info", title: toast.body! } as const;
    expect(renderToStaticMarkup(createElement(TownToast, { toast: system }))).not.toContain("data-phrase-save");
  });

  it.each(["panel", "conversation", "light"] as const)("keeps the existing four-toast stack and expiry in %s", (context) => {
    if (context === "panel") state().setHud({ panel: "map" });
    if (context === "conversation") state().setConv({ active: true });
    if (context === "light") state().setSettings({ play: "light" });
    state().setHud({ zoneBanner: banner, coach: guide });
    for (let i = 0; i < 5; i++) state().toast({ kind: "info", title: String(i), ms: 500 });
    expect(state().toasts.map(({ title }) => title)).toEqual(["1", "2", "3", "4"]);
    expect(state().townToasts).toEqual([]);
    vi.advanceTimersByTime(500);
    expect(state().toasts).toEqual([]);
  });

  it("keeps an already visible toast up when a panel opens and holds the queue until it closes", () => {
    state().toast({ kind: "info", title: "visible", ms: 3000 });
    state().toast({ kind: "stamp", title: "waiting", ms: 3000 });
    vi.advanceTimersByTime(1000);
    state().setHud({ panel: "map" });
    expect(state().toasts.map(({ title }) => title)).toEqual(["visible"]);
    expect(shown()).toBeUndefined();
    vi.advanceTimersByTime(2000);
    expect(state().toasts).toEqual([]);
    state().setHud({ panel: null });
    expect(shown()).toBe("waiting");
  });

  it("continues the same toast with its remaining time after a panel briefly opens", () => {
    state().toast({ kind: "info", title: "first", ms: 3000 });
    state().toast({ kind: "stamp", title: "second", ms: 3000 });
    vi.advanceTimersByTime(1000);
    state().setHud({ panel: "map" });
    vi.advanceTimersByTime(1000);
    state().setHud({ panel: null });
    expect(shown()).toBe("first");
    vi.advanceTimersByTime(1000);
    expect(shown()).toBe("second");
  });

  it("dismisses only matching ride hints across the toast stack and town queue", () => {
    state().toast({ kind: "tip", title: "active waiting hint", rideHint: "waiting" });
    state().toast({ kind: "tip", title: "queued waiting hint", rideHint: "waiting" });
    state().toast({ kind: "info", title: "queued ride info", rideHint: "other" });
    state().toast({ kind: "stamp", title: "town reward" });
    state().setHud({ modeScreen: { kind: "menu", id: "taxi" } });
    state().toast({ kind: "success", title: "ordinary notice" });
    expect(state().toasts.map(({ title }) => title)).toEqual(["active waiting hint", "ordinary notice"]);

    state().dismissRideToasts("waiting");
    expect(state().toasts.map(({ title }) => title)).toEqual(["ordinary notice"]);
    expect(state().townToasts.map(({ toast }) => toast.title)).toEqual(["queued ride info", "town reward"]);

    state().dismissRideToasts();
    state().setHud({ modeScreen: null });
    expect(shown()).toBe("town reward");
    state().dismissToast(state().townToasts[0].toast.id);
    expect(shown()).toBe("ordinary notice");
  });
});

it("counts each drive, boat trip and swim once, starting at zero on an older save", () => {
  useStore.setState({ progress: { ...emptyProgress(), coach: { done: true } } });
  state().setHud({ ride: "car" });
  expect(state().progress.coach).toEqual({ done: true, rides: 1 });
  state().setHud({ ride: "car" });
  state().setHud({ ride: "boat" });
  state().setHud({ ride: "swim" });
  const swimStarted = state().hud.rideStartedAt;
  vi.advanceTimersByTime(2000);
  state().setHud({ ride: "dive" });
  state().setHud({ ride: "swim" });
  expect(state().progress.coach?.rides).toBe(3);
  expect(state().hud.rideStartedAt).toBe(swimStarted);
  state().setHud({ ride: "surf" });
  state().setHud({ ride: null });
  expect(state().hud.rideStartedAt).toBeNull();
  state().setHud({ ride: "car" });
  expect(state().progress.coach?.rides).toBe(4);
});
