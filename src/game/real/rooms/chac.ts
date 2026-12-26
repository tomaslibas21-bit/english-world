// The museum's chac mool, carved out of one block instead of put together from cushions: a body described by distances (limbs, back, slab flow into one
// another as chiselled stone does), and one skin laid over it: for each place along the figure a half ring of points, drawn in from outside until they
// touch the stone. The head has a skin of its own, laid round its upright axis. The stone itself: `caliza` (pits, chisel marks, lichen).
import type { Kit, V3 } from "../kit";
import { MORE } from "../materials";
import type { RGB } from "./set";

/** Old limestone: pores in groups, marks of the chisel, grey and rusty lichen, paler where hands have been. */
MORE.caliza = { surf: "plain", special: "in", rough: 1.15, env: 0.3, more: { key: "caliza:", alb: `{ vec3 p = vW * 1.; vec2 a = vec2(p.x + p.z * .8, p.y + p.z * .45), b = vec2(p.z - p.x * .3, p.y); float w = fwidth(a.x) + fwidth(a.y), near = 1. - smoothstep(.003, .014, w), big = mn(a * 2.1) * .55 + mn(b * 5.3 + 3.) * .45, m = mn(a * 13.) * .5 + mn(b * 29.) * .5, pit = smoothstep(.70, .84, mn(a * 85.) * .55 + mn(b * 140. + 9.) * .45) * smoothstep(.42, .68, m), lic = smoothstep(.58, .74, mn(a * 7. + 11.) * .6 + mn(a * 33.) * .4);
  float l = dot(alb, vec3(.333)); alb = mix(alb, vec3(l) * vColor.rgb / max(dot(vColor.rgb, vec3(.333)), .01), .5); alb *= .80 + .26 * big + .22 * (m - .5); alb = mix(alb, alb * vec3(.74, .73, .70), lic * .55); alb = mix(alb, alb * vec3(1.05, .90, .72), smoothstep(.62, .85, mn(b * 3.1 + 5.)) * .5); alb *= 1. - .5 * pit * mix(.5, 1., near); alb *= 1. + (mn(a * 420.) - .5) * .22 * near; gTx.a = min(1., gTx.a + .1 * pit); }` } };

const len = Math.hypot, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const join = (a: number, b: number, k: number) => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); };
/** a limb from a to b, thick ra and rb; `f`: how much flatter across z */
const limb = (p: V3, a: V3, b: V3, ra: number, rb: number, f = 1) => { const u = b[0] - a[0], v = b[1] - a[1], w = (b[2] - a[2]) * f, x = p[0] - a[0], y = p[1] - a[1], z = (p[2] - a[2]) * f, t = clamp((x * u + y * v + z * w) / (u * u + v * v + w * w), 0, 1); return len(x - u * t, y - v * t, z - w * t) - mix(ra, rb, t); };
const block = (p: V3, c: V3, h: V3, r: number) => { const x = Math.abs(p[0] - c[0]) - h[0] + r, y = Math.abs(p[1] - c[1]) - h[1] + r, z = Math.abs(p[2] - c[2]) - h[2] + r; return len(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; };
const egg = (p: V3, c: V3, r: V3) => (len((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]) - 1) * Math.min(...r);

/** The figure without its head: x along it (shoulders at -x), y up from the block, z to whoever comes in. */
function body(p: V3): number {
  const s: V3 = [p[0], p[1], Math.abs(p[2])], K = 0.03;
  let d = block(p, [0, 0.055, 0], [0.64, 0.06, 0.31], 0.025);
  let t = limb(p, [0.12, 0.2, 0], [-0.32, 0.47, 0], 0.145, 0.15, 0.84); t = join(t, limb(s, [-0.40, 0.57, 0.0], [-0.42, 0.565, 0.245], 0.10, 0.09), 0.05); t = join(t, limb(p, [-0.42, 0.55, 0], [-0.43, 0.72, 0], 0.085, 0.075), 0.03);
  // (upper arm straight down to the elbow, lower arm to the dish on the belly, a flat hand)
  t = join(t, limb(s, [-0.43, 0.54, 0.275], [-0.47, 0.17, 0.27], 0.074, 0.066), K); t = join(t, limb(s, [-0.47, 0.17, 0.27], [-0.13, 0.36, 0.205], 0.066, 0.05), 0.02); t = join(t, limb(s, [-0.13, 0.375, 0.2], [-0.05, 0.385, 0.14], 0.045, 0.034, 1), 0.015);
  // (thighs up to the knees, shins down to the feet, sandals)
  t = join(t, limb(s, [0.1, 0.2, 0.13], [0.42, 0.56, 0.135], 0.115, 0.082), K); let c = limb(s, [0.43, 0.555, 0.135], [0.47, 0.14, 0.14], 0.08, 0.066); c = join(c, limb(s, [0.455, 0.12, 0.14], [0.6, 0.115, 0.145], 0.068, 0.05), 0.03); t = join(t, c, 0.02);
  // rings round arms and legs, a belt, the cloth between the legs
  const ring = (a: V3, b: V3, q: number, w: number) => { const u = b[0] - a[0], v = b[1] - a[1], l = len(u, v), h = ((s[0] - a[0]) * u + (s[1] - a[1]) * v) / l; return Math.max(limb(s, a, b, 1, 1) + 1 - q, Math.abs(h) - w); };
  t = Math.min(t, ring([-0.455, 0.31, 0.272], [-0.46, 0.26, 0.272], 0.083, 0.022), ring([0.462, 0.22, 0.139], [0.466, 0.17, 0.139], 0.083, 0.024), ring([0.436, 0.47, 0.135], [0.441, 0.42, 0.135], 0.09, 0.014));
  const belt = Math.abs((p[0] - 0.05) * 0.85 - (p[1] - 0.24) * 0.52) - 0.026; if (p[0] < 0.2) t = Math.min(t, Math.max(limb(p, [0.12, 0.2, 0], [-0.32, 0.47, 0], 0.156, 0.162, 0.84), belt));
  return join(d, t, 0.018);
}
/** The head from its own middle, looking along z: a cap of blocks, great ear plates, brows, a broad nose, lips that say nothing. */
function head(p: V3): number {
  const s: V3 = [Math.abs(p[0]), p[1], p[2]]; let d = join(block(p, [0, 0, -0.01], [0.108, 0.135, 0.105], 0.06), egg(p, [0, -0.03, 0.03], [0.1, 0.12, 0.1]), 0.03);
  d = join(d, block(p, [0, 0.055, 0.108], [0.085, 0.012, 0.018], 0.008), 0.014); d = -join(-d, egg(s, [0.045, 0.022, 0.128], [0.034, 0.02, 0.045]), 0.006); d = Math.min(d, egg(s, [0.045, 0.021, 0.088], [0.026, 0.012, 0.02]));
  d = join(d, limb(p, [0, 0.045, 0.116], [0, -0.024, 0.146], 0.015, 0.027), 0.012); d = join(d, egg(s, [0.02, -0.03, 0.124], [0.017, 0.013, 0.015]), 0.008); d = join(d, egg(p, [0, -0.064, 0.122], [0.046, 0.0115, 0.022]), 0.006); d = join(d, egg(p, [0, -0.088, 0.118], [0.039, 0.0115, 0.022]), 0.006); d = join(d, egg(p, [0, -0.115, 0.1], [0.045, 0.024, 0.03]), 0.02);
  d = Math.min(d, block(p, [0, 0.112, -0.005], [0.134, 0.034, 0.128], 0.014), block(p, [0, 0.165, -0.012], [0.118, 0.032, 0.11], 0.02)); const c = ((p[0] + 0.5 * 0.0385) / 0.0385) % 1, m = c - Math.round(c); if (Math.abs(p[0]) < 0.125) d = Math.min(d, block([m * 0.0385, p[1], p[2]], [0, 0.112, 0.122], [0.0135, 0.026, 0.016], 0.005));
  d = join(d, block(s, [0.135, -0.005, 0.02], [0.026, 0.082, 0.052], 0.014), 0.008); d = -join(-d, block(s, [0.163, 0.02, 0.022], [0.012, 0.026, 0.024], 0.008), 0.006); return Math.min(d, block(p, [0, -0.17, -0.005], [0.06, 0.08, 0.06], 0.03));
}
const rough = (x: number, y: number, z: number) => 0.0022 * (Math.sin(x * 61 + y * 23) * Math.sin(y * 57 + z * 31) + 0.7 * Math.sin(z * 83 + x * 37) * Math.sin(x * 97 - y * 41));
/** The first touch on the way from `r` metres out to the axis. */
function touch(f: (p: V3) => number, o: V3, dx: number, dy: number, dz: number, r: number): V3 {
  let t = r; for (let i = 0; i < 48 && t > 0; i++) { const d = f([o[0] + dx * t, o[1] + dy * t, o[2] + dz * t]); if (d < 0.0008) break; t -= Math.max(0.0008, d * 0.85); } t = Math.max(0, t); const p: V3 = [o[0] + dx * t, o[1] + dy * t, o[2] + dz * t], q = t > 0 ? rough(p[0], p[1], p[2]) : 0; return [p[0] + dx * q, p[1] + dy * q, p[2] + dz * q];
}
/** `put`: goes to where he sits. (Eight thousand points, each found on its way in from outside, a tenth of a second in all: it pauses after every few rows.) */
export function* chac(k: Kit, tint: RGB, lm: number, put: (fn: () => void) => void): Generator<void, void> {
  const N = 64, M = 60, o = { tint, lm }, xs: number[] = [], low: V3[][] = [], high: V3[][] = [], U = 72, V = 56; for (let i = 0; i <= N; i++) xs.push(mix(0.6402, -0.6402, i / N));
  // (from the front's lower edge over the top to the back: more points where the figure is, fewer on the slab)
  for (let j = 0; j <= M; j++) { if (j % 3 === 2) yield; const a = Math.PI * (j / M); low.push(xs.map((x) => touch(body, [x, 0.02, 0], 0, Math.sin(a), Math.cos(a), 1.1))); }
  yield; put(() => k.grid("caliza", low, { ...o, flip: true }));
  for (let j = 0; j <= V; j++) { if (j % 3 === 2) yield; const v = j / V, y = mix(-0.2, 0.1985, v); high.push(Array.from({ length: U + 1 }, (_, i): V3 => { const a = -Math.PI + (2 * Math.PI * i) / U + 0.0; return j === V ? [0, 0.199, -0.01] : touch(head, [0, y, 0], Math.sin(a), 0, Math.cos(a), 0.3); })); }
  yield; put(() => k.at(-0.435, 0.86, 0.0, 0.1, () => { k.grid("caliza", high, o); }));
}
