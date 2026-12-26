import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Session } from "../src/game/session";
import { playerVars } from "../src/convo/suggest";
import { setKnownNames } from "../src/convo/slots";
import { repairSavedNames } from "../src/state/repairSavedNames";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EDITION } from "../src/edition";
import { loadSituation } from "../src/content/situations/catalog";
import { compose } from "../src/convo/compose";
import { newCard, sentenceInput, useCards } from "../src/state/cards";
import { normalizeLearnerName } from "../src/state/learnerName";
import { emptyProgress, loadProgress, PROGRESS_KEY, type Progress } from "../src/state/progress";
import { useStore } from "../src/state/store";
import { LOOKS, scheduleShowcase, Title } from "../src/ui/Title";

const pc = EDITION.id === "es";
const lt = EDITION.helper === "lt";

vi.mock("../src/game/audio", () => ({
  audio: { names: [], play: vi.fn().mockResolvedValue(true), prefetch: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn(), sfx: vi.fn(), clipDuration: vi.fn() },
}));
vi.mock("../src/convo/speech", async (load) => ({
  ...await load<typeof import("../src/convo/speech")>(), speechSupported: () => false,
}));

const rawProfile: NonNullable<Progress["profile"]> = {
  name: "tom", surname: "šarūnas-jane", gender: "m", look: LOOKS[3].look, lookId: LOOKS[3].id,
};

afterEach(() => {
  useStore.setState({ progress: useStore.getInitialState().progress });
  useCards.setState(useCards.getInitialState());
  setKnownNames([]);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("learner names", () => {
  it.each([
    ["tom", "Tom"], ["anna-marie", "Anna-Marie"], ["mary jane", "Mary Jane"],
    ["McKenzie", "McKenzie"], ["DeShawn", "DeShawn"], ["TOM", "TOM"],
    ["šarūnas", "Šarūnas"], ["  ana-maría  deShawn  ", "Ana-María  DeShawn"], ["", ""],
  ])("formats %j as %j", (input, expected) => {
    expect(normalizeLearnerName(input)).toBe(expected);
    expect(normalizeLearnerName(expected)).toBe(expected);
  });

  it("normalizes the profile when saved", () => {
    const setItem = vi.fn();
    vi.stubGlobal("localStorage", { setItem });
    useStore.getState().setProfile(rawProfile);

    const saved = useStore.getState().progress.profile;
    expect(saved).toEqual({ ...rawProfile, name: "Tom", surname: "Šarūnas-Jane" });
    expect(JSON.parse(setItem.mock.calls[0][1]).profile).toEqual(saved);
  });

  it("migrates an old profile once and preserves other progress", () => {
    const progress = { ...emptyProgress(), objective: "s63-party", profile: { ...rawProfile, datePartner: "emma" } };
    let raw = JSON.stringify(progress);
    const setItem = vi.fn((_key: string, value: string) => { raw = value; });
    vi.stubGlobal("localStorage", { getItem: () => raw, setItem });

    const migrated = loadProgress();
    expect(migrated).toEqual({ ...progress, profile: { ...progress.profile, name: "Tom", surname: "Šarūnas-Jane" } });
    expect(loadProgress()).toEqual(migrated);
    expect(setItem).toHaveBeenCalledExactlyOnceWith(PROGRESS_KEY, JSON.stringify(migrated));
  });

  it("uses Tom in the welcome and the bilingual sample even with an unnormalized store profile", () => {
    const initial = useStore.getInitialState().progress;
    const previous = initial.profile;
    try {
      initial.profile = rawProfile;
      const html = renderToStaticMarkup(createElement(Title, { onPlay() {} }));
      const welcome = !lt ? "Welcome back" : pc ? "Malonu Jus vėl matyti" : "Sveikas sugrįžęs";
      expect(html).toContain(`class="ts-hello">${welcome}, <b>Tom</b>!`);
      expect(html).toContain(pc ? "¡Hola! Soy Tom. ¡Mucho gusto!" : "Hi, I&#x27;m Tom. Nice to meet you!");
      expect(html).toContain(lt ? "Labas, aš Tom. Malonu susipažinti!" : "Hi, I&#x27;m Tom. Nice to meet you!");
    } finally {
      initial.profile = previous;
    }
  });

  it("uses Tom in the party line, aligned gloss, natural translation, speech and saved card", async () => {
    const party = await loadSituation("s63-party");
    const intro = Object.values(party!.hints).flatMap((group) => group.items).find((item) => item.id === "i_im")!;
    const line = compose(intro.s, { name: rawProfile.name }, { look: () => undefined, formal: false });
    expect(line.en).toBe(pc ? "¡Hola! Soy Tom. ¡Mucho gusto!" : "Hi, I'm Tom. Nice to meet you!");
    expect(line.say).toBe(line.en);
    expect(line.units).toContainEqual(expect.objectContaining({ en: "Tom.", lt: "Tom." }));
    if (pc && lt) expect(line.units).toContainEqual(expect.objectContaining({ en: "Soy", lt: "Esu" }));
    expect(line.nat).toBe(lt ? "Labas, aš Tom. Malonu susipažinti!" : "Hi, I'm Tom. Nice to meet you!");
    expect(sentenceInput(line, party!.id)).toMatchObject({ en: line.en, lt: line.nat });
  });

  it("leaves the first personalized sample visible until the next card", () => {
    vi.useFakeTimers();
    const reveal = vi.fn();
    const advance = vi.fn();
    const cancel = scheduleShowcase(true, reveal, advance);
    vi.advanceTimersByTime(2550);
    expect(reveal).not.toHaveBeenCalled();
    expect(advance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(3950);
    expect(advance).toHaveBeenCalledOnce();
    cancel();
    const cancelNext = scheduleShowcase(false, reveal, advance);
    vi.advanceTimersByTime(2550);
    expect(reveal.mock.calls).toEqual([[1], [2]]);
    cancelNext();
  });

  async function playParty(name: string, answer: string, check: (session: Session) => void) {
    vi.useFakeTimers();
    vi.stubGlobal("document", Object.assign(new EventTarget(), { visibilityState: "visible" }));
    await loadSituation("s63-party");
    useStore.setState({ progress: { ...emptyProgress(), profile: { ...rawProfile, name, surname: "" } } });
    const session = new Session("s63-party", { npcTalk() {}, onEvent() {}, onEnd() {} });
    try {
      await session.begin(true);
      const pending = session.submit(answer);
      await vi.runAllTimersAsync();
      await pending;
      check(session);
    } finally {
      session.close();
    }
  }

  it("capitalizes the captured name in an accepted non-model answer", async () => {
    await playParty("tom", pc ? "mi nombre es tom" : "everyone calls me tom", (session) => {
      expect(session.conv.said.name).toBe("Tom");
      expect(useStore.getState().conv.transcript.find((line) => line.who === "you")).toMatchObject({
        text: pc ? "Mi nombre es Tom" : "Everyone calls me Tom", answerDisplay: "matched", via: "typed",
      });
    });
  });

  it("retains accents, internal capitals and hyphens from the original captured span", async () => {
    await playParty("šarūnas", pc ? "mi nombre es šarūnas" : "everyone calls me šarūnas", (session) => {
      expect(session.conv.said.name).toBe("Šarūnas");
      expect(playerVars({ name: "Šarūnas", surname: "" }, session.conv.said).surname).toBeUndefined();
      expect(playerVars({ name: "Šarūnas", surname: "" }, { name: "Sarunas" }).surname).toBeUndefined();
      const prefix = pc ? "mi nombre es" : "everyone calls me";
      for (const [typed, formatted] of [
        ["McKenzie", "McKenzie"], ["DeShawn", "DeShawn"], ["TOM", "TOM"],
        ["anna-marie", "Anna-Marie"], ["mary jane", "Mary Jane"], ["Šaru\u0304nas", "Šaru\u0304nas"],
      ]) {
        const result = session.conv.nlu.parse(`${prefix} ${typed}`, ["intro_name"]);
        expect(result.best?.segments[0].slots.name).toBe(formatted);
      }
    });
  });

  it("repairs legacy phrases and caption fields without changing historical identity or reviews", async () => {
    const party = (await loadSituation("s63-party"))!;
    const intro = Object.values(party.hints).flatMap((group) => group.items).find((item) => item.id === "i_im")!;
    const line = compose(intro.s, { name: "Will" }, { look: () => undefined, formal: false });
    const lower = (s: string) => s.replace("Will", "will");
    const sentence = {
      lineId: "party/introduction",
      en: lower(line.en), lt: lower(line.nat), say: lower(line.say),
      units: line.units.map((unit) => ({ ...unit, en: lower(unit.en), lt: lower(unit.lt) })),
    };
    const legacy = { ...newCard({ en: sentence.en, lt: sentence.lt, sentence, situationId: party.id }, 3),
      box: 4, due: 1234, reviews: 9, lapses: 2, lastReview: 900 };
    const tappedName = newCard({ en: "will", lt: "will", sentence, situationId: party.id }, 4);
    // The same spelling in ordinary vocabulary is not a personal name.
    const ordinary = newCard({ en: "will call", lt: "paskambins", situationId: party.id,
      sentence: { en: "I will call tomorrow.", lt: "Rytoj paskambinsiu." } }, 6);
    const phrase = { en: sentence.en, lt: sentence.lt, sitId: party.id, count: 7, last: 150 };
    const progress = { ...emptyProgress(), profile: { ...rawProfile, name: "Tom" }, phrases: {
      "s63-party:i_im": phrase,
      "s63-party:unknown": { ...phrase, en: ordinary.sentence.en, lt: ordinary.sentence.lt },
    } };
    useStore.setState({ progress });
    const cards = [legacy, tappedName, ordinary];
    useCards.setState({ cards });
    const storage = new Map<string, string>();
    const setItem = vi.fn((key: string, value: string) => { storage.set(key, value); });
    vi.stubGlobal("localStorage", { getItem: (key: string) => storage.get(key), setItem });
    await repairSavedNames();
    const [fixed, fixedName, untouched] = useCards.getState().cards;
    expect(fixed).toEqual({ ...legacy, en: line.en, lt: line.nat,
      sentence: { ...sentence, en: line.en, lt: line.nat, say: line.say, units: line.units } });
    expect(fixedName).toMatchObject({ id: tappedName.id, en: "Will", lt: "Will", sentence: fixed.sentence });
    expect(untouched).toBe(ordinary);
    expect(useStore.getState().progress.phrases).toEqual({
      ...progress.phrases, "s63-party:i_im": { ...phrase, en: line.en, lt: line.nat },
    });
    expect(setItem).toHaveBeenCalledTimes(2);
    await repairSavedNames();
    expect(setItem).toHaveBeenCalledTimes(2);
  });
});
