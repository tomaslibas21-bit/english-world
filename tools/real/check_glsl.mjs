// Check cinematic smoothsteps, Gaussian masks and the surf phase on float32 grids.
// node tools/real/check_glsl.mjs [ROOT]  (ROOT is a checkout, e.g. one from before the repair)
// EDITION=en: Maple Harbor's own files, too.
import fs from "node:fs";
import path from "node:path";
const root = process.argv[2] ?? ".", f = Math.fround, dirs = ["src/game/real", ...(process.env.EDITION === "en" ? ["src/editions/en/game/real"] : [])];
function ramp(a, b, x) {
  const t = Math.max(0, Math.min(1, f(f(x - a) / f(b - a))));
  return f(f(t * t) * f(3 - f(2 * t)));
}
let ramps = 0, samples = 0, bad = 0;
for (const at of dirs) for (const file of fs.readdirSync(path.join(root, at), { recursive: true })) {
  if (!file.endsWith(".ts") || /^(cast|folk|person|rigo|sample)\b/.test(file)) continue; // handled by the people team, or only used by tools
  const lines = fs.readFileSync(path.join(root, at, file), "utf8").split("\n"), own = at === dirs[0] ? "" : "Maple Harbor's ";
  if (file === "rooms/grime.ts") {
    const width = lines.findIndex(line => line.includes("fwidth(q)"));
    if (width < 0 || lines.findIndex(line => line.includes("discard;")) < width) {
      console.error(own + file, "measure the marks before cutting away walls"); bad++;
    }
  }
  if (file === "surf/water.ts") {
    // sunlight samples the ripple map and flash uses neighbouring normals.
    // The hull and board cuts each landed twice when two fixes were joined.
    const cuts = lines.filter(line => line.includes("discard;"));
    const last = Math.max(...lines.map((line, i) => /\b(sunlight|flash)\(/.test(line) ? i : -1));
    if (cuts.length !== 2 || last < 0 || lines.indexOf(cuts[0]) < last) {
      console.error(own + file, "check hull and board cuts after the water gradients"); bad++;
    }
  }
  for (const [i, line] of lines.entries()) {
    // A Gaussian accepts signed distances. pow(x, 2.) is undefined for the negative half.
    if (/exp\(\s*-pow\(\s*\(/.test(line) && /,\s*(?:vec3\()?2\.0*\)\)/.test(line)) {
      console.error(own + file, i + 1, "check signed pow in Gaussian"); bad++;
    }
    for (const m of line.matchAll(/(?<![.\w])(smoothstep|S)\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,/g)) {
      if (m[1] === "S" && file !== "hero-skin.ts") continue;
      const a = f(+m[2]), b = f(+m[3]);
      ramps++;
      if (!(a < b)) { console.error(own + file, i + 1, m[0]); bad++; continue; }
      for (let k = -128; k <= 1152; k++) {
        const x = f(a + (b - a) * k / 1024);
        if (ramp(a, b, x) !== ramp(-a, -b, -x)) throw Error([file, i + 1, x].join(" "));
        samples++;
      }
    }
  }
}
for (let i = -512; i <= 512; i++) for (let j = 1; j <= 256; j++) {
  const x = f(i / j);
  if (f(x * x) !== f(Math.abs(x) ** 2)) throw Error("square at " + x);
}
// Around the centre of an aiming disc, all four radius samples can be equal.
// The minimum slope must separate the edges even after rounding .028 to float.
for (let i = 0; i < 512; i++) {
  const width = i ? f(10 ** (-12 + 12 * (i - 1) / 510)) : 0;
  const edges = e => [f(-f(.028) - e), f(-f(.028) + f(e * f(.2)))];
  const [a, b] = edges(width), [lo, hi] = edges(Math.max(width, f(1e-9)));
  if (!(lo < hi) || (a < b && (a !== lo || b !== hi))) throw Error("billiards ring at " + width);
}
// The sheet reaches past 760 metres. Float exp overflows around 89, even on a computer.
for (let cap = -1; cap <= 2; cap += .25) for (let i = -4096; i <= 4096; i++) {
  const p = i / 32, x = f(f(cap - p) * 7);
  const old = f(cap - f(f(Math.log(f(1 + f(Math.exp(x))))) / 7));
  const phase = cap - p > 12 ? p : old;
  const ref = Math.min(cap, p) - Math.log1p(Math.exp(-Math.abs(x))) / 7;
  if (!Number.isFinite(phase) || Math.abs(phase - ref) > 2e-6 || (Number.isFinite(old) && phase !== old))
    throw Error("wave phase at " + [cap, p]);
}
console.log(ramps, "literal ramps,", samples, "matching ramp samples,", bad, "errors");
if (bad) process.exitCode = 1;
