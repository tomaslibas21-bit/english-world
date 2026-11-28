import { afterEach, describe, expect, it, vi } from "vitest";
import { Session } from "@/game/session";
import { loadSituation } from "@/content/situations/catalog";

import { emptyProgress } from "@/state/progress";
import { DEFAULT_SETTINGS, useStore } from "@/state/store";

vi.mock("@/game/audio", () => ({
  audio: { names: [], preload: vi.fn(), prefetch: vi.fn(), play: vi.fn().mockResolvedValue(true), stop: vi.fn(), sfx: vi.fn(), clipDuration: () => null },
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  useStore.setState(useStore.getInitialState());
});

describe("ruins visit phrases", () => {
  it.each([
    ["x06-custodio", ["Sí, es mi primera vez.", "¿Puedo subir?", "Muchas gracias."], /^¿Puedo subir\?$/],
    ["x07-pintora", ["Me gusta mucho.", "Sí, un poco.", "Muchas gracias."], /Me gusta mucho/],
    ["x08-rosario", ["Sí, mucho calor.", "No. ¿Quién es Pepe?", "¿Muerde?", "Muchas gracias."], /¿Muerde\?|¿Quién es Pepe\?/],
  ] as const)("%s keeps the local utterance through a typed goodbye", async (id, turns, local) => {
    vi.useFakeTimers();
    vi.stubGlobal("document", new EventTarget());
    useStore.setState({ settings: { ...DEFAULT_SETTINGS, volume: 0 }, progress: emptyProgress() });
    await loadSituation(id);

    const session = new Session(id, { npcTalk() {}, onEvent() {}, onEnd() {} });
    const resolve = async (turn: Promise<void>) => { await vi.runAllTimersAsync(); await turn; };
    try {
      const opening = session.begin();
      await vi.advanceTimersByTimeAsync(100);
      useStore.getState().setConv({ introOpen: false });
      await resolve(opening);
      for (const turn of turns) {
        expect(useStore.getState().conv.phase).toBe("you");
        await resolve(session.submit(turn));
      }
      expect(useStore.getState().conv).toMatchObject({ phase: "ended", completed: true, bestPhrase: { aboutVisit: true } });
      expect(useStore.getState().conv.bestPhrase?.en).toMatch(local);
      const { conv, progress, toasts, townToasts } = useStore.getState();
      expect(conv.checklist).toHaveLength(2);
      expect(conv.checklist.every((item) => item.done)).toBe(true);
      expect(progress.sits[id].completions).toBe(1);
      expect([...toasts, ...townToasts.map(({ toast }) => toast)].some((toast) => toast.kind === "stamp" && toast.sitId === id)).toBe(false);
    } finally { session.close(); }
  });
});
