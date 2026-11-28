import { describe, expect, it, vi } from "vitest";
import { PerspectiveCamera } from "three";
import { REACT_LINES } from "../src/content/reacts";
import { useStore } from "../src/state/store";
import type { TrafficCar } from "../src/game/ambient";
import { audio } from "../src/game/audio";
import { readingHold } from "../src/game/life/passingLine";
import { TownReactions } from "../src/game/life/townReactions";
import { ReactionSchedule } from "../src/game/life/reacts";

describe("town reaction schedule", () => {
  it("enforces the global, kind, and speaker cooldowns", () => {
    const schedule = new ReactionSchedule(() => 0);
    expect(schedule.say("honk", "driver-1", 0, false)?.kind).toBe("honk");
    expect(schedule.state().blockedUntil).toBe(20);
    expect(schedule.say("bump", "walker-1", 19.9, false)).toBeNull();
    expect(schedule.say("honk", "driver-2", 39.9, false)).toBeNull();
    expect(schedule.say("crashDriver", "driver-1", 40, false)).toBeNull();
    expect(schedule.say("honk", "driver-2", 40, false)?.speaker).toBe("driver-2");
    expect(schedule.say("crashDriver", "driver-1", 180, false)?.speaker).toBe("driver-1");
  });

  it.each([["boat", 180], ["swim", 240]] as const)("waits longer between %s reactions", (kind, wait) => {
    const schedule = new ReactionSchedule();
    expect(schedule.say(kind, "walker-1", 0, false)).not.toBeNull();
    expect(schedule.say(kind, "walker-2", wait - 0.1, false)).toBeNull();
    expect(schedule.say(kind, "walker-2", wait, false)).not.toBeNull();
  });

  it("respects suppression and the conversation cooldown even with forced reactions", () => {
    const schedule = new ReactionSchedule();
    expect(schedule.say("bump", "walker", 0, true, true)).toBeNull();
    schedule.conversation(true, 10);
    expect(schedule.say("bump", "walker", 12, false, true)).toBeNull();
    schedule.conversation(false, 18);
    expect(schedule.state().blockedUntil).toBe(38);
    expect(schedule.say("bump", "walker", 37.99, false, true)).toBeNull();
    expect(schedule.say("bump", "walker", 38, false)?.kind).toBe("bump");
  });

  it("deals each kind's lines once per bag and caps the session", () => {
    const schedule = new ReactionSchedule(() => 0.5);
    const draw = () => schedule.say("honk", "driver", 10, false, true)?.text;
    const bag = Array.from({ length: REACT_LINES.honk.length }, draw);
    expect(new Set(bag)).toEqual(new Set(REACT_LINES.honk.map((line) => line.en)));
    expect(draw()).not.toBe(bag.at(-1));
    while (schedule.state().count < 12) expect(draw()).toBeDefined();
    expect(schedule.say("bump", "walker", 500, false)).toBeNull();
    expect(schedule.say("bump", "walker", 500, false, true)).toBeNull();
  });

});

describe("reaction bubble lifetime", () => {
  const car = { hidden: 0, front: 1, index: 0, x: 0, lane: 0, dir: 1 } as TrafficCar;

  it("keeps the reaction through actual playback plus its reading hold", async () => {
    vi.useFakeTimers({ toFake: ["performance"] });
    let finish!: (played: boolean) => void;
    const clip = vi.spyOn(audio, "hasClip").mockReturnValue(true);
    const play = vi.spyOn(audio, "play").mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const horn = vi.spyOn(audio, "sfx").mockImplementation(() => {});
    const reactions = new TownReactions(() => false);
    try {
      const moving = { ...car };
      reactions.honk(moving);
      vi.advanceTimersByTime(350);
      reactions.observe(false);
      const line = useStore.getState().hud.reaction!;
      vi.advanceTimersByTime(10000);
      reactions.observe(false);
      expect(useStore.getState().hud.reaction).toBe(line);
      const camera = new PerspectiveCamera(60, 1, 0.1, 100);
      camera.position.set(0, 3, 8);
      camera.updateMatrixWorld();
      const anchored = reactions.position(line.id, camera, 400, 400);
      expect(anchored).not.toBeNull();
      moving.x = 50;
      expect(reactions.position(line.id, camera, 400, 400)).toEqual(anchored);
      finish(true);
      await vi.advanceTimersByTimeAsync(0);
      const hold = Math.round(readingHold(line.text) * 1000);
      vi.advanceTimersByTime(hold - 1);
      reactions.observe(false);
      expect(useStore.getState().hud.reaction).toBe(line);
      vi.advanceTimersByTime(2);
      reactions.observe(false);
      expect(useStore.getState().hud.reaction).toBeNull();
    } finally {
      reactions.clear();
      clip.mockRestore();
      play.mockRestore();
      horn.mockRestore();
      vi.useRealTimers();
    }
  });

  it("keeps a pinned reaction after playback fails until the second tap", async () => {
    vi.useFakeTimers({ toFake: ["performance"] });
    const clip = vi.spyOn(audio, "hasClip").mockReturnValue(true);
    const play = vi.spyOn(audio, "play").mockResolvedValue(false);
    const horn = vi.spyOn(audio, "sfx").mockImplementation(() => {});
    const reactions = new TownReactions(() => false);
    try {
      reactions.honk(car);
      vi.advanceTimersByTime(350);
      reactions.observe(false);
      const line = useStore.getState().hud.reaction!;
      expect(line.passing.tap()).toBe("pin");
      await vi.advanceTimersByTimeAsync(60000);
      reactions.observe(false);
      expect(useStore.getState().hud.reaction).toBe(line);
      expect(line.passing.tap()).toBe("dismiss");
      reactions.dismiss(line.id);
      expect(useStore.getState().hud.reaction).toBeNull();
    } finally {
      reactions.clear();
      clip.mockRestore();
      play.mockRestore();
      horn.mockRestore();
      vi.useRealTimers();
    }
  });
});
