// The scene card's story in Puerto Colibrí (src/ui/sceneStoryCore.ts) and its words (the layer's scene-intros.json).
import { describe, expect, it } from "vitest";
import STORIES from "../../src/content/scene-intros.json";
import { SITUATIONS } from "../../src/content/situations";
import { setVariety } from "../../src/convo/compose";
import { narrators, StoryPlayer, storySentence, storySteps, storyText, type StoryLine } from "../../src/ui/sceneStoryCore";

const table = STORIES as Record<string, StoryLine[]>;
const units = (s: string) => s.split(" | ");

describe("scene stories: words", () => {
  it("every story belongs to a situation with an intro", () => {
    const ids = new Set(SITUATIONS.filter((s) => s.intro).map((s) => s.id));
    for (const id of Object.keys(table)) expect(ids.has(id), id).toBe(true);
  });
  it("each line has as many gloss chunks as target chunks, and composes in both genders", () => {
    for (const [id, lines] of Object.entries(table)) for (const [i, l] of lines.entries()) {
      expect(units(l.lt).length, `${id} #${i}`).toBe(units(l.en).length);
      for (const g of ["m", "f"] as const) {
        const s = storySentence(l, g);
        expect(s.units.length, `${id} #${i}`).toBe(units(l.en).length);
        expect(storyText(l, "native", g), `${id} #${i}`).not.toMatch(/[{}|]/);
        expect(storyText(l, "target", g), `${id} #${i}`).not.toMatch(/[{}|]/);
      }
    }
  });
  it("the Lithuanian uses the en dash and „…“ quotes, and digits are spoken", () => {
    for (const [id, lines] of Object.entries(table)) for (const [i, l] of lines.entries()) {
      expect(l.nat, `${id} #${i}`).not.toMatch(/—|"/);
      if (/\d|\$/.test(l.en)) expect(l.say, `${id} #${i} needs say`).toBeTruthy();
      if (/\d/.test(l.nat)) expect(l.natSay, `${id} #${i} needs natSay`).toBeTruthy();
    }
  });
});

describe("scene stories: playing", () => {
  const lines: StoryLine[] = [
    { en: "You | are | {m:tired|f:tired}.", lt: "Tu | esi | {m:pavargęs|f:pavargusi}.", nat: "Tu {m:pavargęs|f:pavargusi}." },
    { en: "It's | 4:30.", lt: "Yra | 16.30.", nat: "16.30.", say: "It's four thirty.", natSay: "Šešiolika trisdešimt." },
  ];
  it("uses the neutral scene recording in the Spain variety", () => {
    setVariety("spain");
    try {
      expect(narrators()).toEqual({ target: "esn_narr", native: "lt_narr" });
    } finally {
      setVariety("default");
    }
  });
  it("reads the target, the learner's language, or each sentence in both", () => {
    expect(storySteps(lines, "target", "f").map((s) => s.text)).toEqual(["You are tired.", "It's four thirty."]);
    expect(storySteps(lines, "native", "f").map((s) => s.text)).toEqual(["Tu pavargusi.", "Šešiolika trisdešimt."]);
    expect(storySteps(lines, "both", "m").map((s) => `${s.line}${s.lang}`)).toEqual(["0target", "0native", "1target", "1native"]);
    expect(storySteps(lines, "both", "m", 1).length).toBe(2);
  });
  it("skips a clip that is not there and stops at once", async () => {
    const said: string[] = [];
    let release: (() => void) | null = null;
    const out = {
      hasClip: (_v: string, _s: number, t: string) => !t.startsWith("Tu"),
      play: (_v: string, _s: number, t: string, o: { signal?: AbortSignal }) => new Promise<boolean>((res) => {
        said.push(t); release = () => res(true); o.signal?.addEventListener("abort", () => res(false));
      }),
      stopped: 0,
      stop() { this.stopped++; },
    };
    const seen: (number | null)[] = [];
    const p = new StoryPlayer(out, (s) => seen.push(s ? s.line : null));
    const run = p.play(storySteps(lines, "both", "m"), false);
    await Promise.resolve();
    expect(said).toEqual(["You are tired."]);
    release!();
    await new Promise((r) => setTimeout(r, 0));
    expect(said).toEqual(["You are tired.", "It's four thirty."]); // the missing Lithuanian clip was skipped
    p.stop();
    await run;
    expect(out.stopped).toBe(1);
    expect(p.playing).toBe(false);
    expect(seen.at(-1)).toBe(null);
    expect(said.length).toBe(2);
  });
});
