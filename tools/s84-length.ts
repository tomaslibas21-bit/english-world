// EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/s84-length.ts
import { date } from "../src/content/situations/s84-date";
import { playSim } from "./sim-play";

const profiles = [
  "friendly date: the partner asks first with cumbia",
  "passive date: the learner asks at the hopeful pause",
  "friendly date: a casual answer leads to coffee",
];

for (const name of profiles) {
  const sim = date.sims!.find((entry) => entry.name === name)!;
  console.log(name);
  for (const visits of [0, 1, 2]) for (const seed of [1, 3, 7, 12]) {
    const { conv, start, turns } = playSim(date, sim, seed, { visits });
    const replies = [start, ...turns.map((t) => t.out)].filter((out) => out.lines.length > 0);
    const clips = replies.flatMap((out) => out.lines);
    const clipSeconds = clips.reduce((seconds, clip) => seconds + 0.42 * clip.sentence.say.trim().split(/\s+/).length + 0.4, 0);
    const minutes = (clipSeconds + 6 * turns.length) / 60;
    const { sparkAtEnding, ending, abuelaBeats } = conv.s;
    const result = conv.completed && conv.ended ? "complete" : `stopped at ${conv.pending?.id ?? conv.step}`;
    console.log(`  Visit ${visits + 1}, seed ${seed} | partner ${replies.length} | learner ${turns.length} | clips ${clips.length} | ${minutes.toFixed(1)} min | spark ${sparkAtEnding} → ${ending} | abuela ${abuelaBeats.length} | ${result}`);
    const expected = sim.expect.state!;
    if (!conv.completed || !conv.ended || ending !== expected.ending || sparkAtEnding !== expected.sparkAtEnding ||
      abuelaBeats.length < 4 || abuelaBeats.length > 6 || (ending === "lots" && replies.length < 35)) process.exitCode = 1;
  }
}
