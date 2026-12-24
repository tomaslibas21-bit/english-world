// The sea of the surf lesson in the realistic look: one sheet of water from the sand to the horizon, with the waves the
// rules send (Surf.ts) as part of it, so nothing has to meet anything else. The wave to be ridden has a lip that pitches,
// a tube and white water (profile.ts); the others are humps and rollers of the same sea. Foam is remembered where it was
// left (textures.ts, FoamSheet) and breaks up into lace; while one rides, the water streams by as it does for a surfer.
import { FLOATS, STANDING } from "../town/standing";
import * as THREE from "three";
import { ROLL, openSwell } from "../../kit/openSea";
import { SUN, SUN_COLOR } from "../light";
import type { Tier } from "../materials";
import { DRAWN, P0, P1, ROWS, faceAt, makeProfile, type Profile } from "./profile";
import { FoamSheet, SHEET, foams, ripples } from "./textures";

/** The real town's sea at rest (the game's own lies at -0.25). */
export const LEVEL = -0.125;
/** One wave as the water draws it. */
export interface Swell { /** its crest over the lane (world z) and how high (m) */ z: number; h: number; /** where the curl is (world x; the white water is on the smaller side) */ curl: number; /** how far it may have broken: -1 a soft swell, 0 steep, 2 all white */ cap: number; /** its own bend round the rider: 0 straight, 1 as the game bends it */ bend: number; /** how much higher it stands by the curl (0.3 = by a third) */ peak?: number }
export interface Splat { x: number; z: number; r: number; k: number }
const MAX = 3, N = (x: number) => x.toFixed(4);

// ---- the wave's rules once in the shader's language and once in ours
const HEAD = `
  uniform float uT; uniform vec2 uO, uWin; uniform vec4 uHero, uCurl; uniform vec3 uLane; uniform vec4 uMore[${MAX}]; uniform vec2 uMoreB[${MAX}];
  /* uHero: crest z, height, lengthwise scale, wave's own stream; uCurl: curl x, cap, bend, how much higher it stands by the curl; uLane: lane x, rider x, half width */
  float sst(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
  float edgeOf(float x){ return 1. - smoothstep(.2, .5, abs(x - uLane.x) / uLane.z); }
  float highOf(float x){ float d = x - uCurl.x, q = (d - .1) / 2.6; return uHero.y * edgeOf(x) * (1. + .075 * sin(x * .43 + uT * .38) + .045 * sin(x * 1.07 - uT * .57 + 1.)) * (1. + uCurl.w * (exp(-q * q) - 1.05 * sst(1.8, 9.5, d))); } /* (highest by the curl; the shoulder runs out low; no wave is as high everywhere) */
  float bendOf(float x, float k){ float q = (x - uLane.y) / 7.; return -.36 * (x - uLane.y) * inversesqrt(1. + q * q) * k; }
  /* (where it is broken its front runs crooked) */ float crookOf(float x){ return bendOf(x, uCurl.z) + (.62 * sin(x * .47 + uT * .35) + .34 * sin(x * 1.13 - uT * .5) + .16 * sin(x * 2.7 + uT * 1.1)) * smoothstep(1.8, 6.5, uCurl.x - x) * min(1., uHero.y); }
  float phaseOf(float x, float curl, float cap){ float d = curl - x, w = .20 * sin(x * 1.31 + uT * 1.9) + .13 * sin(x * 2.9 - uT * 3.1) + .08 * sin(x * 6.1 + uT * 4.3); d += w * smoothstep(-.6, .8, d) + uCurl.w * (1.3 * sin(x * .52 + uT * .74) + .9 * sin(x * .93 - uT * 1.13 + 1.)) * smoothstep(.5, 2.4, d); float p = d < 0. ? d / 7.5 : d < 3.22 ? d / 4.6 : .7 + (d - 3.22) / 9.; return cap - log(1. + exp((cap - p) * 7.)) / 7.; }
  float sandAt(float z){ return z > -68.5 ? .03 : z > -70.6 ? (z + 68.5) * .024 : z > -72.4 ? -.05 + (z + 70.6) * .072 : z > -75. ? -.18 + (z + 72.4) * .0923 : z > -80. ? -.42 + (z + 75.) * .106 : max(-.95 + (z + 80.) * .05, -9.); }
  uniform vec4 uRoll; /* out on the open sea (sea/run.ts): on, how far the long rollers have grown, the game's clock, how far from the shore the water's colour is */
  float openAt(vec2 p, float t){ float h = sin(p.x * .08 + t * .9) * .12 + cos(p.y * .11 + t * .7) * .1 + sin(p.x * .05 - t * 1.9) * .045; ${ROLL.map(([a, b, c, d]) => `h += uRoll.y * ${N(d)} * sin(p.x * ${N(a)} + p.y * ${N(b)} + t * ${N(c)});`).join(" ")} return h + .05 * sin(p.x * .31 + p.y * .23 + uT * 1.1) + .035 * sin(p.x * -.53 + p.y * .71 + uT * 1.5) + .03 * sin(p.x * 1.1 + p.y * .8 + uT * 1.9) + .018 * sin(p.x * -1.7 + p.y * 2.1 + uT * 2.6); }
  float swellAt(vec2 p){ if (uRoll.x > .5) return openAt(p + uO, uRoll.z); float far = smoothstep(-71., -84., p.y), w = sin(p.y * .62 - uT * 1.36 + sin(p.x * .045) * 1.6 + sin(p.x * .013 + 2.) * 2.); return .045 * sin(uT * .55 + p.x * .021) + .07 * w * smoothstep(-70.5, -76., p.y) + (.05 * sin(p.x * .31 + p.y * .23 + uT * 1.1) + .035 * sin(p.x * -.53 + p.y * .71 + uT * 1.5) + .02 * sin(p.x * 1.3 + p.y * .9 + uT * 2.1)) * far; }
  float humpAt(float q, float p){ float s = 1.7 * sst(.35, 1., p), w = mix(2.5, 1.0, sst(-1., .3, p)), a = q > s ? (q - s) / w : q < 0. ? q / 2.9 : 0.; return exp(-a * a) * mix(1., .72, sst(.5, 1.2, p)); }
  uniform float uFree; uniform vec4 uHull, uHullB; /* a boat: x, z, sine and cosine of its heading; speed (0: none), half its length, how its way bends, half its width */
  float hullAt(vec2 p){ if (uHullB.x < .2) return 0.; vec2 e = p - uHull.xy; if (dot(e, e) > 900.) return 0.; float al = dot(e, uHull.zw), ac = dot(e, vec2(uHull.w, -uHull.z)), b = uHullB.y - al, k = min(1., uHullB.x / 7.); if (b < -.6) return 0.; ac += .5 * uHullB.z * al * al * step(al, 0.); float a = abs(ac), v = uHullB.w * .75 + .36 * max(b, 0.), w = .28 + .045 * max(b, 0.), g = (a - v) / w, in1 = smoothstep(-.6, .9, b);
    float y = .30 * k * exp(-g * g) * exp(-max(b, 0.) / 10.) * in1, g2 = (a - v * .62) / (w * 1.2); y -= .13 * k * exp(-g2 * g2) * exp(-max(b, 0.) / 12.) * in1; float st = b - uHullB.y * 2.; if (st > 0.) y += k * exp(-a * a / (.5 + st * .16)) * exp(-st / 9.) * (.20 * sin(st * 1.25 - 1.1) - .05); return y; }
  float moreAt(vec2 p){ float y = hullAt(p); for (int i = 0; i < ${MAX}; i++) { vec4 m = uMore[i]; if (m.y < .01) continue; float q = p.y - m.x - bendOf(p.x, uMoreB[i].x); if (abs(q) < 9.) y += m.y * edgeOf(p.x) * humpAt(q, phaseOf(p.x, m.z, m.w)); } return y; }
`;
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const VERT = `
  precision highp float; precision highp sampler2D; precision highp int;
  attribute vec3 aAt; /* x: along the beach, y: point of the wave's drawing (or -1: before it, -2: behind it), z: how far there (0 to 1) */
  uniform sampler2D tA, tB, tFoam; uniform vec4 uMesh; /* focus x, -, -, width of the drawing */
  varying vec3 vW, vN; varying vec4 vF, vS; varying vec3 vP;
  ${HEAD}
  vec4 tab(sampler2D t, int c, float p){ float r = clamp((p - ${N(P0)}) / ${N(P1 - P0)}, 0., 1.) * ${N(ROWS - 1)}; int i = int(min(floor(r), ${N(ROWS - 2)})); return mix(texelFetch(t, ivec2(c, i), 0), texelFetch(t, ivec2(c, i + 1), 0), r - float(i)); }
  float low(float y, float z){ return max(y, sandAt(z) + .006); }
  vec3 onWave(float x, int c){ vec4 a = tab(tA, c, phaseOf(x, uCurl.x, uCurl.y)); float z = uHero.x + crookOf(x) + a.x * uHero.z, h = highOf(x); if (uHero.y < .01) z = min(z, -68.45); vec2 p = vec2(x, z); return vec3(x, a.y * h, z); }
  vec3 flat3(float x, float f, float front){ float z; if (front > 0.) { float t = uHero.x + crookOf(x) + 6. * uHero.z; t = min(t, -68.45); z = mix(t, -68.4, pow(f, 1.25)); } else { float t = uHero.x + crookOf(x) - 6.5 * uHero.z; z = t - (f < .72 ? 34. * f / .72 * (.55 + .45 * f / .72) : 34. + 860. * pow((f - .72) / .28, 3.2)); } return vec3(x, 0., z); }
  vec3 whole(vec3 p){ p.y += ${N(LEVEL)} + swellAt(p.xz) + moreAt(p.xz); return p; }
  uniform vec4 uBoard[2], uBoardB[2], uBoardC[2];
  /* a board presses a trough into the water it runs through, and leaves it open for a moment behind its tail */
  vec3 pressed(vec3 p){ for (int i = 0; i < 2; i++) { vec4 B = uBoardB[i], C = uBoardC[i]; if (C.w <= 0.) continue; vec2 e = p.xz - uBoard[i].xy; if (dot(e, e) > 9.) continue; float al = dot(e, uBoard[i].zw), ac = dot(e, vec2(uBoard[i].w, -uBoard[i].z)), h = B.x * .5, k = smoothstep(-h - 1.0, -h + .15, al) * smoothstep(h * .7, h * .2, al) * (1. - smoothstep(B.y * .46, B.y * .5 + .38, abs(ac))), y = C.x + C.z * clamp(ac, -B.y * .5, B.y * .5) - C.y * al + .035; p.y = mix(p.y, min(p.y, max(y, p.y - .55)), k); } return p; }
  void main(){
    float x = aAt.x + uMesh.x; vec3 p, dx, dz; vec4 a = vec4(9.), b = vec4(1., 1., 0., 1.); float ph = -1., e = .05;
    if (aAt.y > -.5) { int c = int(aAt.y + .5), n = int(uMesh.w) - 1; ph = phaseOf(x, uCurl.x, uCurl.y); a = tab(tA, c, ph); b = tab(tB, c, ph); p = whole(onWave(x, c)); dx = whole(onWave(x + e, c)) - p; dz = whole(onWave(x, max(c - 1, 0))) - whole(onWave(x, min(c + 1, n)));
      vF = vec4(uHero.x + crookOf(x) + a.z * uHero.z, ph, a.x, a.w * uHero.z); if (uHero.y < .01) { vF = vec4(p.z, -1., 9., 6.); b = vec4(1., 1., 0., 1.); } }
    else { float fr = aAt.y > -1.5 ? 1. : -1.; vec3 q = flat3(x, aAt.z, fr); p = whole(q); dx = whole(q + vec3(.1, 0., 0.)) - p; dz = whole(q + vec3(0., 0., .1)) - whole(q - vec3(0., 0., .1)); vF = vec4(p.z, ph, fr * 9., 6.); }
    { vec3 p2 = pressed(p); if (p2.y < p.y - .001 || uBoardC[0].w > 0.) { dx = pressed(p + dx) - p2; dz = pressed(p + dz * .5) - pressed(p - dz * .5); p = p2; } }
    vec3 n = cross(dz, dx); float nl = length(n); n = nl > 1e-7 ? n / nl : vec3(0., 1., 0.); float hk = highOf(x);
    /* white water is heaped up */
    float wht = sst(.5, .78, ph) * step(-.5, aAt.y) * smoothstep(3.9, 3.0, a.x) * smoothstep(-4.5, -1.2, a.x) + .22 * b.z * sst(.1, .4, ph) * step(-.5, aAt.y);
    if (wht > .01) { vec2 u = vec2(x + uO.x * .6, p.z - p.y * 1.1); float hp = texture2DLodEXT_(tFoam, u * .21 + vec2(uT * .05, -uT * .42)) * .6 + texture2DLodEXT_(tFoam, u * .47 + vec2(-uT * .09, -uT * .75)) * .4; p += n * (hp - .42) * .52 * wht * min(1., hk); }
    float s = sandAt(p.z), over = p.y - s; p.y = max(p.y, s + .006); /* (over: below zero where the sheet only lies on dry sand) */
    vW = p; vN = n; vS = b; vP = vec3(wht, hk, over); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`.replace(/texture2DLodEXT_\((\w+), /g, "foamHeap($1, ").replace("void main(){", "float foamHeap(sampler2D t, vec2 u){ return textureLod(t, u, 2.).b; }\n  void main(){");

const FRAG = (pc: boolean) => `
  precision highp float; precision highp sampler2D;
  varying vec3 vW, vN; varying vec4 vF, vS; varying vec3 vP;
  uniform sampler2D tRip, tFoam, tLeft; uniform samplerCube tSky; uniform vec3 uSun, uSunC; uniform vec3 fogColor; uniform float fogDensity; uniform vec4 uGate; uniform vec4 uGone; uniform float uCalm; uniform vec3 uSkyA; uniform vec4 uIsle[4]; /* cays: where, how wide */ uniform vec4 uBody; /* whoever swims: where, how far round them one sees into the water, how much */ uniform float uSpent; uniform vec4 uBoard[2], uBoardB[2], uBoardC[2]; /* where, which way; length, width, how hard it works, lean */
  #ifdef RIDER
  uniform highp sampler2DShadow ownMap; uniform mat4 ownM;
  #endif
  ${HEAD}
  ${STANDING(pc ? "pc" : "phone")}
  vec2 rip(vec2 p){ return (texture2D(tRip, p).rg - .5) * 8.7; }
  float cover(float d, float pat, float soft){ return smoothstep(1. - d - soft, 1. - d + soft, pat); }
  void main(){
    vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; vec3 Ng = vN / max(length(vN), 1e-4); if (dot(Ng, V) < 0. && vF.z < 7.) Ng = gl_FrontFacing ? Ng : -Ng;
    /* (no water runs through a board: it lies in a hollow of its own, its working rail further under) */
    for (int i = 0; i < 2; i++) { vec4 B = uBoardB[i], C = uBoardC[i]; if (C.w <= 0.) continue; vec2 e = vW.xz - uBoard[i].xy; float al = dot(e, uBoard[i].zw), ac = dot(e, vec2(uBoard[i].w, -uBoard[i].z)), t = al / (B.x * .5); if (abs(t) > .985) continue; float hw = B.y * .5 * sqrt(max(0., 1. - t * t * (t > 0. ? 1. : .62))) - .03 - .045 * max(0., sign(ac) * B.w), y = C.x + C.z * ac - C.y * al; if (abs(ac) < hw && vW.y > y + .05 + .16 * t * t * step(0., t) && vW.y < y + .5) discard; }
    float ph = vF.y, q = vF.z, wave = step(-8.9, q) * step(q, 8.9), back = vS.w, tip = vS.z, wht = vP.x, hk = vP.y; vec2 P = vec2(vW.x, vF.x), O = P + uO; float inWin = 1. - smoothstep(17., 21., max(abs(P.x - uWin.x), abs(P.y - uWin.y)));
    /* ---- the surface: long ripples, short ones, and on the face fine lines drawn up it */
    float face = wave * (1. - back) * smoothstep(4.2, 2.2, q), far = exp(-dist * .022);
    vec2 s = rip(O * .071 + uT * vec2(.011, .017)) * mix(.075, .11, face) + rip(O.yx * vec2(.19, .23) + uT * vec2(-.03, .021)).yx * .055 * (1. - face * .55);
    vec2 up = vec2(O.x, O.y + uHero.w); s += rip(vec2(up.x * .62, up.y * .27) + uT * vec2(.02, .05)) * vec2(.085, .04) * mix(.55, 1.25, face) ${pc ? "+ rip(vec2(up.x * 1.9, up.y * .8) - uT * vec2(.05, .03)) * vec2(.05, .022) * mix(.5, 1.1, face) + rip(vec2(up.x * 4.7, up.y * 2.6) + uT * vec2(.04, .07)) * .035 * exp(-dist * .3)" : ""};
    s *= mix(1., .55, face * smoothstep(-.1, .4, ph)) * uCalm; s *= mix(.25, 1., far);
    /* the pier on its piles, the boats that lie there (town/standing.ts) */ vec4 stand = vec4(0.), glass = vec4(0.); float roofed = 0.; if (uFree > .5 && uRoll.x < .5) { stand = standing(vW.xz, uT); s += stand.zw; roofed = shaded(vW); }
    vec3 Tx = normalize(vec3(1., 0., 1e-3) - Ng * Ng.x), Tz = cross(Tx, Ng); vec3 Nw = normalize(Ng - Tx * s.x + Tz * s.y * -1.);
    /* ---- foam: what has been left, what falls, what boils */
    vec2 left = texture2D(tLeft, O / ${N(SHEET)}).rg * inWin; vec4 f1 = texture2D(tFoam, vec2(O.x * .8 - O.y * .6, O.x * .6 + O.y * .8) * .163), f2 = texture2D(tFoam, vec2(O.x * .37 + O.y * .93, O.y * .37 - O.x * .93) * .43 + .31);
    float gust = texture2D(tRip, O * .031).a; vec4 fs = texture2D(tFoam, vec2(O.x * .43 + f2.r * .025, (O.y + uHero.w) * .10)); float pat = mix(f1.r * .5 + f2.r * .5, fs.r * .52 + fs.a * .26 + f2.r * .22, face * .85)${pc ? " + (texture2D(tFoam, O * 1.63).r - .5) * .30 * exp(-dist * .16)" : ""}, d = left.x * mix(1., .9, face); d += (.035 + .12 * face) * (1. - .5 * uFree) * smoothstep(.62, .88, gust) * smoothstep(60., 14., -72. - vW.z);
    float foam = cover(d * .93, pat, mix(.05, .16, d)) * smoothstep(.015, .20, d) * mix(1., .25 + .75 * smoothstep(.08, .5, d), uFree); float thick = smoothstep(.45, 1., d) * foam;
    foam = max(foam, clamp(stand.x, 0., 1.) * smoothstep(.22, .5, pat + stand.x * .25)); thick = max(thick, stand.x * .3);
    /* the board: water that parts along its rails and boils behind its tail */
    for (int i = 0; i < 2; i++) { vec4 B = uBoardB[i]; if (B.z <= 0.) continue; vec2 e = vW.xz - uBoard[i].xy; if (dot(e, e) > 9.) continue; float al = dot(e, uBoard[i].zw) / (B.x * .5), ac = dot(e, vec2(uBoard[i].w, -uBoard[i].z)), hw = B.y * .5 * sqrt(max(.02, 1. - al * al * (al > 0. ? 1. : .55))), rl = abs(ac) - hw, wob = (f2.b - .5) * .22 + (f1.g - .5) * .12, side = 1. + .9 * clamp(sign(ac) * B.w * 1.6, -.9, 1.), hard = clamp(abs(B.w), 0., 1.);
      float band = (1. - smoothstep(.0, .035 + (.03 + .08 * hard) * smoothstep(.45, -.9, al) * side, rl + wob * .35)) * smoothstep(.55, .0, al) * smoothstep(-1.45, -.98, al), tail = smoothstep(-.85, -1.02, al) * smoothstep(-1.45 - .3 * hard, -1.05, al) * (1. - smoothstep(.04, .17 + .10 * hard, abs(ac) + wob * .7)), all = max(band, tail); foam = max(foam, clamp(all * B.z, 0., 1.) * smoothstep(.40, .66, fs.a * .35 + f2.r * .35 + f2.b * .2 + all * mix(.12, .24, hard))); thick = max(thick, all * .4); }
    /* the lip: glass, then streaks, then torn white */
    vec2 lu = vec2(P.x + uO.x * .5, vF.x); vec4 fl = texture2D(tFoam, vec2(lu.x * .33, lu.y * .16 + uT * .55)); float fall = sst(.0, .55, ph) * wave; float tear = sst(.12, .5, ph) * smoothstep(.1, 1., tip) ;
    float lipF = wave * (1. - back) * step(.0, ph) * clamp(cover(tear * .95 + sst(.4, .75, ph) * .75 * step(.02, tip), fl.a * .55 + fl.r * .45, .12), 0., 1.) * smoothstep(-.02, .12, ph);
    /* white water */
    vec2 bu = vec2(P.x + uO.x * .6, vW.z - vW.y * 1.1); vec4 b1 = vec4(.5), b2 = b1, b3 = b1; vec2 hg = vec2(0.); vec2 ux = dFdx(bu), uy = dFdy(bu);
    if (wht > .004) { vec2 q1 = bu * .21 + vec2(uT * .05, -uT * .42), q2 = bu * .47 + vec2(-uT * .09, -uT * .75); b1 = textureGrad(tFoam, q1, ux * .21, uy * .21); b2 = textureGrad(tFoam, q2, ux * .47, uy * .47); b3 = textureGrad(tFoam, bu * 1.35 + vec2(uT * .1, -uT * 1.1), ux * 1.35, uy * 1.35); hg = vec2(textureGrad(tFoam, q2 + vec2(.012, 0.), ux * .47, uy * .47).b - b2.b, textureGrad(tFoam, q2 + vec2(0., .012), ux * .47, uy * .47).b - b2.b) * 5. * wht; }
    float heap = b1.b * .5 + b2.b * .32 + b3.b * .18;
    float boil = clamp(cover(wht * 1.25, heap * .5 + b2.r * .25 + b3.g * .25, .18), 0., 1.) * smoothstep(.0, .35, wht) * smoothstep(uSpent * 1.1 - .25, uSpent * 1.1, heap * .55 + f1.r * .45);
    /* ---- the way the learner is to go: a clear lane up the face between two lines of foam */
    if (uGate.y > 0. || uGone.z > 0.) { float up1 = smoothstep(2.9, 2.2, q) * wave * (1. - back); vec2 g = uGate.y > 0. ? uGate.xy : uGone.xy; /* (the water runs up it slightly askew) */ float k = uGate.y > 0. ? uGate.z : uGone.z, dx = abs(P.x - g.x), hw = g.y + .10 * smoothstep(.6, 2.4, q) + .05 * sin(vF.x * 3.1 + uT * 2.), rail = (1. - smoothstep(.01, .11, abs(dx - hw - .1 + (f1.b - .5) * .42 + (f2.r - .5) * .20 + .07 * sin(vF.x * 1.7 + g.x)))), in1 = 1. - smoothstep(hw - .2, hw, dx); foam = mix(foam, 0., in1 * up1 * k); lipF *= 1. - in1 * k * .9; foam = max(foam, cover(rail * .78 * k * up1, f2.r * .42 + fs.a * .34 + f1.r * .24, .13) * .82); }
    float cave = wave * (1. - back) * (1. - smoothstep(.30, .85, vS.y)) * smoothstep(.0, .3, hk); /* (inside the tube: green glass with little white on it) */ foam *= 1. - .8 * cave; lipF *= 1. - .55 * cave; boil *= 1. - .72 * cave; lipF *= smoothstep(uSpent * 1.1 - .25, uSpent * 1.1, f1.r * .5 + f2.r * .5); float white = max(max(foam, lipF), boil); thick = max(max(thick, boil), lipF * smoothstep(.35, .8, ph));
    /* ---- light on it */
    float sunV = (wave > .5 ? vS.x : 1.) * (1. - .85 * roofed); float ao = (wave > .5 ? mix(.25, 1., vS.y) : 1.) * (1. - .85 * stand.y);
    #ifdef RIDER
    { vec4 o = ownM * vec4(vW + Ng * .02, 1.); vec3 c = o.xyz / o.w; if (all(greaterThan(c, vec3(0.))) && all(lessThan(c, vec3(1.)))) { float sh = 0.; for (int i = 0; i < 4; i++) { vec2 o2 = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.) * .0035; sh += texture(ownMap, vec3(c.xy + o2, c.z - .004)); } sunV *= mix(1., sh * .25, smoothstep(0., .06, min(min(c.x, 1. - c.x), min(c.y, 1. - c.y)))); } }
    #endif
    vec3 skyA = uSkyA; float nl = dot(Nw, uSun), wrap = clamp(nl * .75 + .25, 0., 1.);
    /* inside the water: how far one sees into it, what it gives back */
    float cosV = clamp(dot(Nw, V), .03, 1.); float deep = max(0., vP.z), through = min(vF.w, 6.) * 1.02, look = wave > .5 && q > -6. ? mix(through, deep / max(.35, sqrt(1. - (1. - V.y * V.y) * .56)), smoothstep(2.2, 4.5, abs(q))) : deep / max(.35, sqrt(1. - (1. - V.y * V.y) * .56));
    float tall = smoothstep(.06, .42, hk); look = mix(deep / max(.35, sqrt(1. - (1. - V.y * V.y) * .56)), look, wave > .5 ? tall : 1.); /* (a wave that has spent itself is the water it lies on) */ float off = -vW.z - 72.; vec3 turq = vec3(.014, .29, .32), blue = vec3(.007, .13, .235), navy = vec3(.005, .055, .125); float offB = mix(off, uRoll.w, uRoll.x), gr = smoothstep(.44, .60, texture2D(tRip, mix(vW.xz, O, uRoll.x) * .0061 + .2).a) * smoothstep(26., 50., offB); if (uRoll.x > .5) { offB += 70. * (texture2D(tRip, O * .0019 + .6).a - .5); for (int i = 0; i < 4; i++) { vec4 I = uIsle[i]; if (I.z <= 0.) continue; float q = length((vW.xz - I.xy) * vec2(1., I.w)) / I.z + (gr - .5) * .25; offB = mix(offB, 8., smoothstep(3.4, 1.5, q)); gr *= smoothstep(1.4, 3., q); } } vec3 body = mix(turq, blue, smoothstep(40., 120., offB + gr * 26.)); body = mix(body, navy, smoothstep(110., 300., offB)) * (1. - gr * .38); if (uRoll.x > .5) body = mix(body, vec3(.10, .50, .47), smoothstep(26., 6., offB) * .75);
    vec3 Ns = normalize(Ng + (Nw - Ng) * (1.6 + 1.4 * face)); vec3 E = (uSunC * sunV * (.14 + .70 * clamp(dot(Ns, uSun) * .85 + .12, 0., 1.)) + skyA * 1.1 * ao * (.75 + .5 * Ns.y)) * .3183 * (1. + face * (fs.a - .5) * .34);
    vec3 ext = vec3(.95, .115, .10); vec3 Tr = exp(-ext * look); float mist = 1. - exp(-look * .85);
    vec3 bodyW = mix(mix(vec3(.006, .105, .152), vec3(.058, .44, .40), exp(-look * .55)), body * .72, 1. - tall * wave * smoothstep(6., 3., abs(q))); vec3 inner = bodyW * mist * E * mix(1.12, .82, face); inner += vec3(.0, .085, .075) * cave * uSunC * .22;
    /* thin water at the top of the wave: the sky and the sun come through it from behind */
    float thin = tall * wave * (1. - back) * smoothstep(3.2, 1.2, q); float gs = pow(clamp(dot(-V, uSun) * .5 + .5, 0., 1.), 3.);
    vec3 behind = mix(vec3(0.), (vec3(.50, .66, .74) + uSunC * .34 * gs) * mix(.45, 1., ao), thin); inner += behind * exp(-vec3(1.5, .24, .27) * look) * .62;
    /* the bottom, with the sun's net of light on it */
    float a1 = texture2D(tFoam, vW.xz * .23 + uT * .013).r, a2 = texture2D(tFoam, vW.zx * .19 - uT * .017 + .4).r; float net = pow(clamp(1. - abs(a1 - a2) * 2.6, 0., 1.), 5.) * smoothstep(.08, .5, deep) * exp(-deep * .7) * (1. - roofed);
    float floorK = 1. - smoothstep(5., 8.5, off); vec3 sandC = vec3(.52, .43, .30) * (uSunC * .5 * (.85 + net * .95) + skyA) * .3183 * 1.1; inner += (1. - thin) * sandC * Tr * (1. - .0 * floorK) * smoothstep(8., 1., deep) ;
    /* bubbles under the foam make it milky */
    float milk = clamp(left.y * 1.1 + wht * .6, 0., 1.); inner = mix(inner, vec3(.16, .56, .54) * E * 1.25, milk * .55 * (1. - thin * .3));
    /* on it: the sky, the beach, the sun */
    vec3 R = reflect(-V, Nw); float low1 = smoothstep(.0, -.22, R.y); R.y = abs(R.y) + .01; float F = .02 + .98 * pow(1. - cosV, 5.); F *= mix(1., .82, 1. - far) * mix(.35, 1., smoothstep(.0, .22, deep + hk)); vec3 mir = textureLod(tSky, R, mix(.4 + 2.6 * (1. - far), 4.2, uFree)).rgb; mir = mix(mir, min(mir, vec3(.62, .74, .86)), uFree * .8 * (1. - uRoll.x)); mir = min(mir, mix(vec3(30.), uSkyA * 3.6 + uSunC * .12, uRoll.x)); mir = mix(mir, body * E * 1.4, low1 * .8) * mix(.35, 1., ao);
    if (uFree > .5 && uRoll.x < .5) { inner *= 1. - .72 * stand.y; glass = mirrored(vW, normalize(vec3(R.x, max(R.y, .004), R.z)), .0012 * dist); mir = mix(mir, glass.rgb, glass.a); }
    vec2 gl = rip(O * .83 + uT * vec2(.05, -.04)) * .13 * exp(-dist * .03); vec3 Ngl = normalize(Nw - Tx * gl.x - Tz * gl.y); vec3 H = normalize(V + uSun); float nh = clamp(dot(Ngl, H), 0., 1.), rough = mix(.0042, .03, 1. - far) , dd = nh * nh * (rough - 1.) + 1.; float spec = rough / (3.1416 * dd * dd) * .25 * (.02 + .98 * pow(1. - clamp(dot(V, H), 0., 1.), 5.)) / max(.12, cosV) * step(0., nl); spec *= mix(1., smoothstep(.42, .72, f1.b * .35 + f2.g * .65) * .8, uFree); vec3 water = mix(inner, mir, F) + uSunC * min(spec, 14.) * sunV * smoothstep(0., .1, nl);
    /* foam in the light: heaps with blue shade between them */
    /* (a boat's wash and what lies on calm water: lumps and hollows of its own, not one sheet of white) */ float lump = 1.; if (uFree > .5 && white > .02) { vec2 c = O * .52 + f1.gb * .03, c2 = O * 1.7; float b0 = texture2D(tFoam, c).b, m2 = texture2D(tFoam, c2).b; hg += (vec2(texture2D(tFoam, c + vec2(.015, 0.)).b, texture2D(tFoam, c + vec2(0., .015)).b) - b0) * 7. + (vec2(texture2D(tFoam, c2 + vec2(.02, 0.)).b, texture2D(tFoam, c2 + vec2(0., .02)).b) - m2) * 3.5; lump = .40 + .42 * b0 + .34 * m2; }
    vec3 Nf = normalize(Ng - Tx * (hg.x + s.x) + Tz * -(hg.y + s.y));
    float fn = max(clamp(dot(Nf, uSun) * .62 + .38, 0., 1.), .5 * smoothstep(.02, .3, tip) * clamp(-dot(Nf, uSun), 0., 1.)), cav = mix(1., smoothstep(.02, .62, heap), boil * .8); vec3 snow = vec3(1.18, 1.30, 1.42) * (uSunC * fn * sunV * mix(.62, 1., cav) + skyA * vec3(1.05, 1.2, 1.25) * ao * mix(.5, 1.05, cav)) * .3183 * 1.02; snow = mix(snow, snow * vec3(.70, .93, .95) + inner * .25, (1. - thick) * .55); snow += vec3(.02, .10, .10) * (1. - cav) * boil; snow = mix(snow, snow * vec3(.42, 1.02, .96), cave);
    snow *= lump; float bubble = mix(1., .60 + .42 * f2.b + .26 * f2.g, (1. - .75 * boil) * mix(.95, .6, thick)); vec3 col = mix(water, snow * bubble, clamp(white, 0., 1.));
    /* the edge on the sand */
    float lap = .017 * sin(vW.x * .61 + sin(vW.x * .23) * 1.9 + uT * .06) + .010 * sin(vW.x * 1.83 + sin(vW.x * .7) * 1.2 - uT * .11), ed = max(0., vP.z + lap * smoothstep(-75., -71.5, vW.z)); float shore = smoothstep(-77., -72., vW.z), rim = (1. - smoothstep(.0, .07, ed)) * shore; float sf = cover(rim * mix(.85, .60, uFree), mix(pat, pat * .6 + f2.g * .25 + f1.b * .15, uFree), .12) * smoothstep(.0, .12, rim); col = mix(col, vec3(1.12, 1.22, 1.3) * (uSunC * .62 * (1. - .8 * roofed) + skyA) * .3183 * mix(1., .70 + .30 * f2.r, uFree), sf * .85); white = max(white, sf);
    float alpha = max(max(max(white, 1. - exp(-look * 1.15)), F), stand.y * .72 * smoothstep(0., .1, deep)); alpha = mix(alpha, 1., smoothstep(4., 7.5, off)); if (uBody.w > 0.) alpha = mix(alpha, min(alpha, max(max(white, F), .40)), uBody.w * smoothstep(uBody.z, uBody.z * .5, length(vW.xz - uBody.xy))); alpha = max(alpha, thin); alpha *= mix(1., smoothstep(.0, .03, ed), shore * (1. - wave * step(.05, hk)));
    /* seen from below: a round window on the sky, round it the deep mirrored */
    if (cameraPosition.y < vW.y - .02 && uFree > .5) { vec3 Nd = Nw; if (dot(Nd, V) > 0.) Nd = -Nd; float ci = clamp(-dot(Nd, V), 0., 1.), win = smoothstep(.62, .74, ci); vec3 T = refract(-V, Nd, 1.333); T = dot(T, T) < .5 ? vec3(0., 1., 0.) : normalize(T); T.y = abs(T.y); vec3 sk = textureLod(tSky, T, 1.).rgb * vec3(.62, .95, .92) + uSunC * pow(max(dot(T, uSun), 0.), 90.) * 1.6, un = vec3(.016, .185, .22) * (.62 + .9 * smoothstep(.25, .8, f1.r * .5 + f2.b * .5) * smoothstep(.0, .5, ci) + .5 * clamp(Nd.x * .9 + .3, 0., 1.)); col = mix(un, sk, win); col = mix(col, vec3(.55, .75, .74), clamp(foam, 0., 1.) * .5); alpha = 1.; }
    bool low = uFree > .5 && cameraPosition.y < vW.y - .02; col = col.r + col.g + col.b < 60. ? max(col, vec3(0.)) : vec3(1.); float fg = 1. - exp(-fogDensity * fogDensity * dist * dist); vec3 fogC = fogColor; if (uRoll.x > .5) { fogC = textureLod(tSky, normalize(vec3(-V.x, .035, -V.z)), 2.5).rgb; fogC = min(fogC, vec3(2.4)); fg = 1. - exp(-dist * fogDensity); } col = mix(col, fogC, low ? 0. : fg); if (!(alpha >= 0.)) alpha = 1.; gl_FragColor = vec4(col, min(alpha, 1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    if (low) gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(fogColor, 1.)).rgb, fg); /* (as three does it: the same haze as all round down there) */
  }`;

export interface SurfWater { mesh: THREE.Mesh; tris: number; profile: Profile; /** shared with the spray, which rides the same wave */ uniforms: Record<string, THREE.IUniform>; head: string; table: string; swells: Swell[]; hero: Swell | null; /** the water that streams by, seen from the wave (m/s) */ stream: THREE.Vector2; splats: Splat[]; /** the boards that cut the water */ boards: { x: number; z: number; yaw: number; len: number; wid: number; k: number; lean: number; /** and how it lies: its height, nose down, roll: the water makes room for it */ y?: number; pitch?: number; roll?: number }[]; /** 0 to 1: the wave has broken for good, its foam falls apart */ spent: number; lane: number; rider: number; wide: number; /** no lesson: the fine part of the sheet lies round whoever is in the water */ free: boolean; /** out on the open sea: the game's own swell there; `uO` in the uniforms then says where in the world this sheet lies */ roll: { open: number; time: number; off: number } | null; /** a boat's waves */ hull: { x: number; z: number; yaw: number; v: number; half: number; wide: number; bend: number } | null; gate: { x: number; half: number; k: number } | null; gone: { x: number; half: number; k: number } | null; ownStream: number; at(x: number, z: number): { y: number; dx: number; dz: number }; phase(x: number): number; crest(x: number): number; /** where foam left at (x, z) belongs on the sheet that remembers it: along the surface, not the map */ along(x: number, z: number): number; /** the ridden wave's height there */ high(x: number): number; update(dt: number, r: { x: number; z: number }): void; reset(): void; shade(u: Record<string, THREE.IUniform> | null): void; dispose(): void }

export function makeSurfWater(r: THREE.WebGLRenderer, tier: Tier, sky: { value: THREE.Texture | null }, fog: THREE.FogExp2): SurfWater {
  const pc = tier === "pc", T = makeProfile(pc ? 60 : 36, pc ? 18 : 10, pc ? 34 : 20), tex = (d: Float32Array) => { const t = new THREE.DataTexture(d, T.cols, ROWS, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }, rip = ripples(r, pc ? 512 : 256), fo = foams(r, pc ? 1024 : 512), tA = tex(T.a), tB = tex(T.b);
  // ---- the sheet: columns close together round the rider, rows close together on the wave
  const near = pc ? 0.1 : 0.17, half = pc ? 9 : 7.5, xs: number[] = [0]; for (let x = 0, d = near; x < 760; ) { x += d; if (x > half) d *= pc ? 1.045 : 1.075; xs.push(x); } const X = [...xs.slice(1).reverse().map((x) => -x), ...xs];
  const fr = pc ? 90 : 46, bk = pc ? 110 : 60, rows: [number, number][] = []; for (let i = 0; i < fr; i++) rows.push([-1, 1 - i / fr]); for (let c = 0; c < T.cols; c++) rows.push([c, 0]); for (let i = 1; i <= bk; i++) rows.push([-2, i / bk]);
  const p = new Float32Array(X.length * rows.length * 3), ix: number[] = []; let o = 0; rows.forEach(([c, f], j) => X.forEach((x, i) => { p[o++] = x; p[o++] = c; p[o++] = f; if (i && j) { const a = j * X.length + i; ix.push(a - X.length - 1, a - X.length, a - 1, a - X.length, a, a - 1); } }));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aAt", new THREE.BufferAttribute(p, 3)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const U: Record<string, THREE.IUniform> = { uT: { value: 0 }, uO: { value: new THREE.Vector2() }, uWin: { value: new THREE.Vector2(-60, -84) }, uHero: { value: new THREE.Vector4(-90, 0, 1, 0) }, uCurl: { value: new THREE.Vector4(-62, -1, 0, 0) }, uLane: { value: new THREE.Vector3(-60, -60, 48) }, uMore: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uMoreB: { value: Array.from({ length: MAX }, () => new THREE.Vector2()) }, uSplat: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uHull: { value: new THREE.Vector4() }, uHullB: { value: new THREE.Vector4() }, uFree: { value: 0 }, uRoll: { value: new THREE.Vector4() } };
  const W: Record<string, THREE.IUniform> = { ...U, tA: { value: tA }, tB: { value: tB }, tFoam: { value: fo.texture }, tRip: { value: rip.texture }, tSky: sky, uMesh: { value: new THREE.Vector4(-60, 0, 0, T.cols) }, uSun: { value: SUN }, uSunC: { value: new THREE.Vector3(...SUN_COLOR) }, fogColor: { value: fog.color }, fogDensity: { value: fog.density }, uGate: { value: new THREE.Vector4() }, uGone: { value: new THREE.Vector4() }, uCalm: { value: 1 }, uSkyA: { value: new THREE.Vector3(0.42, 0.55, 0.7) }, uIsle: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uBody: { value: new THREE.Vector4(0, 0, 3, 0) }, uBoard: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uBoardB: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uBoardC: { value: [new THREE.Vector4(), new THREE.Vector4()] }, ...FLOATS };
  const uSpent = { value: 0 }; W.uSpent = uSpent;
  const sheet = new FoamSheet(r, pc ? 768 : 384, `${HEAD} uniform vec4 uSplat[6]; uniform sampler2D tFoam; uniform float uSpent;
    vec2 foamSource(vec2 p){ vec2 p0 = p; float h = uHero.y * edgeOf(p.x), t = (p.y - uHero.x - crookOf(p.x)) / uHero.z, ph = phaseOf(p.x, uCurl.x, uCurl.y), n = texture2D(tFoam, p * .11 + uT * .07).b; p.x += (texture2D(tFoam, p * .043 + .2).b - .5) * 3.4 + (n - .5) * 1.2; ph = phaseOf(p.x, uCurl.x, uCurl.y); float w = sst(.52, .72, ph) * smoothstep(3.9, 3.1, t + n) * smoothstep(-2.6, -1.0, t - n) * smoothstep(.15, .5, h); w *= 1. - uSpent; vec2 s = vec2(w * mix(.62, 1.05, texture2D(tFoam, (p0 + uO) * .31).r), w);
      for (int i = 0; i < ${MAX}; i++) { vec4 m = uMore[i]; if (m.y < .05) continue; float q = p.y - m.x - bendOf(p.x, uMoreB[i].x), b = sst(.45, .8, phaseOf(p.x, m.z, m.w)) * smoothstep(3.6, 2.6, q + n) * smoothstep(-2.4, -.8, q - n) * smoothstep(.12, .4, m.y * edgeOf(p.x)); s = max(s, vec2(b * mix(.8, 1., n), b)); }
      for (int i = 0; i < 6; i++) { vec4 q = uSplat[i]; if (q.w <= 0.) continue; float own = 1. - uFree; vec4 t1 = texture2D(tFoam, (p0 + uO) * .19), t2 = texture2D(tFoam, (p0 + uO).yx * .83); /* (what a board leaves is as wide as it likes, torn at its edges and has holes) */ float l = length(p0 - q.xy + (n - .5) * .16 * own) / (q.z * mix(1., mix(.62, 1.7, t1.b), own)); s = max(s, vec2(smoothstep(1., .25, l + (n - .5) * .7 + (t2.r - .5) * 1.25 * own) * q.w * mix(1., smoothstep(.10, .52, t1.r * .6 + t2.b * .4), own), smoothstep(1., .0, l) * q.w * mix(.24, .6, uFree))); } return s; }`, { ...U, tFoam: W.tFoam, uSpent });
  W.tLeft = sheet.map;
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG(pc), uniforms: W, transparent: true, side: THREE.DoubleSide, depthWrite: true, forceSinglePass: true });
  const mesh = new THREE.Mesh(g, mat); mesh.name = "surf-water"; mesh.frustumCulled = false; mesh.renderOrder = 2;
  const wob = (x: number, t: number) => 0.2 * Math.sin(x * 1.31 + t * 1.9) + 0.13 * Math.sin(x * 2.9 - t * 3.1) + 0.08 * Math.sin(x * 6.1 + t * 4.3), phaseAt = (x: number, curl: number, cap: number) => { let d = curl - x; d += wob(x, U.uT.value) * sst(-0.6, 0.8, d) + (self.hero?.peak ?? 0) * (Math.sin(x * 0.52 + U.uT.value * 0.74) + 0.7 * Math.sin(x * 0.93 - U.uT.value * 1.13 + 1)) * sst(0.5, 2.4, d); const q = d < 0 ? d / 7.5 : d < 3.22 ? d / 4.6 : 0.7 + (d - 3.22) / 9; return cap - Math.log(1 + Math.exp((cap - q) * 7)) / 7; };
  const swellAt = (x: number, z: number, t: number) => { const R = self.roll; if (R) { const o = U.uO.value as THREE.Vector2; x += o.x; z += o.y; return openSwell(x, z, R.time, R.open) + 0.05 * Math.sin(x * 0.31 + z * 0.23 + t * 1.1) + 0.035 * Math.sin(x * -0.53 + z * 0.71 + t * 1.5) + 0.03 * Math.sin(x * 1.1 + z * 0.8 + t * 1.9) + 0.018 * Math.sin(x * -1.7 + z * 2.1 + t * 2.6); } const far = sst(-71, -84, z), w = Math.sin(z * 0.62 - t * 1.36 + Math.sin(x * 0.045) * 1.6 + Math.sin(x * 0.013 + 2) * 2); return 0.045 * Math.sin(t * 0.55 + x * 0.021) + 0.07 * w * sst(-70.5, -76, z) + (0.05 * Math.sin(x * 0.31 + z * 0.23 + t * 1.1) + 0.035 * Math.sin(x * -0.53 + z * 0.71 + t * 1.5) + 0.02 * Math.sin(x * 1.3 + z * 0.9 + t * 2.1)) * far; };
  const humpAt = (q: number, ph: number) => { const s = 1.7 * sst(0.35, 1, ph), w = 2.5 + (1 - 2.5) * sst(-1, 0.3, ph), a = q > s ? (q - s) / w : q < 0 ? q / 2.9 : 0; return Math.exp(-a * a) * (1 - 0.28 * sst(0.5, 1.2, ph)); };
  const self: SurfWater & { ownFlow: number } = {
    mesh, tris: ix.length / 3, profile: T, uniforms: W, head: HEAD, table: VERT.slice(VERT.indexOf("vec4 tab("), VERT.indexOf("vec3 flat3(")), swells: [], hero: null, stream: new THREE.Vector2(), splats: [], boards: [], spent: 0, lane: -60, rider: -60, wide: 48, free: false, roll: null, hull: null, gate: null, gone: null, ownStream: 0, ownFlow: 0,
    crest(x) { const h = self.hero, q = (x - self.rider) / 7; return h ? h.z - 0.36 * (x - self.rider) / Math.sqrt(1 + q * q) * h.bend : -900; },
    high(x) { const h = self.hero; if (!h) return 0; const d = x - h.curl, q = (d - 0.1) / 2.6; return h.h * (1 - sst(0.2, 0.5, Math.abs(x - self.lane) / self.wide)) * (1 + 0.075 * Math.sin(x * 0.43 + (U.uT.value as number) * 0.38) + 0.045 * Math.sin(x * 1.07 - (U.uT.value as number) * 0.57 + 1)) * (1 + (h.peak ?? 0) * (Math.exp(-q * q) - 1.05 * sst(1.8, 9.5, d))); },
    along(x, z) { const h = self.hero; if (!h || h.h < 0.05) return z; const k = U.uHero.value.z, q = (z - self.crest(x)) / k; return q > 6 || q < 0 ? z : self.crest(x) + faceAt(T, self.phase(x), q).flow * k; },
    phase(x) { return self.hero ? phaseAt(x, self.hero.curl, self.hero.cap) : -1; },
    at(x, z) {
      const t = U.uT.value, edge = (a: number) => 1 - sst(0.2, 0.5, Math.abs(a - self.lane) / self.wide), y = (a: number, b: number) => { let v = LEVEL + swellAt(a, b, t); for (const w of self.swells) { if (w === self.hero || w.h < 0.01) continue; const q0 = (a - self.rider) / 7, q = b - w.z + 0.36 * (a - self.rider) / Math.sqrt(1 + q0 * q0) * w.bend; if (Math.abs(q) < 9) v += w.h * edge(a) * humpAt(q, phaseAt(a, w.curl, w.cap)); } if (self.hero) { const k = U.uHero.value.z; v += self.high(a) * faceAt(T, phaseAt(a, self.hero.curl, self.hero.cap), (b - self.crest(a)) / k).y; } return v; };
      const e = 0.12, c = y(x, z); return { y: c, dx: (y(x + e, z) - y(x - e, z)) / (2 * e), dz: (y(x, z + e) - y(x, z - e)) / (2 * e) };
    },
    update(dt, me) {
      U.uT.value += dt; const h = self.hero, O = U.uO.value as THREE.Vector2; O.x -= self.stream.x * dt; O.y -= self.stream.y * dt; self.ownFlow -= self.ownStream * dt; (U.uWin.value as THREE.Vector2).set(self.lane, self.free ? me.z : Math.max(-104, Math.min(-82, me.z - 4)));
      (U.uHero.value as THREE.Vector4).set(h ? h.z : self.free ? Math.min(me.z, -72) : me.z - 30, h ? h.h : 0, h ? Math.min(1.16, Math.max(0.6, Math.sqrt((h.h * (1 + (h.peak ?? 0))) / DRAWN))) : 1, self.ownFlow); (U.uCurl.value as THREE.Vector4).set(h ? h.curl : 0, h ? h.cap : -1, h ? h.bend : 0, h?.peak ?? 0); (U.uLane.value as THREE.Vector3).set(self.lane, self.rider, self.wide); W.uFree.value = self.free ? 1 : 0; (W.uRoll.value as THREE.Vector4).set(self.roll ? 1 : 0, self.roll?.open ?? 0, self.roll?.time ?? 0, self.roll?.off ?? 0);
      const more = self.swells.filter((w) => w !== h); for (let i = 0; i < MAX; i++) { const w = more[i]; (U.uMore.value as THREE.Vector4[])[i].set(w?.z ?? 0, w?.h ?? 0, w?.curl ?? 0, w?.cap ?? -1); (U.uMoreB.value as THREE.Vector2[])[i].set(w?.bend ?? 0, 0); }
      for (let i = 0; i < 6; i++) { const s = self.splats[i]; (U.uSplat.value as THREE.Vector4[])[i].set(s?.x ?? 0, s ? self.along(s.x, s.z) : 0, s?.r ?? 1, s?.k ?? 0); }
      for (let i = 0; i < 2; i++) { const b = self.boards[i]; (W.uBoard.value as THREE.Vector4[])[i].set(b?.x ?? 0, b?.z ?? 0, Math.sin(b?.yaw ?? 0), Math.cos(b?.yaw ?? 0)); (W.uBoardB.value as THREE.Vector4[])[i].set(b?.len ?? 1, b?.wid ?? 1, b?.k ?? 0, b?.lean ?? 0); (W.uBoardC.value as THREE.Vector4[])[i].set(b?.y ?? 0, Math.sin(b?.pitch ?? 0), Math.sin(b?.roll ?? 0), b?.y === undefined ? 0 : 1); } uSpent.value = self.spent;
      { const b = self.hull; (U.uHull.value as THREE.Vector4).set(b?.x ?? 0, b?.z ?? 0, Math.sin(b?.yaw ?? 0), Math.cos(b?.yaw ?? 0)); (U.uHullB.value as THREE.Vector4).set(b?.v ?? 0, b?.half ?? 1, b?.bend ?? 0, b?.wide ?? 1); }
      (W.uGate.value as THREE.Vector4).set(self.gate?.x ?? 0, self.gate?.half ?? 0, self.gate?.k ?? 0, 0); (W.uGone.value as THREE.Vector4).set(self.gone?.x ?? 0, self.gone?.half ?? 0, self.gone?.k ?? 0, 0); (W.uMesh.value as THREE.Vector4).x = Math.round(me.x / near) * near; if (dt > 0) sheet.step(dt);
    },
    reset() { sheet.step(0, true); }, shade(u) { mat.defines = u ? { RIDER: 1 } : {}; if (u) Object.assign(W, u); mat.needsUpdate = true; },
    dispose() { g.dispose(); mat.dispose(); sheet.dispose(); rip.dispose(); fo.dispose(); tA.dispose(); tB.dispose(); },
  };
  return self;
}
