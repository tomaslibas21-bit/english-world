import { afterEach, describe, expect, it, vi } from "vitest";
import { StreetLife, useStreet } from "../src/game/street/StreetLife";
import type { StreetCharacter } from "../src/game/street/StreetLife";

const line = {
  key: "passing", sentence: { en: "Hey!", nat: "Labas!", say: "Hey!", units: [] },
  voice: "voice", gender: "f" as const,
};
const step = (life: StreetLife, seconds: number) => Reflect.get(life, "updateActivity").call(life, seconds);
afterEach(() => useStreet.setState({ bubble: null, lightChatter: null }));

describe("overheard street lines", () => {
  it("starts its reading hold after playback and leaves the second speaker queued", async () => {
    const life = new StreetLife();
    let finish!: (value: typeof line) => void;
    const spoken = new Promise<typeof line>((resolve) => { finish = resolve; });
    const sayLine = vi.fn().mockReturnValueOnce(spoken).mockResolvedValue(line);
    Object.assign(life, { dialogue: { sayLine, cancel: vi.fn() } });
    const snippet = { id: "test", lines: [line, { ...line, key: "second" }], speaker: {} as StreetCharacter };
    const run = Reflect.get(life, "runBubbles").call(life, snippet) as Promise<void>;
    step(life, 20);
    expect(useStreet.getState().bubble?.line.key).toBe("passing");
    finish(line);
    await Promise.resolve();
    step(life, 4.99);
    expect(useStreet.getState().bubble?.line.key).toBe("passing");
    step(life, 0.02);
    await Promise.resolve();
    expect(useStreet.getState().bubble?.line.key).toBe("second");
    Reflect.get(life, "clearChatter").call(life);
    await run;
  });

  it("keeps a tapped line pinned and dismisses it without starting the next speaker", async () => {
    const life = new StreetLife();
    const sayLine = vi.fn().mockResolvedValue(line);
    const hold = vi.fn();
    Object.assign(life, { dialogue: { sayLine, cancel: vi.fn() } });
    const person = {} as StreetCharacter;
    const snippet = {
      id: "test", lines: [line, { ...line, key: "second" }],
      pair: { members: [{ person, gender: "f" }, { person, gender: "m" }], hold },
    };
    const run = Reflect.get(life, "runBubbles").call(life, snippet) as Promise<void>;
    await Promise.resolve();
    const bubble = useStreet.getState().bubble!;
    bubble.passing.tap();
    bubble.translate();
    step(life, 120);
    await Promise.resolve();
    expect(useStreet.getState().bubble?.translated).toBe(true);
    expect(useStreet.getState().bubble?.passing.pinned).toBe(true);
    expect(sayLine).toHaveBeenCalledOnce();
    expect(hold).toHaveBeenLastCalledWith(Infinity);
    bubble.passing.tap();
    bubble.translate();
    await run;
    expect(useStreet.getState().bubble).toBeNull();
    expect(sayLine).toHaveBeenCalledOnce();
    expect(hold).toHaveBeenLastCalledWith(0.35);
  });
});
