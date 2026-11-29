// Run with node --import tsx tools/s84-length.ts. The same auto answers drive the content sims.
import { date } from "../src/content/situations/s84-date";
import { playSim } from "./sim-play";

const names = [
  "friendly date: the partner asks first with a jazz plan",
  "quiet date: the partner rescues the pause and the learner asks",
  "different things: a casual answer leads to coffee despite spark",
];
for (const name of names) {
  const sim = date.sims!.find((entry) => entry.name === name)!;
  console.log(name);
  for (const visits of [0, 1, 2]) {
    for (const seed of [1, 3, 7, 12]) {
      const { conv, start, turns } = playSim(date, sim, seed, { visits });
      const replies = [start, ...turns.map((turn) => turn.out)].filter((out) => out.lines.length > 0);
      const clips = replies.flatMap((out) => out.lines);
      const clipSeconds = clips.reduce((seconds, clip) => seconds + 0.42 * clip.sentence.say.trim().split(/\s+/).length + 0.4, 0);
      const minutes = (clipSeconds + 6 * turns.length) / 60;
      const result = conv.completed && conv.ended ? "complete" : `stopped at ${conv.pending?.id ?? conv.step}`;
      const { sparkAtEnding, ending, louBeats } = conv.s;
      console.log(`  visit ${visits + 1}, seed ${seed} | partner ${replies.length} | learner ${turns.length} | clips ${clips.length} | ${minutes.toFixed(1)} min | spark ${sparkAtEnding} → ${ending} | Lou ${louBeats.length} | ${result}`);
      const expectedBranch = sim.expect.state?.ending;
      if (!conv.completed || !conv.ended || ending !== expectedBranch || louBeats.length < 4 || louBeats.length > 6) process.exitCode = 1;
    }
  }
}
