import { expect, it } from "vitest";
import { loadAds } from "../../src/content/ads";
import type { Ad } from "../../src/content/ads/types";
import { AD_AWAY_SECONDS, AdRotation } from "../../src/game/ads/rotation";
import type { AdsSeen } from "../../src/state/adsSeen";

const [ad] = await loadAds();
const make = (id: string, fields: Partial<Ad> = {}): Ad => ({ ...ad, id, spots: ["poster"], ...fields });
const wall = { id: "wall", kind: "poster" } as const;
const next = { ...wall, id: "next" };
const seed = (initial: number) => {
  let state = initial;
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
};

it("rotates deterministically without repeats until the format's eligible ads are seen", () => {
  const ads = [make("one"), make("two"), make("three")];
  let saved: AdsSeen | undefined;
  const run = (rotation: AdRotation) => ads.map((_, i) => {
    const chosen = rotation.choose(wall, i * 45)!;
    rotation.mark(chosen);
    return chosen.id;
  });
  const first = new AdRotation(ads, saved, (value) => { saved = value; }, seed(91));
  const shown = run(first);
  expect(new Set(shown).size).toBe(3);
  expect(run(new AdRotation(ads, undefined, () => {}, seed(91)))).toEqual(shown);
  expect(first.choose(wall, 140)?.id).not.toBe(shown.at(-1));
  expect(saved?.version).toBe(1);
  expect(saved?.ids).toEqual(shown);
  expect(new AdRotation(ads, saved, () => {}, seed(88)).seen()).toEqual(shown);
});

it("does not recycle if a remaining unseen ad is reserved and never assigns an ad twice", () => {
  const one = make("one"), two = make("two", { spots: ["poster", "window"] });
  const third = { id: "shop", kind: "window" } as const;
  const rotation = new AdRotation([one, two], undefined, () => {}, seed(4));
  expect(rotation.place(wall, one, 0)).toBe(true);
  rotation.mark(one);
  expect(rotation.place(third, two, 0)).toBe(true);
  expect(rotation.choose(next, 1)).toBeUndefined();
  expect(rotation.place(next, two, 1)).toBe(false);
  expect(rotation.place(third, one, 1)).toBe(false);
  rotation.release(third.id);
  expect(rotation.choose(next, 2)).toBe(two);
});

it("requires two continuous near, visible seconds and waits forty seconds to expire", () => {
  const one = make("one");
  const rotation = new AdRotation([one], undefined, () => {}, seed(42));
  rotation.choose(wall, 0);
  rotation.observe(wall.id, true, true, 1);
  rotation.observe(wall.id, true, false, 2.8);
  rotation.observe(wall.id, true, true, 3);
  rotation.observe(wall.id, true, true, 4.9);
  expect(rotation.seen()).toEqual([]);
  rotation.observe(wall.id, true, true, 5);
  expect(rotation.seen()).toEqual(["one"]);
  rotation.observe(wall.id, false, false, 12);
  expect(rotation.expired(wall.id, 5 + AD_AWAY_SECONDS - 0.01)).toBe(false);
  expect(rotation.expired(wall.id, 5 + AD_AWAY_SECONDS)).toBe(true);
  expect(rotation.choose(wall, 45)).toBe(one);
});

it("weights the sponsor and unread course content, with at most one rare Tomas ad in a session", () => {
  const ordinary = make("ordinary");
  const local = make("local", { sponsor: "library", open: { course: "sm", kind: "song", id: "G01" } });
  const cameo = make("cameo", { subject: "tomas", spots: ["poster", "truck"] });
  const other = make("other", { subject: "tomas", spots: ["poster", "truck"] });
  const random = seed(912);
  const wins = { ordinary: 0, local: 0, cameo: 0, other: 0 };
  for (let i = 0; i < 500; i++) {
    const session = new AdRotation([ordinary, local, cameo, other], undefined, () => {}, random, () => false);
    const selected = session.choose({ ...wall, near: "library" }, 0)!;
    wins[selected.id as keyof typeof wins]++;
  }
  expect(wins.local).toBeGreaterThan(350);
  expect(wins.cameo + wins.other).toBeLessThan(25);
  const rotation = new AdRotation([ordinary, cameo, other], undefined, () => {}, seed(3));
  expect(rotation.place(wall, cameo, 0)).toBe(true);
  rotation.release(wall.id);
  expect(rotation.place(next, other, 1)).toBe(false);
  expect(rotation.choose({ id: "route", kind: "truck" }, 1)).toBeUndefined();
  expect(rotation.choose(next, 1)).toBe(ordinary);
});

it("prefers beach billboard ads at La Ola without duplicate placements", () => {
  const rental = make("rental", { sponsor: "car-rental", spots: ["billboard"] });
  const school = make("school", { sponsor: "surf-palapa", spots: ["billboard"] });
  const sea = make("sea", { subject: "game", picture: { kind: "render", ref: "sea" }, spots: ["billboard"] });
  const desert = { id: "desert-road-billboard", kind: "billboard" } as const;
  const surf = { id: "la-ola", kind: "billboard", near: "surf-palapa", preferSurf: true } as const;
  const rotation = new AdRotation([rental, school, sea], undefined, () => {}, () => 0);
  expect(rotation.place(desert, school, 0)).toBe(true);
  expect(rotation.choose(surf, 0)).toBe(sea);
  rotation.mark(sea);
  rotation.release(desert.id);
  expect(rotation.choose(surf, 41)).toBe(school);
});
