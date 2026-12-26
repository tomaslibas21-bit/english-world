// V8 can report a forced sample (e.g. performance.mark) out of order. Put those back before charging intervals.
// Used by smooth-list.mjs and smooth-marks.mjs.
export function samples(p) {
  let time = p.startTime;
  return p.samples.map((id,i) => ({ id, t: time += p.timeDeltas[i] })).sort((a,b) => a.t - b.t);
}
