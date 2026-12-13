import { audio } from "../audio";
import { CUES } from "./speech";

const samples = ["cardSlap", "bowSplash", "cinemaToss", "poolPalm", "poolBallSplash"] as const;
type Sample = typeof samples[number];
type Hit = { at: number; sample: Sample; level: number; pan: number; pitch: number };
const hit = (at: number, sample: Sample, level: number, pan = 0, pitch = 0): Hit => ({ at, sample, level, pan, pitch });
const FOLEY = [
  hit(1.09, "cardSlap", .68, -.3), hit(1.38, "cardSlap", .6, .3, 3), hit(5.08, "cinemaToss", .4, .45, 7),
  hit(9.92, "cardSlap", .42, .3, 8), hit(12.88, "poolPalm", .5, -.2, 4), hit(18.65, "bowSplash", .38, .25, 8),
  hit(22.84, "bowSplash", .8, .25, 5), hit(25.85, "bowSplash", .48, -.35, 7), hit(28.53, "cardSlap", .3, 0, 10),
  hit(32.4, "bowSplash", .6, .2, 7), hit(34.15, "poolBallSplash", .45, -.25, 9),
  hit(42.24, "bowSplash", .9, -.22, 6), hit(42.87, "cinemaToss", .9, .18, 3), hit(47, "cardSlap", .46, .22, 8),
  hit(52.15, "poolBallSplash", .42, -.3, 12), hit(58.86, "poolBallSplash", .45, -.28, 12),
  hit(60.2, "bowSplash", .48, 0, 5), hit(63.78, "bowSplash", .64, .3, 8),
  hit(75.61, "poolBallSplash", .4, -.35, 10), hit(76.23, "bowSplash", .55, .1, 7),
];

// Six eighths per bar. Leave holes for the lost board, the disappearing
// pupil, and the long, expectant wait for the second splash.
const bars = [
  [50, 78, 81, 57, 76, 0], [55, 74, 71, 57, 69, 0],
  [47, 74, 78, 54, 76, 74], [52, 71, 74, 57, 73, 0],
];
const phrases = [
  [1.08, .22, 4], [7, .27, 9], [25.68, .225, 6], [35.9, .26, 4],
  [46.9, .26, 3], [52.18, .28, 4], [59, .205, 4], [73.1, .225, 1],
];
type Note = { at: number; midi: number; length: number; level: number };
function arrangement() {
  const notes: Note[] = [];
  const note = (at: number, midi: number, length = .19, level = .055) => notes.push({ at, midi, length, level });
  for (const [start, pulse, count] of phrases) {
    for (let n = 0; n < count * 6; n++) {
      const at = start + n * pulse;
      const pitch = bars[Math.floor(n / 6) % bars.length][n % 6];
      if (!pitch || (start === 25.68 && at > 33.65) || (start === 7 && at > 21.45)) continue;
      const under = CUES.some(c => at >= c.at - .15 && at < c.end - .32);
      const bass = n % 3 === 0;
      if (under && !bass) continue;
      note(at, pitch, bass ? .45 : n % 6 === 4 ? .38 : .18, under ? .026 : bass ? .075 : .048);
      if (bass && !under && (start === 1.08 || start === 59)) note(at, pitch + 12, .23, .037);
    }
  }
  for (const at of [6.19, 27.67, 28.1, 38.3, 54.08, 72.16]) {
    note(at, 88, .068, .046); note(at + .048, 93, .12, .04);
  }
  for (const [at, duration] of [[4.87, .78], [8.44, .54], [22.65, 2.44], [47.12, .55], [53.01, .84], [68.05, .72]]) {
    for (let n = 0; n < duration * 22; n++) note(at + n / 22, 53 + n % 2, .095, .023);
  }
  // An accelerating scale up, no answer. Reverse the contour at the brake.
  for (let i = 0; i < 16; i++) note(42.89 + .047 * i - .001 * i * i, 69 + i * 1.8, .12, .039);
  for (let i = 0; i < 7; i++) note(76.84 + .025 * i, 96 - i * 2.4, .075, .037);
  for (const at of [24.84, 35, 51.95, 58.77, 64.68, 75.33, 78.9]) {
    note(at, 84, .1, .038); note(at + .065, 91, .21, .044);
  }
  note(61.46, 86, .86, .076); note(63.95, 62, .7, .057);
  note(79.23, 74, .55, .082); note(79.52, 62, 1.12, .086);
  return notes.sort((a, b) => a.at - b.at);
}
export class Score {
  private notes = arrangement();
  private playing: { until: number; cut: () => void }[] = [];
  private index = 0;
  private hit = 0;
  private last = 0;
  constructor() { audio.preload(samples); }
  play(t: number, stroke: number) {
    if (t < this.last) {
      this.index = this.notes.filter(note => note.at < t).length;
      this.hit = FOLEY.filter(cue => cue.at < t).length;
    }
    this.last = t;
    this.playing = this.playing.filter(n => n.until > t);
    const keep = (cut?: () => void, length = 4) => { if (cut) this.playing.push({ until: t + length, cut }); };
    while (this.hit < FOLEY.length && FOLEY[this.hit].at <= t) {
      const { at, sample, level, pan, pitch } = FOLEY[this.hit++];
      if (t - at < .15) keep(audio.sampleShot(sample, level, pan, pitch));
    }
    if (stroke) keep(audio.sampleShot("poolPalm", .38, stroke * .28, 8));
    while (this.index < this.notes.length && this.notes[this.index].at <= t) {
      const { at, midi, length, level } = this.notes[this.index++];
      if (t - at < .12) keep(audio.pluck(440 * 2 ** ((midi - 69) / 12), length, level), length);
    }
  }
  silence() {
    this.playing.forEach(n => n.cut());
    this.playing.length = 0;
  }
}
