// Time the gaps in the trees outside the café and restaurant before triangulation. Write the actual shadow masks for comparison.
// VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/window_times.mjs OUT
import { createHash } from "node:crypto";
import sharp from "sharp";
import { leaves } from "../../src/game/real/rooms/boughs.ts";
for (const [seed, w, h, gaps, open, out] of [[41, 2.4, 3, 0.95, 0.5, 1.1], [42, 2.4, 3, 0.95, 0.5, 1.1], [47, 3.8, 2.3, 1.05, 0.5, 1.1], [17, 2.9, 2.5, 2, 0.95, 0.8]]) {
  let holes, width, height, calls = 0;
  const room = { wall(_, make) { make({ poly(m, p, u, v, outline, shapes) { [width, height] = outline[2]; holes = shapes; } }); } };
  const hypot = Math.hypot, times = [];
  Math.hypot = (x, y) => { calls++; return hypot(x, y); };
  try {
    const it = leaves(room, "back", { x: 0, y: 1, w, h }, { seed, open, gaps, out });
    for (;;) { const t = performance.now(), { done } = it.next(); times.push(performance.now() - t); if (done) break; }
  } finally { Math.hypot = hypot; }
  console.log(seed, holes.length, "gaps", calls, "distances", times.map(Math.round), createHash("sha256").update(JSON.stringify(holes)).digest("hex"));
  if (process.argv[2]) {
    const paths = holes.map(q => "M" + q.map(([x, y]) => x + " " + (height - y)).join("L") + "Z").join("");
    const svg = '<svg width="640" height="420" viewBox="0 0 ' + width + ' ' + height + '" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="black"/><path d="' + paths + '" fill="white"/></svg>';
    await sharp(Buffer.from(svg)).flatten().png().toFile(process.argv[2] + "-" + seed + ".png");
  }
}
