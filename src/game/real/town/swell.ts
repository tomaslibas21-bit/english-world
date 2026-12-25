// The same wave for the sea and for the boats. A long swell comes ashore and stands up
// over the sand bar. Its front falls away more steeply than its back.
export const LEVEL = -0.125;
const ease = (a: number, b: number, v: number) => {
  const q = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return q * q * (3 - 2 * q);
};

/** How far the crest bends along the beach. The mesh follows this curve too. */
export function bend(x: number, z: number) {
  return 1.6 * Math.sin(x * .045) + 2 * Math.sin(x * .013 + 2) + .8 * Math.sin(x * .17 + z * .11) + .35 * Math.sin(x * .41 - z * .19 + 1);
}

export function seaY(x: number, z: number, t: number) {
  const a = z * .62 - t * 1.36 + bend(x, z), w = Math.sin(a), c = Math.cos(a);
  const bar = ease(71, 74.8, -z) * (1 - ease(78, 84.5, -z));
  const high = .21 * bar * (.79 + .21 * Math.sin(x * .69 - t * .46));
  const tip = Math.exp((w - 1) * (17 - 11 * c));
  const tide = .045 * Math.sin(t * .55 + x * .021);
  const surge = .053 * (1 - ease(71, 74, -z)) * (w * .94 + c * .34);
  const cross = .045 * Math.sin(x * .31 + z * .53 - t * 2.1 + Math.sin(z * .07) * 2) * ease(71, 84, -z);
  return LEVEL + tide + surge + .07 * w * ease(70.5, 76, -z) + high * (tip - .12) + cross;
}

export const PHASE = `
  float phase(vec2 p, float t){
    float front = 1.6 * sin(p.x * .045) + 2. * sin(p.x * .013 + 2.) + .8 * sin(p.x * .17 + p.y * .11) + .35 * sin(p.x * .41 - p.y * .19 + 1.);
    return p.y * .62 - t * 1.36 + front;
  }
  float high(vec2 p, float t){
    float bar = smoothstep(71., 74.8, -p.y) * (1. - smoothstep(78., 84.5, -p.y));
    return .21 * bar * (.79 + .21 * sin(p.x * .69 - t * .46));
  }`;

export const SWELL = `${PHASE}
  float swell(vec2 p, float t){
    float a = phase(p, t), w = sin(a), c = cos(a);
    float tip = exp((w - 1.) * (17. - 11. * c));
    float tide = .045 * sin(t * .55 + p.x * .021);
    float surge = .053 * (1. - smoothstep(71., 74., -p.y)) * (w * .94 + c * .34);
    float chop = .045 * sin(p.x * .31 + p.y * .53 - t * 2.1 + sin(p.y * .07) * 2.) * smoothstep(71., 84., -p.y);
    return tide + surge + .07 * w * smoothstep(70.5, 76., -p.y) + high(p, t) * (tip - .12) + chop;
  }`;

// The two arms of a boat's wake, and the churn between them.
export const WAKE = `
  uniform vec4 uHull, uHullB; /* a boat: x, z, sine and cosine of its heading; speed (0: none), half its length, how its way bends, half its width */
  float hullAt(vec2 p){ if (uHullB.x < .2) return 0.; vec2 e = p - uHull.xy; if (dot(e, e) > 900.) return 0.; float al = dot(e, uHull.zw), ac = dot(e, vec2(uHull.w, -uHull.z)), b = uHullB.y - al, k = min(1., uHullB.x / 7.); if (b < -.6) return 0.; ac += .5 * uHullB.z * al * al * step(al, 0.); float a = abs(ac), v = uHullB.w * .75 + .36 * max(b, 0.), w = .28 + .045 * max(b, 0.), g = (a - v) / w, in1 = smoothstep(-.6, .9, b);
    float y = .30 * k * exp(-g * g) * exp(-max(b, 0.) / 10.) * in1, g2 = (a - v * .62) / (w * 1.2); y -= .13 * k * exp(-g2 * g2) * exp(-max(b, 0.) / 12.) * in1; float st = b - uHullB.y * 2.; if (st > 0.) y += k * exp(-a * a / (.5 + st * .16)) * exp(-st / 9.) * (.20 * sin(st * 1.25 - 1.1) - .05); return y; }`;

// Where the beach goes under the water.
export const SAND = `float sandAt(float z){ return z > -68.5 ? .03 : z > -70.6 ? (z + 68.5) * .024 : z > -72.4 ? -.05 + (z + 70.6) * .072 : z > -75. ? -.18 + (z + 72.4) * .0923 : z > -80. ? -.42 + (z + 75.) * .106 : -.95 + (z + 80.) * .05; }`;
