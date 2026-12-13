import { describe, expect, it } from "vitest";
import { chooseDeckFiles, deckFileOf, finishedCourseTexts, mixPhrases, RECENT_DAYS, STARTER_WITH_COURSE } from "../src/game/road/coursePhrases";
import type { Phrase } from "../src/game/road/words";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 14);
const phrase = (id: string, f = id): Phrase => ({ id, f, p: f, topic: "t", words: f.split(" "), t: f.split(" ").map((_, i) => [i, i + 1] as const), fClip: "ph-0000000000.mp3", pClip: "ph-0000000000.mp3", src: id });
const seeded = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe("what the learner finished in the course", () => {
  it("takes the read or heard stories and book chapters, newest first, and nothing else", () => {
    const texts = finishedCourseTexts({
      "stories:TOM-003": { first: 1, last: 2, opens: 1, read: NOW - 3 * DAY },
      "books:BOOK-CANT-02": { first: 1, last: 2, opens: 1, heard: NOW - DAY, read: NOW - 2 * DAY },
      "stories:CL01": { first: 1, last: 2, opens: 3 },
      "songs:G01": { read: NOW },
      "game:s72-cafe": { read: NOW },
      "books:../x": { read: NOW },
    });
    expect(texts.map((t) => [t.key, t.section, t.id])).toEqual([
      ["books:BOOK-CANT-02", "knygos", "BOOK-CANT-02"],
      ["stories:TOM-003", "stories", "TOM-003"],
    ]);
    expect(texts[0].at).toBe(NOW - 2 * DAY);
  });

  it("reads a chapter's phrases in the learner's edition, else in the other", () => {
    const both = new Set(["BOOK-CANT-02", "BOOK-CANT-02.easy"]);
    const text = { key: "books:BOOK-CANT-02", section: "knygos" as const, id: "BOOK-CANT-02", at: NOW };
    expect(deckFileOf(text, both, "easy")).toBe("BOOK-CANT-02.easy");
    expect(deckFileOf(text, both, "author")).toBe("BOOK-CANT-02");
    expect(deckFileOf(text, new Set(["BOOK-CANT-02"]), "easy")).toBe("BOOK-CANT-02");
    expect(deckFileOf({ ...text, section: "stories", id: "CL01" }, both, "easy")).toBeUndefined();
  });

  it("draws on the newest eight of the last two weeks and up to six older texts", () => {
    const texts = Array.from({ length: 20 }, (_, i) => ({ key: `stories:T${i}`, section: "stories" as const, id: `T${i}`, at: NOW - i * 2 * DAY }));
    const available = new Set(texts.map((t) => t.id));
    const { recent, earlier } = chooseDeckFiles(texts, available, "easy", NOW, seeded());
    expect(recent).toEqual(["T0", "T1", "T2", "T3", "T4", "T5", "T6", "T7"].filter((_, i) => i * 2 <= RECENT_DAYS));
    expect(earlier).toHaveLength(6);
    expect(earlier.every((id) => !recent.includes(id))).toBe(true);
  });
});

describe("the drive's mix", () => {
  const starter = Array.from({ length: 200 }, (_, i) => phrase(`s${i}`, `Starter phrase ${i}`));
  it("keeps the whole starter deck while the course gives little", () => {
    expect(mixPhrases(starter, [phrase("c1", "Hola amigo")], seeded())).toHaveLength(201);
  });
  it("lets the course lead once it gives enough, without repeats", () => {
    const course = Array.from({ length: 120 }, (_, i) => phrase(`c${i}`, `Course phrase ${i % 100}`));
    const mixed = mixPhrases(starter, course, seeded());
    expect(mixed.slice(0, 100).every((p) => p.id.startsWith("c"))).toBe(true);
    expect(mixed.filter((p) => p.id.startsWith("s"))).toHaveLength(STARTER_WITH_COURSE);
    expect(mixed).toHaveLength(100 + STARTER_WITH_COURSE);
  });
});
