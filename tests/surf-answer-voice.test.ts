// The learner's answer in the surf lesson (owner, 27 Nov 2026: an answer seemed to come back in the instructor's
// voice): a spoken answer is not said again; a tapped one is said in the coach voice of the learner's gender, which
// is never the instructor's own voice.
import { afterEach, describe, expect, it, vi } from "vitest";
import { SURF } from "../src/content/surf";
import { loadSituation } from "../src/content/situations/catalog";
import { NPCS } from "../src/content/npcs";
import { coachVoice, npcVoice } from "../src/content/voices";
import { audio } from "../src/game/audio";
import { SURF_SPOT } from "../src/game/world/surf";
import { SurfPlay } from "../src/game/surf/play";
import { useSurf } from "../src/game/surf/store";
import { useStore } from "../src/state/store";
import { roleFor } from "../tools/casting";

const answer = (play: SurfPlay, cue: string, spoken: boolean) => (play as unknown as { answer(c: string, s: boolean): number }).answer(cue, spoken);

describe("the surf lesson's answer voice", () => {
  const before = useStore.getState().progress;
  afterEach(() => { vi.restoreAllMocks(); useStore.setState({ progress: before }); });

  it.each(["m", "f"] as const)("a tapped answer is said in the %s coach voice; a spoken one is not said again", async (gender) => {
    await loadSituation(SURF.situation);
    useStore.setState({ progress: { ...before, profile: { name: "T", surname: "", gender, look: {} as never, lookId: gender + "1" } } });
    const played = vi.spyOn(audio, "play").mockResolvedValue(true);
    vi.spyOn(audio, "clipDuration").mockReturnValue(0.8);
    const game = { add: () => {}, player: () => ({}), splash: () => {}, rig: { cam: { aspect: 1 } } };
    const play = new SurfPlay(SURF_SPOT, SURF, game as unknown as ConstructorParameters<typeof SurfPlay>[2], () => {});
    expect(answer(play, "a_ok", true)).toBeLessThan(0.5);
    expect(played).not.toHaveBeenCalled();
    expect(answer(play, "a_ok", false)).toBe(0.8);
    expect(played).toHaveBeenCalledTimes(1);
    expect(played.mock.calls[0][0]).toBe(coachVoice(gender));
    expect(played.mock.calls[0][0]).not.toBe(npcVoice(NPCS[SURF.npc]));
    play.stopListening();
  });

  it("invalidates a direction that is still loading when the rider completes it", async () => {
    const ui = useSurf.getState();
    await loadSituation(SURF!.situation);
    const voice = vi.spyOn(audio, "play").mockResolvedValue(false);
    vi.spyOn(audio, "clipDuration").mockReturnValue(null);
    vi.spyOn(audio, "getState").mockReturnValue("loading");
    const game = { add: () => {}, player: () => ({}), splash: () => {}, rig: { cam: { aspect: 1 } } };
    const play = new SurfPlay(SURF_SPOT, SURF, game as unknown as ConstructorParameters<typeof SurfPlay>[2], () => {});
    Object.assign(play, { logic: { phase: "ride" } });
    const speech = play as unknown as { say(cue: string): number; endRideCue(): void };
    try {
      speech.say("lean_left");
      expect(useSurf.getState().line?.cue).toBe("lean_left");
      expect(voice).toHaveBeenCalledTimes(1);
      const opts = voice.mock.calls[0][3];
      expect(opts).toMatchObject({ optional: true, recordingOnly: true });
      expect(opts?.signal?.aborted).toBe(false);
      speech.endRideCue();
      expect(opts?.signal?.aborted).toBe(true);
    } finally {
      useSurf.setState(ui);
    }
  });

  it("records the coach voices with voices other than Maren's", () => {
    const maren = roleFor(npcVoice(NPCS[SURF.npc]))?.voice;
    expect(maren).toBeTruthy();
    expect(roleFor(coachVoice("f"))?.voice).not.toBe(maren);
    expect(roleFor(coachVoice("m"))?.voice).not.toBe(maren);
  });
});
