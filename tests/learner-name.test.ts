import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EDITION } from "../src/edition";
import { loadSituation } from "../src/content/situations/catalog";
import { compose } from "../src/convo/compose";
import { sentenceInput } from "../src/state/cards";
import { normalizeLearnerName } from "../src/state/learnerName";
import { emptyProgress, loadProgress, PROGRESS_KEY, type Progress } from "../src/state/progress";
import { useStore } from "../src/state/store";
import { LOOKS, Title } from "../src/ui/Title";

const pc = EDITION.id === "es";
const lt = EDITION.helper === "lt";

const rawProfile: NonNullable<Progress["profile"]> = {
  name: "tom", surname: "šarūnas-jane", gender: "m", look: LOOKS[3].look, lookId: LOOKS[3].id,
};

afterEach(() => {
  useStore.setState({ progress: useStore.getInitialState().progress });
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
      expect(html).toContain(`class="ts-hello">${lt ? "Sveikas sugrįžęs" : "Welcome back"}, <b>Tom</b>!`);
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
    expect(line.nat).toBe(lt ? "Labas, aš Tom. Malonu susipažinti!" : "Hi, I'm Tom. Nice to meet you!");
    expect(sentenceInput(line, party!.id)).toMatchObject({ en: line.en, lt: line.nat });
  });
});
