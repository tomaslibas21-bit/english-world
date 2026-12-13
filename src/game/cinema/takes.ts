// Exposure sheets for the selected performances in cue order. Each frame
// records the opening (0–7) and roundness (0–3) of one 1/24 s of speech,
// measured from loudness and brightness as in audio.envelope. Named clips
// have a playhead but no NPC envelope. These shapes also work in silence.
// Null keeps the surf lesson recording and its own voice clock.
const takes: Record<string, (readonly [seconds: number, shapes: string] | null)[]> = {
  es_surf: [
    [1.00, "0mvn00ttddtl00eloglea000"],
    [2.14, "vmei5hua00eumbfbhkgodttuq6ii00aud0htp000pi604gkg8400"],
    null,
    [1.86, "000uuuvh05le00gtpenjjnnnj7005e600000000dssk50"],
    [1.08, "4gge7brvuppauuu90000000000"],
    null,
    null,
    [1.42, "rvvvuaeqq000g8cckhfvvrriae000000000"],
    [1.80, "osstuuuumqtg8880000007fjeaepii7fum0jvrrjf600"],
    [0.67, "i400ok00vvupd4000"],
    [0.76, "8ggc8840am9405uv600"],
    [1.75, "ok0ev00l55muuv00htte6qtuuee500000000044000"],
  ],
  esn_surf: [
    [1.14, "htp0000gss9eeue006jqe6000000"],
    [1.11, "a9htota44dtthvva9chif700000"],
    [1.23, "ead95hhenrrq99enjrtotttuutk800"],
    [2.71, "ssg8444uu505ut0045k00hi0006ii000tmfjffnjmum005p4006ji000tttl950000"],
    [0.54, "0cgi7vuieie90"],
    [0.71, "jvn0hslapg80000000"],
    null,
    [1.31, "05uutu000000eelglerrnni400000000"],
    null,
    [1.07, "084qi409qmijvvvvri50000000"],
    [0.72, "gsp00hqp99umivjd40"],
    [1.85, "viiuvj0ittiaqplum0000000000000vj00vi008844000"],
  ],
  esp_surf: [
    null,
    [0.86, "uhhth44ttkkptq07na500"],
    [0.87, "bmadhamp84mnf58huuth0"],
    [2.41, "mtsg9ie6ium0qi04osk805i0a50ssirvvvuj0iu50gdajjed5004440000"],
    [0.68, "0kpmrvnquuqml4000"],
    [0.58, "avp0gskuum0000"],
    null,
    [0.84, "vvvj0fpsshmtsm9000000"],
    [1.36, "4cglturmee5000000nuur7uem90qrnb00"],
    [1.04, "0gc0sqavut544000000000000"],
    [0.78, "9lgskg09uqphhana000"],
    [1.71, "urvuu00csspiquthd000c400tvn700000005h90000"],
  ],
};

export function performanceFor(voice: string, index: number) {
  const take = takes[voice]?.[index];
  if (!take) return;
  const [seconds, shapes] = take;
  const file = voice.split("_")[0] + "_" + String(index + 1).padStart(2, "0") + ".mp3";
  return { file, seconds, shapes };
}
