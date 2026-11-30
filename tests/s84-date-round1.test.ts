import { describe, expect, it } from "vitest";
import { date } from "../src/content/situations/s84-date";
import { compose } from "../src/convo/compose";
import { NPCS } from "../src/content/npcs";
import { playSim } from "../tools/sim-play";

const auto = date.sims!.find(({ name }) => name.startsWith("friendly date:"))!.auto!;
function play(answers: Record<string, string> = {}, state: Record<string, unknown> = {}, seed = 1, datePartner = "emma") {
  return playSim(date, {
    name: "Round 1 regression",
    turns: ["Nice to meet you too."],
    auto: { ...auto, ...answers },
    setup: (s) => Object.assign(s, state),
    expect: { complete: true },
  }, seed, { visits: 0, datePartner });
}

function lines(run: ReturnType<typeof play>) {
  return [...run.start.lines, ...run.turns.flatMap((turn) => turn.out.lines)];
}

describe("s84 first date", () => {
  it.each([["sam", "f", "pavėlavęs!"], ["emma", "m", "pavėlavusi!"]] as const)(
    "uses %s's gender for both late openings with a %s learner", (npc, addressee, gloss) => {
      for (const line of date.lines!.open_late as import("../src/content/types").SentSrc[]) {
        const sentence = compose(line, {}, { look: () => undefined, addressee, speaker: NPCS[npc].gender });
        expect(sentence.units.find((unit) => unit.en === "late!")?.lt).toBe(gloss);
      }
    },
  );

  it("draws three topics, one mishap and two distinct spicy questions on every visit", () => {
    for (const [seed, who] of [[1, "emma"], [3, "sam"], [7, "emma"], [12, "sam"]] as const) {
      const run = play({}, {}, seed, who);
      const seen = run.turns.map((turn) => turn.waiting);
      const state = run.conv.s;
      expect(seen).toContain("drinks");
      expect(seen).toContain("qf");
      expect(new Set(seen.filter((step) => step.startsWith("topic_"))).size).toBe(3);
      expect(new Set(seen.filter((step) => step.startsWith("mishap_"))).size).toBe(1);
      expect(new Set(seen.filter((step) => step.startsWith("spicy_"))).size).toBe(2);
      expect(new Set(seen.filter((step) => step.startsWith("lightning_"))).size).toBe(2);
      expect(state.dayAgreed).toBe(true);
      expect(run.conv.ended).toBe(true);
      expect(new Set(lines(run).map((line) => line.npc))).toEqual(new Set([who]));
    }
  });

  it("uses the alcohol-free drinks reaction even with a water order and counts asking back once", () => {
    const run = play({ drinks: "No alcohol for me, thanks. A glass of water for me. And you?" });
    const ids = lines(run).map((line) => line.lineId);
    expect(ids).toContain("mh_drinks_company");
    expect(ids).not.toContain("mh_drinks_glance");
    expect(run.conv.s.drink).toBe("water");
    expect(run.conv.s.sparkMoments.filter((moment: string) => moment === "drinks")).toHaveLength(1);
  });

  it("scores separate moments once and keeps a returned compliment during the pause to one point", () => {
    const run = play({
      job: "I'm a nurse. And you?", topic_job: "What's your pick?",
      mishap_spill: "Here, take my napkin.", spill_retry: "I'll hold the glass.",
      awkward_pause: "I like your laugh. You look great!",
      dessert: "Two spoons",
    }, { topics: ["job", "hobby", "music"], mishap: "spill", checkMove: "scissors" });
    const { spark, sparkMoments } = run.conv.s;
    expect(spark).toBe(new Set(sparkMoments).size);
    for (const moment of ["topic_job", "mishap", "awkward_pause", "dessert", "check"]) {
      expect(sparkMoments.filter((id: string) => id === moment)).toHaveLength(1);
    }
  });

  it("self-rescues once on a pass, with no spark for the pause", () => {
    const run = play({ awkward_pause: "You go first." });
    expect(lines(run).filter((line) => line.lineId === "mh_pause_self")).toHaveLength(1);
    expect(run.conv.s.sparkMoments).not.toContain("awkward_pause");
    expect(run.conv.completed).toBe(true);
  });

  it("keeps the selected dessert when a side reply prompts the offer again", () => {
    let compared = false;
    const sim = date.sims!.find(({ name }) => name.startsWith("friendly date:"))!;
    const run = playSim(date, sim, 3, {
      onTurn: (conv, _turn, out) => {
        if (compared || conv.step !== "dessert") return;
        const offer = out.lines.find((line) => line.lineId === "mh_dessert_offer");
        expect(offer?.variant).toBe(conv.s.dessertOffer);
        const repeated = conv.input("Wow.").lines.find((line) => line.lineId === "mh_dessert_offer");
        expect(repeated?.variant).toBe(offer!.variant);
        expect(repeated?.sentence.en).toBe(offer!.sentence.en);
        compared = true;
      },
    });
    expect(compared).toBe(true);
    expect(run.conv.completed).toBe(true);
  });

  it("rethrows on a draw, then settles the check once", () => {
    const run = play({ check_tie: "Let's go again." }, { checkMove: "rock" });
    expect(run.conv.s.checkDraws).toBeGreaterThanOrEqual(1);
    expect(run.turns.filter((turn) => turn.waiting === "check_throw").length).toBeGreaterThan(1);
    expect(run.turns.filter((turn) => turn.waiting === "check_result")).toHaveLength(1);
    expect(run.conv.s.checkDone).toMatch(/^(learner|partner)$/);
    expect(lines(run).filter((line) => line.lineId === "mh_check_game")).toHaveLength(1);
    expect(lines(run).some((line) => line.lineId === "mh_check_again")).toBe(true);
  });

  it("does not move a declined second date to scheduling", () => {
    const run = play({ looking_for: "Nothing serious", again_coffee: "No, thanks." });
    expect(run.conv.s.ending).toBe("different");
    expect(run.conv.s.declined).toBe(true);
    expect(run.conv.s.dayAgreed).toBeUndefined();
    expect(run.turns.some((turn) => turn.waiting === "day")).toBe(false);
    expect(lines(run).slice(-3).map((line) => line.lineId)).toEqual(["no_pressure", "mh_end_decline", "good_night"]);
    expect(run.conv.completed).toBe(false);
    expect(run.conv.ended).toBe(true);
    expect(run.conv.checklist().find((item) => item.lt === "Susitark vėl susitikti")?.done).toBe(false);
  });

  it("reveals a draw before offering a split and never chooses a payer before settlement", () => {
    const run = play({}, { checkMove: "rock" });
    const check = run.turns.find((turn) => turn.waiting === "check_throw")!;
    expect(check.out.lines.map((line) => line.lineId)).toEqual(["mh_check_pick_rock", "mh_check_tie"]);
    const tied = run.turns.find((turn) => turn.waiting === "check_tie")!;
    expect(tied.out.lines.map((line) => line.lineId).slice(0, 2)).toEqual(["mh_check_split", "deal"]);
    expect(run.conv.s.checkResult).toBeUndefined();
    expect(run.conv.s.checkDone).toBe("split");
  });

  it("does not award spark for proposing the game until the first throw", () => {
    const sim = date.sims!.find(({ name }) => name.startsWith("friendly date:"))!;
    let sawThrow = false;
    const run = playSim(date, sim, 3, {
      onTurn: (conv) => {
        if (!sawThrow && conv.step === "check_throw") {
          sawThrow = true;
          expect(conv.s.sparkMoments).not.toContain("check");
        }
      },
    });
    expect(sawThrow).toBe(true);
    expect(run.conv.s.sparkMoments.filter((id: string) => id === "check")).toHaveLength(1);
  });

  it("admits once when the learner asks back and gives them a second turn to answer", () => {
    const run = play({ looking_for: "And you?", looking_reply: "Something serious." });
    expect(run.turns.some((turn) => turn.waiting === "looking_reply")).toBe(true);
    expect(run.conv.s.lookingFor).toBe("serious");
    expect(lines(run).filter((line) => line.lineId === "mh_intent_admit")).toHaveLength(1);
    expect(run.conv.s.sparkMoments.filter((id: string) => id === "looking_for")).toHaveLength(1);
  });

  it("ends kindly on thinking about coffee and on a warm goodbye at the hopeful pause", () => {
    for (const name of ["coffee: the learner asks to think about it", "the hopeful pause: thanks alone is a warm close"]) {
      const sim = date.sims!.find((candidate) => candidate.name === name)!;
      const run = playSim(date, sim, 3);
      expect(run.conv.ended).toBe(true);
      expect(run.conv.completed).toBe(false);
      expect(run.conv.s.dayAgreed).toBeUndefined();
      expect(lines(run).at(-1)?.lineId).toBe("good_night");
    }
  });

  it("does not treat an unconfirmed day as accepting coffee", () => {
    const run = play({ looking_for: "Nothing serious", again_coffee: "Sunday works for me." });
    expect(run.conv.step).toBe("again_coffee");
    expect(run.conv.s.againOk).toBeUndefined();
    expect(run.conv.s.dayAgreed).toBeUndefined();
    expect(run.conv.completed).toBe(false);
  });

  it("can answer a Lou joke during the check, then resumes the original offer", () => {
    const run = playSim(date, {
      name: "Lou joke",
      setup: (s) => { s.mishap = "spill"; },
      turns: ["Tell Lou I said hi."],
      expect: { complete: true },
      auto,
    }, 1, {
      onTurn: (conv, turn) => {
        if (turn?.say === "Tell Lou I said hi.") expect(conv.step).toBe("check_negotiation");
      },
    });
    expect(run.unused).toBe(0);
    expect(lines(run).filter((line) => line.lineId === "mh_lou_word")).toHaveLength(1);
    expect(run.conv.s.louBeats).toHaveLength(6);
    expect(run.conv.completed).toBe(true);
  });

  it("keeps Lou to four to six beats on the full visit and reserves the payoff for a main-branch yes", () => {
    for (const mishap of ["spill", "wrong", "phone"]) {
      const run = play({ qf: mishap === "phone" ? "Both" : "Cats" }, { mishap, qfOrder: [1, 0], checkMove: "scissors" });
      const beats = run.conv.s.louBeats;
      expect(beats.length).toBeGreaterThanOrEqual(4);
      expect(beats.length).toBeLessThanOrEqual(6);
      expect(beats.at(-1)).toBe("mh_lou_payoff");
      if (mishap === "phone") {
        expect(beats).toContain("camera");
        expect(beats).not.toContain("mh_lou_walk");
      }
      const ids = lines(run).map((line) => line.lineId);
      expect(ids.indexOf("mh_end_jazz_yes")).toBeLessThan(ids.indexOf("mh_lou_payoff"));
      expect(ids.indexOf("mh_lou_payoff")).toBeLessThan(ids.indexOf("are_you_free_on"));
    }
    const rejected = play({ again: "Thanks, but I'll pass." });
    expect(lines(rejected).map((line) => line.lineId)).not.toContain("mh_lou_payoff");
  });
});
