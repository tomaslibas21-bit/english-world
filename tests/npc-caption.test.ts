import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TAXI_CONVERSATION } from "../src/content/taxi";
import { AMBIENT_LINES, STAFF_LINES, VENDOR_LINES } from "../src/content/ambient";
import { REACT_LINES } from "../src/content/reacts";
import { RIDE_OWNERS, RIDE_SHOUTS } from "../src/content/rides";
import { TAXI_LINES } from "../src/content/taxi-lines";
import { loadSituation } from "../src/content/situations/catalog";
import { setVariety, type Sentence } from "../src/convo/compose";
import { EDITION } from "../src/edition";
import { audio } from "../src/game/audio";
import { ModeDialogue } from "../src/game/kit/dialogue";
import { showTownCaption } from "../src/game/kit/townCaption";
import { PassingLine } from "../src/game/life/passingLine";
import { conversationLine } from "../src/game/kit/lines";
import { captionDetails, captionHold, extendNpcCaption, retireNpcCaption, saveNpcCaption, showNpcCaption, useNpcCaption } from "../src/game/kit/npcCaption";
import { poolCallCaption } from "../src/game/pool/caption";
import { cardKey, parseCards, savedCaptionSentence, sentenceInput, useCards } from "../src/state/cards";
import { migrateSettings, useStore } from "../src/state/store";
import { CaptionText, NpcCaption } from "../src/ui/kit/NpcCaption";
import { L } from "../src/ui/i18n";

// Zustand's SSR snapshot is the creation state. Render the settings from each case.
vi.mock("../src/state/store", async (load) => {
  const actual = await load<typeof import("../src/state/store")>();
  type State = ReturnType<typeof actual.useStore.getState>;
  return { ...actual, useStore: Object.assign((select: (s: State) => unknown) => select(actual.useStore.getState()), actual.useStore) };
});

const source = { situationId: TAXI_CONVERSATION.situation, speakerId: TAXI_CONVERSATION.npc };
const line = (key: string) => ({ ...source, key,
  sentence: conversationLine(source.situationId, source.speakerId, key, TAXI_LINES, false)!,
});

beforeEach(async () => {
  await loadSituation(source.situationId);
  vi.useFakeTimers();
  setVariety("default");
  useStore.getState().setSettings({ lt: false, ipa: false });
  useCards.setState({ cards: [], keys: new Set() });
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("passing speech captions", () => {
  const owners = Object.values(RIDE_OWNERS).flat();
  const lines = [
    ...owners.flatMap((owner) => [...owner.take, ...owner.back]),
    ...RIDE_SHOUTS, ...AMBIENT_LINES, ...Object.values(STAFF_LINES), ...VENDOR_LINES,
  ];
  const render = (line: NonNullable<ReturnType<typeof useNpcCaption.getState>["caption"]>["line"]) =>
    renderToStaticMarkup(createElement(NpcCaption, { line }));
  const pendingVoice = new Promise<boolean>(() => {});

  it("shows the full learner translation and IPA by default on owner lines, shouts and town greetings", () => {
    useStore.setState({ settings: migrateSettings({ ltNatural: false }) });
    for (const pair of lines) {
      showTownCaption(pair, pendingVoice);
      const caption = useNpcCaption.getState().caption!.line;
      expect(caption.sentence.nat).toBe(pair.lt);
      const markup = render(caption);
      expect(markup).toContain(`class="street-tr" lang="${EDITION.helper}"`);
      expect(markup).toContain('class="ipa"');
      expect(markup).not.toContain('class="nat-star"');
    }
  });

  it("honors saved off choices separately, and keeps the IPA default after saving unrelated settings", () => {
    const fresh = migrateSettings({ v: 6, volume: 0.4 });
    useStore.setState({ settings: fresh });
    useStore.getState().setSettings({ volume: 0.5 });
    const saved = () => migrateSettings(useStore.getState().progress.settings);
    expect(saved()).toMatchObject({ lt: true, townIpa: true, ipa: false });
    expect(migrateSettings({ lt: false, ipa: false })).toMatchObject({ lt: false, townIpa: false });
    showTownCaption(lines[0], pendingVoice);
    const caption = useNpcCaption.getState().caption!.line;

    useStore.getState().setSettings({ lt: false });
    expect(render(caption)).not.toContain('class="street-tr"');
    expect(render(caption)).toContain('class="ipa"');
    useStore.getState().setSettings({ ipa: false });
    useStore.setState({ settings: saved() });
    expect(render(caption)).not.toContain('class="ipa"');
    expect(render(caption)).not.toContain('class="street-tr"');
    useStore.getState().setSettings({ lt: true });
    expect(render(caption)).toContain('class="street-tr"');
    expect(render(caption)).not.toContain('class="ipa"');
  });

  it("applies the passing-speech defaults to an anchored reaction caption and keeps pinning independent", () => {
    const pair = REACT_LINES.bump[0];
    const passing = new PassingLine(pair.en, pair.lt, 0);
    useStore.setState({ settings: migrateSettings() });
    showTownCaption(pair, pendingVoice);
    const caption = useNpcCaption.getState().caption!.line;
    const reaction = { ...caption, townSpeech: undefined };
    const markup = () => renderToStaticMarkup(createElement(NpcCaption, {
      line: reaction, reaction: "bump", passing: { line: passing, onDismiss() {} },
    }));
    expect(markup()).toContain('class="street-tr"');
    expect(markup()).toContain('class="ipa"');
    passing.tap();
    useStore.getState().setSettings({ lt: false });
    passing.hideTranslation();
    expect(passing.pinned).toBe(true);
    expect(markup()).not.toContain('class="street-tr"');
  });
});

describe.skipIf(EDITION.id !== "es")("NPC captions", () => {
  it.each([false, true])("shows the NPC line immediately and retains reading time when its clip fails (rejected=%s)", async (rejected) => {
    let fail!: () => void;
    vi.spyOn(audio, "clipDuration").mockReturnValue(1);
    vi.spyOn(audio, "play").mockImplementation(() => new Promise((resolve, reject) => {
      fail = () => rejected ? reject(new Error("missing clip")) : resolve(false);
    }));
    vi.spyOn(audio, "stop").mockImplementation(() => {});
    const say = vi.fn();
    const dialogue = new ModeDialogue({ say, choices() {}, mic() {} });
    const greeting = line("tx_hello");
    const spoken = dialogue.sayLine(greeting, "voice", 1, true);
    expect(say).toHaveBeenCalledWith(greeting);
    expect(useNpcCaption.getState().caption?.line.sentence).toBe(greeting.sentence);
    expect(renderToStaticMarkup(createElement(NpcCaption, { line: useNpcCaption.getState().caption!.line })))
      .toContain('data-line="tx_hello"');
    vi.advanceTimersByTime(4000);
    fail();
    await Promise.resolve();
    const hold = captionHold(greeting.sentence, false);
    expect(useNpcCaption.getState().caption?.endsAt).toBeGreaterThanOrEqual(Date.now() + hold);
    vi.advanceTimersByTime(hold - 1);
    expect(useNpcCaption.getState().caption?.line.key).toBe(greeting.key);
    dialogue.update(10, false);
    expect(await spoken).toBe(greeting);
    dialogue.cancel();
  });

  it("holds at least five seconds after playback, with longer reading time for long sentences", () => {
    const direction = line("tx_r1_c1");
    const hold = captionHold(direction.sentence, false);
    expect(hold).toBeGreaterThanOrEqual(5000);
    expect(captionHold({ ...direction.sentence, en: direction.sentence.en.repeat(4) }, false)).toBeGreaterThan(hold);
    const finish = showNpcCaption(direction, 1);
    vi.advanceTimersByTime(1100);
    finish?.();
    vi.advanceTimersByTime(hold - 1);
    expect(useNpcCaption.getState().caption?.line).toBe(direction);
    vi.advanceTimersByTime(1);
    expect(useNpcCaption.getState().caption).toBeNull();
  });

  it("uses the asterisk for natural wording when only word glosses are enabled", () => {
    const sentence = { en: "Lead the way.", say: "Lead the way.",
      units: [{ en: "Lead", lt: "Vesk" }, { en: "the", lt: "—" }, { en: "way.", lt: "kelią." }], nat: "Rodyk, kur eiti." };
    const render = (natural: boolean) => renderToStaticMarkup(createElement(CaptionText, {
      sentence, translation: true, ipa: false, natural,
    }));
    const collapsed = render(false);
    expect(collapsed).toContain('class="nat-star"');
    expect(collapsed).toContain('class="lt"');
    expect(collapsed).not.toContain('class="street-tr"');
    const expanded = render(true);
    expect(expanded).not.toContain('class="nat-star"');
    expect(expanded).toContain('class="street-tr"');
  });

  it("holds a listening cue through replay and gives the answer its full caption after solving", () => {
    const cue = line("tx_r1_c1");
    useStore.getState().setSettings({ lt: true, ipa: true });
    showNpcCaption(cue, 1);
    const listening = { ...cue, listening: true };
    expect(showNpcCaption(listening, 2)).toBeUndefined();
    expect(useNpcCaption.getState().caption).toBeNull();
    vi.advanceTimersByTime(2000);
    showNpcCaption(listening, 2);
    expect(useNpcCaption.getState().caption).toBeNull();

    showNpcCaption(cue, 0);
    vi.advanceTimersByTime(4999);
    expect(useNpcCaption.getState().caption?.line).toBe(cue);
    expect(captionDetails(useStore.getState().settings)).toEqual({ translation: true, ipa: true });
  });

  it("replaces the old line immediately and ignores its delayed completion", () => {
    const finish = showNpcCaption(line("tx_r1_c1"), 1);
    vi.advanceTimersByTime(4500);
    const tip = line("tx_r1_tip_great");
    showNpcCaption(tip, 1);
    const deadline = useNpcCaption.getState().caption?.endsAt;
    vi.advanceTimersByTime(3000);
    finish?.();
    expect(useNpcCaption.getState().caption?.line).toBe(tip);
    expect(useNpcCaption.getState().caption?.endsAt).toBe(deadline);
  });

  it("retires the current caption and ignores retirement and playback callbacks for older lines", () => {
    const finish = showNpcCaption({ ...line("tx_r1_c1"), situationId: "street", streetMoment: true }, 1);
    const streetId = useNpcCaption.getState().caption!.id;
    retireNpcCaption(streetId);
    expect(useNpcCaption.getState().caption).toBeNull();
    finish?.();
    expect(useNpcCaption.getState().caption).toBeNull();

    const next = line("tx_r1_tip_great");
    showNpcCaption(next, 1);
    retireNpcCaption(streetId);
    expect(useNpcCaption.getState().caption?.line).toBe(next);
  });

  it("uses conversation translation and IPA settings, independently of learner-answer settings", () => {
    expect(captionDetails(useStore.getState().settings)).toEqual({ translation: false, ipa: false });
    useStore.getState().setSettings({ ipa: true, sayLt: true, sayIpa: false });
    expect(captionDetails(useStore.getState().settings)).toEqual({ translation: false, ipa: true });
    expect(captionDetails(useStore.getState().settings, true)).toEqual({ translation: true, ipa: true });
    const direction = line("tx_r1_c1");
    showNpcCaption(direction, 0);
    vi.advanceTimersByTime(4900);
    extendNpcCaption(direction, true);
    vi.advanceTimersByTime(1100);
    expect(useNpcCaption.getState().caption?.line).toBe(direction);
  });

  it("saves source ID, speaker, gloss units and spoken form through storage reload", () => {
    const tip = line("tx_r1_tip_great");
    const saved = saveNpcCaption(tip);
    expect(saved).toMatchObject({ ...source, sentence: { lineId: tip.key, units: tip.sentence.units } });
    expect(saved?.ipa).toBeTruthy();
    expect(useCards.getState().keys.has(cardKey(tip.sentence.en))).toBe(true);
    expect(saveNpcCaption(tip)?.id).toBe(saved?.id);
    expect(useCards.getState().cards).toHaveLength(1);
    const [reloaded] = parseCards(JSON.parse(JSON.stringify(useCards.getState().cards)));
    expect(savedCaptionSentence(reloaded)).toEqual(tip.sentence);
  });

  it("enriches an earlier card without resetting its review schedule", () => {
    const direction = line("tx_r1_c1");
    const legacy = useCards.getState().add(sentenceInput(direction.sentence, direction.situationId))!;
    useCards.getState().answer(legacy.id, true);
    expect(saveNpcCaption(direction)).toMatchObject({ id: legacy.id, box: 2, reviews: 1, sentence: { lineId: direction.key } });
    expect(useCards.getState().cards).toHaveLength(1);
  });

  it("fills missing glosses on a previously saved caption without replacing its source or schedule", () => {
    const direction = line("tx_r1_c1");
    const legacy = saveNpcCaption({ ...direction, sourceLabel: "Earlier source",
      sentence: { ...direction.sentence, units: [] } })!;
    useCards.setState({ cards: [{ ...legacy, box: 2, reviews: 1 }] });
    expect(saveNpcCaption(direction)).toMatchObject({ id: legacy.id, lt: legacy.lt,
      sourceLabel: "Earlier source", box: 2, reviews: 1, sentence: { units: direction.sentence.units } });
  });

  it("renders the active target/helper languages, labels and Spanish IPA in either learner layer", () => {
    const direction = line("tx_r1_c1");
    const markup = () => renderToStaticMarkup(createElement(NpcCaption, { line: direction }));
    expect(markup()).toContain(`lang="${EDITION.target.split("-")[0]}"`);
    expect(markup()).toContain(`>${L("LT")}</button>`);
    const text = () => renderToStaticMarkup(createElement(CaptionText, {
      sentence: direction.sentence, ...captionDetails(useStore.getState().settings),
    }));
    expect(text()).not.toContain('class="street-tr"');
    useStore.getState().setSettings({ lt: true, ipa: true });
    const details = captionDetails(useStore.getState().settings);
    const shown = renderToStaticMarkup(createElement(CaptionText, {
      sentence: direction.sentence, translation: details.translation, ipa: details.ipa,
    }));
    expect(shown).toMatch(new RegExp(`role="tooltip"[^>]*lang="${EDITION.helper}"`));
    expect(shown).toContain(direction.sentence.nat);
    expect(shown).toContain('class="ipa"');
    if (EDITION.id === "es") {
      expect(direction.sentence.en).toMatch(/vuelta.*izquierda/i);
      expect(direction.sentence.nat).toMatch(EDITION.helper === "lt" ? /kair/i : /left/i);
      expect(poolCallCaption("left").sentence.nat).toBe(EDITION.helper === "lt" ? "Kairėn!" : "Left!");
    }
  });

  it("publishes the exact kit sentence used by the recording, including replays and composed calls", async () => {
    vi.stubGlobal("document", { hidden: false });
    vi.spyOn(audio, "clipDuration").mockReturnValue(1);
    const play = vi.spyOn(audio, "play").mockResolvedValue(true);
    vi.spyOn(audio, "stop").mockImplementation(() => {});
    const dialogue = new ModeDialogue({ say() {}, choices() {}, mic() {} });
    const result = await dialogue.say(source.situationId, source.speakerId, "tx_r1_c1", TAXI_LINES);
    expect(useNpcCaption.getState().caption?.line.sentence).toBe(result?.sentence);
    expect(play.mock.calls[0][2]).toBe(result?.sentence.say);
    const pieces = [result!.sentence, line("tx_r1_c2").sentence];
    const sentence: Sentence = {
      en: pieces.map((part) => part.en).join(" "), say: pieces.map((part) => part.say).join(" "),
      nat: pieces.map((part) => part.nat).join(" "), units: pieces.flatMap((part) => part.units),
    };
    await dialogue.sayPieces({ key: "composed", sentence, pieces, source }, "voice", 1, true);
    expect(useNpcCaption.getState().caption?.line.sentence).toBe(sentence);
    await dialogue.replayLine(result!, "voice", 1, true);
    expect(useNpcCaption.getState().caption?.line.key).toBe("tx_r1_c1");
  });
});
