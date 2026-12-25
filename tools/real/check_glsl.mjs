// Check cinematic smoothsteps and Gaussian masks. Exercise signed inputs on a float32 grid.
// node tools/real/check_glsl.mjs [ROOT]  (ROOT is a checkout, e.g. one from before the repair)
import fs from "node:fs";
import path from "node:path";
const dir = path.join(process.argv[2] ?? ".", "src/game/real"), f = Math.fround;
function ramp(a, b, x) {
  const t = Math.max(0, Math.min(1, f(f(x - a) / f(b - a))));
  return f(f(t * t) * f(3 - f(2 * t)));
}
let ramps = 0, samples = 0, bad = 0;
for (const file of fs.readdirSync(dir, { recursive: true })) {
  if (!file.endsWith(".ts") || /^(cast|folk|person|rigo|sample)\b/.test(file)) continue; // handled by the people team, or only used by tools
  const lines = fs.readFileSync(path.join(dir, file), "utf8").split("\n");
  for (const [i, line] of lines.entries()) {
    // A Gaussian accepts signed distances. pow(x, 2.) is undefined for the negative half.
    if (/exp\(\s*-pow\(\s*\(/.test(line) && /,\s*(?:vec3\()?2\.0*\)\)/.test(line)) {
      console.error(file, i + 1, "check signed pow in Gaussian"); bad++;
    }
    for (const m of line.matchAll(/(?<![.\w])(smoothstep|S)\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,/g)) {
      if (m[1] === "S" && file !== "hero-skin.ts") continue;
      const a = f(+m[2]), b = f(+m[3]);
      ramps++;
      if (!(a < b)) { console.error(file, i + 1, m[0]); bad++; continue; }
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
console.log(ramps, "literal ramps,", samples, "matching ramp samples,", bad, "errors");
if (bad) process.exitCode = 1;
