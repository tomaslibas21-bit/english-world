import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import type { Round } from "../src/game/gofish/logic";
import { resetGoFishUi, useGoFish } from "../src/game/gofish/store";
import GoFishOverlay from "../src/ui/GoFishOverlay";

vi.mock("../src/game/gofish/store", async (load) => {
  const store = await load<typeof import("../src/game/gofish/store")>();
  return { ...store, useGoFish: Object.assign(() => store.useGoFish.getState(), store.useGoFish) };
});

afterEach(resetGoFishUi);

const render = () => renderToStaticMarkup(createElement(GoFishOverlay, { touch: true }));
const round: Round = {
  deck: 0, turn: "learner", pond: [],
  hands: { learner: ["strawberry", "apple", "cookie", "pancake", "sandwich"], dan: [], nora: ["apple"] },
  pairs: { learner: ["cupcake"], nora: ["carrot"], dan: [] },
};

it("preserves the learner's matching slot through contact without displaying either matching card in hand", () => {
  const handSlot = { word: "apple", index: 1 };
  const landing = { word: "apple", owner: "learner" } as const;
  const handMarkup = () => render().match(/<div class="gofish-hand" .*?<\/div>/)?.[0] ?? "";

  useGoFish.setState({ round: { ...round, hands: { ...round.hands, nora: [], learner: [...round.hands.learner, "apple"] } },
    phone: true, step: "move", landing, handSlot });
  const reveal = handMarkup();
  expect(reveal).toContain('data-count="5"');
  const reserved = (reveal.match(/<button[^>]*data-reserved="true"[^>]*>/g) ?? []);
  expect(reserved).toHaveLength(1);
  expect(reserved[0]).toContain('aria-hidden="true"');
  expect(reserved[0]).toContain('disabled=""');
  expect(reveal).not.toContain('data-word="apple"');
  expect(reveal.indexOf('data-word="strawberry"')).toBeLessThan(reveal.indexOf("data-reserved"));
  expect(reveal.indexOf("data-reserved")).toBeLessThan(reveal.indexOf('data-word="cookie"'));

  const scored = { ...round, hands: { ...round.hands, nora: [], learner: round.hands.learner.filter((word) => word !== "apple") },
    pairs: { ...round.pairs, learner: [...round.pairs.learner, "apple"] } };
  useGoFish.setState({ round: scored, landing: null, handSlot: { ...handSlot, scored: true }, tallyPulse: "learner" });
  expect(handMarkup()).toBe(reveal);
  useGoFish.setState({ handSlot: null, tallyPulse: null });
  expect(handMarkup()).toContain('data-count="4"');
  expect(handMarkup()).not.toContain("data-reserved");
});

it("compacts both scored piles throughout the phone handoff and restores them at contact", () => {
  useGoFish.setState({ round, phone: true, mate: "apple", incoming: "apple" });
  expect(render().match(/data-compact="true"/g)).toHaveLength(2);
  useGoFish.setState({ mate: null, incoming: null, landing: { owner: "learner", word: "apple" } });
  const reveal = render();
  expect(reveal.match(/data-compact="true"/g)).toHaveLength(2);
  expect(reveal).toContain('data-slot="landing" data-word="apple"');
  useGoFish.setState({ landing: null, tallyPulse: "learner" });
  expect(render()).not.toContain("data-compact");
});
