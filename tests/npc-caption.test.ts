import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TAXI_LINES } from "../src/content/taxi-lines";
import { compose } from "../src/convo/compose";
import { audio } from "../src/game/audio";
import { ModeDialogue } from "../src/game/kit/dialogue";
import { captionDetails, captionHold, extendNpcCaption, retireNpcCaption, saveNpcCaption, showNpcCaption, useNpcCaption } from "../src/game/kit/npcCaption";
import { cardKey, parseCards, savedCaptionSentence, sentenceInput, useCards } from "../src/state/cards";
import { CaptionText, NpcCaption } from "../src/ui/kit/NpcCaption";
import { useStore } from "../src/state/store";

const direction = {
  key: "tx_r1_c1", situationId: "s66-taxi", speakerId: "vinnie",
  sentence: compose(TAXI_LINES.tx_r1_c1[0], {}, { look: () => undefined }),
};
const tip = {
  ...direction, key: "tx_r1_tip_great",
  sentence: compose(TAXI_LINES.tx_r1_tip_great[0], {}, { look: () => undefined }),
};

beforeEach(() => {
  vi.useFakeTimers();
  useStore.getState().setSettings({ lt: false, ipa: false });
  useCards.setState({ cards: [], keys: new Set() });
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("NPC captions", () => {
  it.each([false, true])("shows the NPC line immediately and retains reading time when its clip fails (rejected=%s)", async (rejected) => {
    let fail!: () => void;
    vi.spyOn(audio, "clipDuration").mockReturnValue(1);
    vi.spyOn(audio, "play").mockImplementation(() => new Promise((resolve, reject) => {
      fail = () => rejected ? reject(new Error("missing clip")) : resolve(false);
    }));
    vi.spyOn(audio, "stop").mockImplementation(() => {});
    const say = vi.fn();
    const dialogue = new ModeDialogue({ say, choices() {}, mic() {} });
    const spoken = dialogue.sayLine(direction, "voice", 1, true);
    expect(say).toHaveBeenCalledWith(direction);
    expect(useNpcCaption.getState().caption?.line.sentence).toBe(direction.sentence);
    vi.advanceTimersByTime(4000);
    fail();
    await Promise.resolve();
    const hold = captionHold(direction.sentence, false);
    expect(useNpcCaption.getState().caption?.endsAt).toBeGreaterThanOrEqual(Date.now() + hold);
    vi.advanceTimersByTime(hold - 1);
    expect(useNpcCaption.getState().caption?.line.key).toBe(direction.key);
    dialogue.update(10, false);
    expect(await spoken).toBe(direction);
    dialogue.cancel();
  });

  it("holds for at least five seconds after speech and gives longer lines more reading time", () => {
    expect(captionHold(direction.sentence, false)).toBe(5200);
    const long = { ...direction.sentence, en: direction.sentence.en.repeat(4) };
    expect(captionHold(long, false)).toBeGreaterThan(captionHold(direction.sentence, false));
    const finish = showNpcCaption(direction, 1);
    vi.advanceTimersByTime(1100);
    finish?.();
    vi.advanceTimersByTime(5199);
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
    const cue = direction;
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

  it("replaces the caption immediately and ignores completion callbacks from older clips", () => {
    const finish = showNpcCaption(direction, 1);
    vi.advanceTimersByTime(4500);
    showNpcCaption(tip, 1);
    const deadline = useNpcCaption.getState().caption?.endsAt;
    vi.advanceTimersByTime(3000);
    finish?.();
    expect(useNpcCaption.getState().caption?.line).toBe(tip);
    expect(useNpcCaption.getState().caption?.endsAt).toBe(deadline);
  });

  it("retires the current caption and ignores retirement and playback callbacks for older lines", () => {
    const finish = showNpcCaption({ ...direction, situationId: "street", streetMoment: true }, 1);
    const streetId = useNpcCaption.getState().caption!.id;
    retireNpcCaption(streetId);
    expect(useNpcCaption.getState().caption).toBeNull();
    finish?.();
    expect(useNpcCaption.getState().caption).toBeNull();

    showNpcCaption(tip, 1);
    retireNpcCaption(streetId);
    expect(useNpcCaption.getState().caption?.line).toBe(tip);
  });

  it("follows the conversation's translation and IPA settings and extends a local reveal", () => {
    expect(captionDetails(useStore.getState().settings)).toEqual({ translation: false, ipa: false });
    expect(captionDetails(useStore.getState().settings, true)).toEqual({ translation: true, ipa: false });
    useStore.getState().setSettings({ ipa: true, sayLt: true, sayIpa: false });
    expect(captionDetails(useStore.getState().settings)).toEqual({ translation: false, ipa: true });
    showNpcCaption(direction, 0);
    vi.advanceTimersByTime(4900);
    extendNpcCaption(direction, true);
    vi.advanceTimersByTime(1100);
    expect(useNpcCaption.getState().caption?.line).toBe(direction);
    useStore.getState().setSettings({ lt: true });
    expect(captionDetails(useStore.getState().settings)).toEqual({ translation: true, ipa: true });
  });

  it("exposes the natural translation on a separate caption button", () => {
    useStore.getState().setSettings({ lt: true });
    const markup = renderToStaticMarkup(createElement(NpcCaption, { line: tip }));
    expect(markup).toContain('class="npc-caption-nat"');
    expect(markup).toContain('aria-label="Natūralus vertimas"');
    expect(markup).toContain(tip.sentence.nat);
  });

  it("saves the real line ID, speaker, units and spoken form through the cards store and reload", () => {
    const saved = saveNpcCaption(tip);
    expect(saved).toMatchObject({ situationId: "s66-taxi", speakerId: "vinnie", sentence: { lineId: tip.key, units: tip.sentence.units } });
    expect(saved?.ipa).toBeTruthy();
    expect(useCards.getState().keys.has(cardKey(tip.sentence.en))).toBe(true);
    expect(saveNpcCaption(tip)?.id).toBe(saved?.id);
    expect(useCards.getState().cards).toHaveLength(1);
    const [reloaded] = parseCards(JSON.parse(JSON.stringify(useCards.getState().cards)));
    expect(savedCaptionSentence(reloaded)).toEqual(tip.sentence);
  });

  it("adds the caption source to a saved phrase without resetting its review history", () => {
    const legacy = useCards.getState().add(sentenceInput(direction.sentence, direction.situationId))!;
    useCards.getState().answer(legacy.id, true);
    const saved = saveNpcCaption(direction);
    expect(saved).toMatchObject({ id: legacy.id, box: 2, reviews: 1, sentence: { lineId: direction.key } });
    expect(useCards.getState().cards).toHaveLength(1);
  });
});
