import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Session } from "../src/game/session";
import { loadSituation } from "../src/content/situations/catalog";
import { audio } from "../src/game/audio";
import { showConversationEvent } from "../src/game/convEvents";
import { DEFAULT_SETTINGS, EMPTY_CONV, migrateSettings, useStore } from "../src/state/store";
import { emptyProgress } from "../src/state/progress";
import * as speech from "../src/convo/speech";
import { audioDiagnosticsPaused } from "../src/convo/audioDiagnostics";

vi.mock("../src/game/audio", () => ({
  audio: { names: [], play: vi.fn().mockResolvedValue(true), prefetch: vi.fn().mockResolvedValue(undefined), stop: vi.fn(), sfx: vi.fn(), clipDuration: vi.fn() },
}));
vi.mock("../src/convo/speech", async (importOriginal) => ({
  ...await importOriginal<typeof import("../src/convo/speech")>(),
  speechSupported: vi.fn(() => true),
  createSpeechAttempt: vi.fn(),
}));
vi.mock("../src/convo/audioDiagnostics", () => ({ audioDiagnosticsPaused: vi.fn(() => false) }));

let session: Session;
let doc: EventTarget & { visibilityState: string };
const attempts: { options: speech.SpeechOptions; start: ReturnType<typeof vi.fn>; finish: ReturnType<typeof vi.fn>; dispose: ReturnType<typeof vi.fn> }[] = [];
// (a conversation's file is loaded before its session starts: src/content/situations/catalog.ts)
beforeAll(async () => { for (const id of ["s35-gym", "s84-date"]) await loadSituation(id); });
beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  attempts.length = 0;
  doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
  vi.stubGlobal("document", doc);
  vi.mocked(speech.speechSupported).mockReturnValue(true);
  vi.mocked(audioDiagnosticsPaused).mockReturnValue(false);
  vi.mocked(audio.play).mockResolvedValue(true);
  vi.mocked(speech.createSpeechAttempt).mockImplementation(options => {
    let running = false;
    const attempt = {
      options,
      start: vi.fn(() => { running = true; options.onUpdate({ status: "listening", heard: "" }); }),
      finish: vi.fn(() => { running = false; }),
      stop: vi.fn(() => { running = false; }),
      dispose: vi.fn(() => { running = false; }),
      get running() { return running; },
    };
    attempts.push(attempt);
    return attempt;
  });
  useStore.setState({ settings: { ...DEFAULT_SETTINGS }, progress: emptyProgress(), conv: { ...EMPTY_CONV }, hud: { ...useStore.getState().hud, panel: null } });
  session = new Session("s35-gym", { npcTalk() {}, onEvent() {}, onEnd() {} });
});
afterEach(() => {
  session.close();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
/** Start the conversation and close its scene card at once (src/ui/SceneIntro.tsx), as a learner who taps it. */
function beginPastScene() {
  const begin = session.begin();
  useStore.getState().setConv({ introOpen: false });
  return begin;
}
async function opening() {
  const begin = beginPastScene();
  // The NPC line awaits audio plus a 160 ms sentence gap; stop before the 250 ms microphone timer.
  while (useStore.getState().conv.phase === "npc") await vi.advanceTimersByTimeAsync(160);
  await begin;
  expect(useStore.getState().conv.phase).toBe("you");
  expect(attempts).toHaveLength(0);
}
function hidden(value: boolean) {
  doc.visibilityState = value ? "hidden" : "visible";
  doc.dispatchEvent(new Event("visibilitychange"));
}

describe("the scene card", () => {
  it("uses the keeper's return greeting after a completion", async () => {
    const id = "x05-lighthouse-keeper";
    await loadSituation(id);
    const hooks = { npcTalk() {}, onEvent() {}, onEnd() {} };
    session.close();
    session = new Session(id, hooks);
    expect(session.conv.start().lines[0].lineId).toBe("k_welcome");
    session.close();
    session = new Session(id, hooks);
    expect(session.conv.start().lines[0].lineId).toBe("k_welcome");
    session.close();
    useStore.getState().updateProgress((p) => { p.sits[id].completions = 1; });
    session = new Session(id, hooks);
    expect(session.conv.start().lines[0].lineId).toBe("k_again");
  });

  it.each([true, false])("waits for the start action, even with no scene text (intro=%s)", async hasIntro => {
    if (!hasIntro) session.sit = { ...session.sit, intro: undefined };
    const begin = session.begin();
    expect(useStore.getState().conv.introOpen).toBe(true);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(vi.mocked(audio.play)).not.toHaveBeenCalled();
    expect(useStore.getState().conv).toMatchObject({ introOpen: true, transcript: [] });
    useStore.getState().setConv({ introOpen: false });
    while (useStore.getState().conv.phase === "npc") await vi.advanceTimersByTimeAsync(160);
    await begin;
    expect(vi.mocked(audio.play)).toHaveBeenCalled();
  });

  it("closing the conversation cancels the pending first line", async () => {
    const begin = session.begin();
    session.close();
    await begin;
    expect(vi.mocked(audio.play)).not.toHaveBeenCalled();
    expect(useStore.getState().conv.introOpen).toBe(false);
  });
});

describe("automatic-only learner microphone", () => {
  it("starts only after NPC playback and the normal delay, including saved manual-only learners", async () => {
    useStore.setState({ settings: migrateSettings({ v: 4, autoListen: false }) });
    let complete!: (ok: boolean) => void;
    vi.mocked(audio.play).mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }));
    const begin = beginPastScene();
    await vi.advanceTimersByTimeAsync(1000);
    expect(useStore.getState().conv.phase).toBe("npc");
    expect(attempts).toHaveLength(0);
    complete(true);
    while (useStore.getState().conv.phase === "npc") await vi.advanceTimersByTimeAsync(160);
    await begin;
    await vi.advanceTimersByTimeAsync(249);
    expect(attempts).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(attempts).toHaveLength(1);
    expect(attempts[0].start).toHaveBeenCalledOnce();
    expect(useStore.getState().conv.mic.status).toBe("listening");
    expect(audio.sfx).not.toHaveBeenCalledWith("listen");
  });

  it.each(["typing", "panel", "hidden", "hidden-before-event", "choices", "npc", "close", "diagnostic"])("does not start a queued mic after %s", async mode => {
    await opening();
    if (mode === "typing") useStore.getState().setConv({ typing: true });
    if (mode === "panel") useStore.getState().setHud({ panel: "settings" });
    if (mode === "hidden") hidden(true);
    if (mode === "hidden-before-event") doc.visibilityState = "hidden";
    if (mode === "choices") useStore.getState().setConv({ speechChoices: ["I can", "I can't"] });
    if (mode === "npc") useStore.getState().setConv({ phase: "npc" });
    if (mode === "close") session.close();
    if (mode === "diagnostic") vi.mocked(audioDiagnosticsPaused).mockReturnValue(true);
    await vi.advanceTimersByTimeAsync(1500);
    expect(attempts).toHaveLength(0);
    if (mode === "choices") expect(useStore.getState().conv.speechChoices).toEqual(["I can", "I can't"]);
  });

  it("rejects explicit retries behind a panel or in a hidden page", async () => {
    await opening();
    useStore.getState().setHud({ panel: "settings" });
    session.listen();
    useStore.getState().setHud({ panel: null });
    doc.visibilityState = "hidden";
    session.listen();
    expect(attempts).toHaveLength(0);
  });

  it.each(["typing", "panel", "hidden"])("releases active capture on %s and waits for a retry after return", async mode => {
    await opening();
    await vi.advanceTimersByTimeAsync(250);
    const first = attempts[0];
    if (mode === "typing") useStore.getState().setConv({ typing: true });
    if (mode === "panel") useStore.getState().setHud({ panel: "help" });
    if (mode === "hidden") hidden(true);
    expect(first.dispose).toHaveBeenCalledOnce();
    expect(useStore.getState().conv.mic.status).toBe("off");
    if (mode === "typing") useStore.getState().setConv({ typing: false });
    if (mode === "panel") useStore.getState().setHud({ panel: null });
    if (mode === "hidden") hidden(false);
    await vi.advanceTimersByTimeAsync(2000);
    expect(attempts).toHaveLength(1);
    session.listen();
    expect(attempts).toHaveLength(2);
    expect(useStore.getState().conv.mic.status).toBe("listening");
  });

  it("keeps the retry and finish buttons usable after permission denial, including a return from typing", async () => {
    await opening();
    await vi.advanceTimersByTimeAsync(250);
    attempts[0].options.onUpdate({ status: "denied", heard: "", error: "not-allowed" });
    await vi.advanceTimersByTimeAsync(5000);
    expect(attempts).toHaveLength(1); // no permission-prompt loop
    expect(useStore.getState().conv.mic.status).toBe("denied");
    useStore.getState().setConv({ typing: true, speechChoices: ["old choice"] });
    session.listen();
    expect(attempts).toHaveLength(2);
    expect(useStore.getState().conv.typing).toBe(false);
    expect(useStore.getState().conv.speechChoices).toBeUndefined();
    session.finishListening();
    expect(attempts[1].finish).toHaveBeenCalledOnce();
  });

  it("cancels active capture and ignores late callbacks after close", async () => {
    await opening();
    await vi.advanceTimersByTimeAsync(250);
    const first = attempts[0];
    session.close();
    expect(first.dispose).toHaveBeenCalledOnce();
    first.options.onCommit("Friday, please.", []);
    first.options.onUpdate({ status: "listening", heard: "late" });
    session.listen();
    hidden(true); hidden(false);
    await vi.advanceTimersByTimeAsync(2000);
    expect(attempts).toHaveLength(1);
    expect(useStore.getState().conv.phase).toBe("ended");
    expect(useStore.getState().conv.transcript.filter(l => l.who === "you")).toHaveLength(0);
  });

  it("keeps unsupported browsers in typing without opening capture", async () => {
    vi.mocked(speech.speechSupported).mockReturnValue(false);
    await opening();
    await vi.advanceTimersByTimeAsync(2000);
    session.listen();
    expect(attempts).toHaveLength(0);
    expect(useStore.getState().conv.typing).toBe(true);
    expect(useStore.getState().conv.mic.status).toBe("unsupported");
  });

  it("automatically retries a first unrecognized spoken answer after its existing delay", async () => {
    await opening();
    await vi.advanceTimersByTimeAsync(250);
    const answer = session.submit("zxqvpl zrqv", [], "voice");
    await vi.advanceTimersByTimeAsync(0);
    await answer;
    expect(useStore.getState().conv.phase).toBe("you");
    expect(useStore.getState().conv.misses).toBe(1);
    await vi.advanceTimersByTimeAsync(1399);
    expect(attempts).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(attempts).toHaveLength(2);
  });

  it("finishes repeat practice in the same turn without submitting an answer", async () => {
    await opening();
    const before = useStore.getState().conv;
    await session.practice("Friday, please.", "Friday, please.");
    expect(useStore.getState().conv).toMatchObject({ mic: { status: "off" }, practice: { status: "listening" } });
    expect(attempts).toHaveLength(1);
    session.stopPractice();
    expect(attempts[0].finish).toHaveBeenCalledOnce();
    attempts[0].options.onCommit("Friday please", []);
    await vi.advanceTimersByTimeAsync(1500);

    const after = useStore.getState().conv;
    expect(after).toMatchObject({
      phase: "you", stepId: before.stepId, practice: { status: "done", result: { verdict: "great" } },
    });
    expect(after.transcript).toBe(before.transcript);
    expect(after.bestPhrase).toBe(before.bestPhrase);
    expect(attempts).toHaveLength(1);
    expect(audio.sfx).not.toHaveBeenCalledWith("success");
  });
});


describe("opt-in dialogue cues", () => {
  it("keeps an ordinary scene on the learner's turn when a listening attempt hears nothing", async () => {
    await opening();
    await vi.advanceTimersByTimeAsync(250);
    const before = useStore.getState().conv;
    attempts[0].options.onUpdate({ status: "nothing", heard: "" });
    expect(useStore.getState().conv).toMatchObject({
      phase: "you", transcript: before.transcript, stepId: before.stepId, mic: { status: "nothing" },
    });
    expect(audio.play).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])("handles the date's delayed cues and rescues mic silence (buzz heard=%s)", async buzzHeard => {
    session.close();
    session = new Session("s84-date", { npcTalk() {}, onEvent: showConversationEvent, onEnd() {} });
    const date = session.conv.sit;
    session.conv.sit = {
      ...date,
      init: (c) => {
        date.init?.(c);
        // Start just before the camera mishap.
        Object.assign(c.s, {
          greeted: true, opening: "meet", askDrinks: false, topics: [], quick: false, mishap: "phone",
          spicy: ["spicy_red_flag"],
          replies: { first_impression: "glad", first_lou: "likes", food_order: "chowder", share_starter: "yes" },
        });
      },
    };

    let finishPhone!: (ok: boolean) => void;
    vi.mocked(audio.play).mockResolvedValueOnce(true)
      .mockImplementationOnce(() => new Promise(resolve => { finishPhone = resolve; }));
    const begin = beginPastScene();
    await vi.advanceTimersByTimeAsync(160);
    expect(audio.play).toHaveBeenLastCalledWith(expect.any(String), expect.any(Number), expect.stringContaining("I really like"), expect.any(Object));
    await vi.advanceTimersByTimeAsync(799);
    expect(audio.sfx).not.toHaveBeenCalledWith("ring");
    if (buzzHeard) {
      await vi.advanceTimersByTimeAsync(1);
      expect(audio.sfx).toHaveBeenCalledWith("ring");
    }
    finishPhone(true);
    await vi.advanceTimersByTimeAsync(160);
    await begin;
    expect(vi.mocked(audio.sfx).mock.calls.filter(([sound]) => sound === "ring")).toHaveLength(buzzHeard ? 1 : 0);

    const first = session.submit("Is Lou okay?");
    await vi.advanceTimersByTimeAsync(320);
    await first;

    const beforePause = session.submit("What does Lou think?");
    await vi.advanceTimersByTimeAsync(160 + 949);
    expect(useStore.getState().conv.phase).toBe("npc");
    expect(audio.play).not.toHaveBeenLastCalledWith(expect.any(String), expect.any(Number), expect.stringContaining("Even the forks"), expect.any(Object));
    await vi.advanceTimersByTimeAsync(1);
    expect(audio.play).toHaveBeenLastCalledWith(expect.any(String), expect.any(Number), expect.stringContaining("Even the forks"), expect.any(Object));
    expect(attempts).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(160 + 250);
    await beforePause;

    const { transcript, stepId } = useStore.getState().conv;
    const spark = session.conv.s.spark;
    expect(stepId).toBe("awkward_pause");
    expect(attempts).toHaveLength(1);
    attempts[0].options.onUpdate({ status: "nothing", heard: "" });
    expect(session.conv.s.replies.awkward_pause).toBe("pass");
    expect(session.conv.s.spark).toBe(spark);
    expect(session.conv.lastTurn[0].lineId).toBe("mh_pause_self");
    expect(session.conv.step).toBe("spicy_red_flag");
    expect(attempts[0].dispose).toHaveBeenCalledOnce();
    expect(session.conv.silence()).toBeUndefined();
    expect(useStore.getState().conv.transcript.filter(line => line.who === "you")).toEqual(transcript.filter(line => line.who === "you"));
  });
});
