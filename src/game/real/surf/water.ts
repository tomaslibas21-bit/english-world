// The sea of the surf lesson in the realistic look: one sheet of water from the sand to the horizon, with the waves the
// rules send (Surf.ts) as part of it, so nothing has to meet anything else. The wave to be ridden has a lip that pitches,
// a tube and white water (profile.ts); the others are humps and rollers of the same sea. Foam is remembered where it was
// left (textures.ts, FoamSheet) and breaks up into lace; while one rides, the water streams by as it does for a surfer.
import { LEVEL, seaY, SAND, SWELL, WAKE } from "../town/swell";
import { findSea, LIGHT, WAVES, windMap } from "../town/water";
import { together } from "../cast/coarse";
import * as THREE from "three";
import { ROLL, openSwell } from "../../kit/openSea";
import { HAZE_GLSL, SUN, SUN_COLOR } from "../light";
import type { Tier } from "../materials";
import { DRAWN, P0, P1, ROWS, faceAt, makeProfile, type Profile } from "./profile";
import { FoamSheet, SHEET, foams } from "./textures";

/** The real town's sea at rest (the game's own lies at -0.25). */
export { LEVEL } from "../town/swell";
/** One wave as the water draws it. */
export interface Swell { /** its crest over the lane (world z) and how high (m) */ z: number; h: number; /** where the curl is (world x; the white water is on the smaller side) */ curl: number; /** how far it may have broken: -1 a soft swell, 0 steep, 2 all white */ cap: number; /** its own bend round the rider: 0 straight, 1 as the game bends it */ bend: number; /** how much higher it stands by the curl (0.3 = by a third) */ peak?: number }
export interface Splat { x: number; z: number; r: number; k: number }
const MAX = 3, N = (x: number) => x.toFixed(4);

// ---- the wave's rules once in the shader's language and once in ours
// Far across the 760 m sheet phase is p to float precision. Stop there before exp(7 * (cap - p)) overflows.
// uHero holds the crest position, height, length scale and current. uCurl holds its
// place along the beach, how far it has broken, its bend and the extra height at the curl.
// uRoll gives the open sea, strength, clock and distance offshore for the boat trip.
const HEAD = `
  uniform float uT; uniform vec2 uO, uWin; uniform vec4 uHero, uCurl; uniform vec3 uLane; uniform vec4 uMore[${MAX}]; uniform vec2 uMoreB[${MAX}];
  float sst(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
  float edgeOf(float x){ return 1. - smoothstep(.2, .5, abs(x - uLane.x) / uLane.z); }
  float highOf(float x){ float d = x - uCurl.x, q = (d - .1) / 2.6; return uHero.y * edgeOf(x) * (1. + .075 * sin(x * .43 + uT * .38) + .045 * sin(x * 1.07 - uT * .57 + 1.)) * (1. + uCurl.w * (exp(-q * q) - 1.05 * sst(1.8, 9.5, d))); }
  float bendOf(float x, float k){ float q = (x - uLane.y) / 7.; return -.36 * (x - uLane.y) * inversesqrt(1. + q * q) * k; }
  float crookOf(float x){ return bendOf(x, uCurl.z) + (.62 * sin(x * .47 + uT * .35) + .34 * sin(x * 1.13 - uT * .5) + .16 * sin(x * 2.7 + uT * 1.1)) * smoothstep(1.8, 6.5, uCurl.x - x) * min(1., uHero.y); }
  float phaseOf(float x, float curl, float cap){ float d = curl - x, w = .20 * sin(x * 1.31 + uT * 1.9) + .13 * sin(x * 2.9 - uT * 3.1) + .08 * sin(x * 6.1 + uT * 4.3); d += w * smoothstep(-.6, .8, d) + uCurl.w * (1.3 * sin(x * .52 + uT * .74) + .9 * sin(x * .93 - uT * 1.13 + 1.)) * smoothstep(.5, 2.4, d); float p = d<0. ? d/7.5 : d<3.22 ? d/4.6 : .7+(d-3.22)/9.; if(cap-p>12.)return p; return cap-log(1.+exp((cap-p)*7.))/7.; }
  ${SAND}
  uniform vec4 uRoll;
  float openAt(vec2 p, float t){ float h = sin(p.x * .08 + t * .9) * .12 + cos(p.y * .11 + t * .7) * .1 + sin(p.x * .05 - t * 1.9) * .045; ${ROLL.map(([a, b, c, d]) => `h += uRoll.y * ${N(d)} * sin(p.x * ${N(a)} + p.y * ${N(b)} + t * ${N(c)});`).join(" ")} return h + .05 * sin(p.x * .31 + p.y * .23 + uT * 1.1) + .035 * sin(p.x * -.53 + p.y * .71 + uT * 1.5) + .03 * sin(p.x * 1.1 + p.y * .8 + uT * 1.9) + .018 * sin(p.x * -1.7 + p.y * 2.1 + uT * 2.6); }
  ${SWELL}
  float swellAt(vec2 p){ return uRoll.x > .5 ? openAt(p + uO, uRoll.z) : swell(p, uT); }
  float humpAt(float q, float p){ float s = 1.7 * sst(.35, 1., p), w = mix(2.5, 1.0, sst(-1., .3, p)), a = q > s ? (q - s) / w : q < 0. ? q / 2.9 : 0.; return exp(-a * a) * mix(1., .72, sst(.5, 1.2, p)); }
  uniform float uFree;
  ${WAKE}
  float moreAt(vec2 p){ float y = hullAt(p); for (int i = 0; i < ${MAX}; i++) { vec4 m = uMore[i]; if (m.y < .01) continue; float q = p.y - m.x - bendOf(p.x, uMoreB[i].x); if (abs(q) < 9.) y += m.y * edgeOf(p.x) * humpAt(q, phaseOf(p.x, m.z, m.w)); } return y; }
`;
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// aAt runs along the beach. Its second value selects a point of the wave drawing.
// For the flat rows before and after the drawing it is -1 or -2, and z runs from 0 to 1.
// Each board presses a trough into the water for a short way behind its tail.
const VERT = `
  precision highp float; precision highp sampler2D; precision highp int;
  attribute vec3 aAt;
  uniform sampler2D tA, tB, tFoam; uniform vec4 uMesh;
  varying vec3 vW, vN; varying vec4 vF, vS; varying vec3 vP;
  ${HEAD}
  vec4 tab(sampler2D t, int c, float p){ float r = clamp((p - ${N(P0)}) / ${N(P1 - P0)}, 0., 1.) * ${N(ROWS - 1)}; int i = int(min(floor(r), ${N(ROWS - 2)})); return mix(texelFetch(t, ivec2(c, i), 0), texelFetch(t, ivec2(c, i + 1), 0), r - float(i)); }
  vec3 pointAt(float x, vec4 a){
    float z = uHero.x + crookOf(x) + a.x * uHero.z;
    return vec3(x, a.y * highOf(x), uHero.y < .01 ? min(z, -68.45) : z);
  }
  vec3 onWave(float x, int c){ return pointAt(x, tab(tA, c, phaseOf(x, uCurl.x, uCurl.y))); }
  vec3 flat3(float x, float f, float front){ float z; if (front > 0.) { float t = uHero.x + crookOf(x) + 6. * uHero.z; t = min(t, -68.45); z = mix(t, -68.4, pow(f, 1.25)); } else { float t = uHero.x + crookOf(x) - 6.5 * uHero.z; z = t - (f < .72 ? 34. * f / .72 * (.55 + .45 * f / .72) : 34. + 860. * pow((f - .72) / .28, 3.2)); } return vec3(x, 0., z); }
  vec3 whole(vec3 p){ p.y += ${N(LEVEL)} + swellAt(p.xz) + moreAt(p.xz); return p; }
  uniform vec4 uBoard[2], uBoardB[2], uBoardC[2];
  vec3 pressed(vec3 p){ for (int i = 0; i < 2; i++) { vec4 B = uBoardB[i], C = uBoardC[i]; if (C.w <= 0.) continue; vec2 e = p.xz - uBoard[i].xy; if (dot(e, e) > 9.) continue; float al = dot(e, uBoard[i].zw), ac = dot(e, vec2(uBoard[i].w, -uBoard[i].z)), h = B.x * .5, k = smoothstep(-h - 1.0, -h + .15, al) * smoothstep(-(h*.7),-(h*.2),-al) * (1. - smoothstep(B.y * .46, B.y * .5 + .38, abs(ac))), y = C.x + C.z * clamp(ac, -B.y * .5, B.y * .5) - C.y * al + .035; p.y = mix(p.y, min(p.y, max(y, p.y - .55)), k); } return p; }
  void main(){
    float x = aAt.x + uMesh.x; vec3 p, dx, dz; vec4 a = vec4(9.), b = vec4(1., 1., 0., 1.); float ph = -1., e = .05;
    if (aAt.y > -.5) { int c = int(aAt.y + .5), n = int(uMesh.w) - 1; ph = phaseOf(x, uCurl.x, uCurl.y); a = tab(tA, c, ph); b = tab(tB, c, ph); p = whole(pointAt(x, a)); dx = whole(onWave(x + e, c)) - p; dz = whole(onWave(x, max(c - 1, 0))) - whole(onWave(x, min(c + 1, n)));
      vF = vec4(mix(p.z, uHero.x + crookOf(x) + a.z * uHero.z, smoothstep(.12, .67, uHero.y)), ph, a.x, a.w * uHero.z); if (uHero.y < .01) { vF = vec4(p.z, -1., 9., 6.); b = vec4(1., 1., 0., 1.); } }
    else { float fr = aAt.y > -1.5 ? 1. : -1.; vec3 q = flat3(x, aAt.z, fr); p = whole(q); dx = whole(q + vec3(.1, 0., 0.)) - p; dz = whole(q + vec3(0., 0., .1)) - whole(q - vec3(0., 0., .1)); vF = vec4(p.z, ph, fr * 9., 6.); }
    { vec3 p2 = pressed(p); if (p2.y < p.y - .001 || uBoardC[0].w > 0.) { dx = pressed(p + dx) - p2; dz = pressed(p + dz * .5) - pressed(p - dz * .5); p = p2; } }
    vec3 n = cross(dz, dx); float nl = length(n); n = nl > 1e-7 ? n / nl : vec3(0., 1., 0.); float hk = highOf(x);
    /* white water is heaped up */
    float wht = sst(.5, .78, ph) * step(-.5, aAt.y) * smoothstep(-3.9,-3.,-a.x) * smoothstep(-4.5, -1.2, a.x) + .22 * b.z * sst(.1, .4, ph) * step(-.5, aAt.y);
    if (wht > .01) { vec2 u = vec2(x + uO.x * .6, p.z - p.y * 1.1); float hp = texture2DLodEXT_(tFoam, u * .21 + vec2(uT * .05, -uT * .42)) * .6 + texture2DLodEXT_(tFoam, u * .47 + vec2(-uT * .09, -uT * .75)) * .4; p += n * (hp - .42) * .52 * wht * min(1., hk); }
    float s = max(-9., sandAt(p.z)), over = p.y - s; p.y = max(p.y, s + .006);
    vW = p; vN = n; vS = b; vP = vec3(wht, hk, over); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`.replace(/texture2DLodEXT_\((\w+), /g, "foamHeap($1, ").replace("void main(){", "float foamHeap(sampler2D t, vec2 u){ return textureLod(t, u, 2.).b; }\n  void main(){");

const FRAG = (pc: boolean) => HAZE_GLSL + `
  precision highp float; precision highp sampler2D;
  varying vec3 vW, vN; varying vec4 vF, vS; varying vec3 vP;
  uniform sampler2D uRip, tFoam, tLeft; uniform samplerCube tSky; uniform vec3 uSun, uSunC; uniform vec3 fogColor; uniform float fogDensity; uniform vec4 uGate; uniform vec4 uGone; uniform float uCalm; uniform vec3 uSkyA; uniform vec4 uIsle[4]; /* cays: where, how wide */ uniform vec3 uPaint[2], uRail[2]; uniform float uSpent; uniform vec4 uBoard[2], uBoardB[2], uBoardC[2]; /* where, which way; length, width, how hard it works, lean */
  #ifdef RIDER
  uniform highp sampler2DShadow ownMap; uniform mat4 ownM;
  #endif
  uniform float uT, uFree;
  uniform vec2 uO, uWin;
  uniform vec4 uHero, uRoll, uHull, uHullB;
  #define uRock tFoam
  ${WAVES(pc)} ${LIGHT}
  float cover(float d, float pat, float soft){ return smoothstep(1. - d - soft, 1. - d + soft, pat); }
  void main(){
    vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; vec3 Ng = vN / max(length(vN), 1e-4); if (dot(Ng, V) < 0. && vF.z < 7.) Ng = gl_FrontFacing ? Ng : -Ng;
    float ph = vF.y, q = vF.z, wave = step(-8.9, q) * step(q, 8.9), back = vS.w, tip = vS.z, wht = vP.x, hk = vP.y; vec2 P = vec2(vW.x, vF.x), O = P + uO; float inWin = 1. - smoothstep(17., 21., max(abs(P.x - uWin.x), abs(P.y - uWin.y)));
    /* ---- the surface: long ripples, short ones, and on the face fine lines drawn up it */
    float face = wave * smoothstep(.10, .57, hk) * (1. - back) * smoothstep(-4.2,-2.2,-q), far = exp(-dist * .022);
    // The second coordinate follows the skin of the wave, even round the lip.
    dX = dFdx(O); dY = dFdy(O); lost = 0.; rims = 0.;
    float span = max(length(dX), length(dY));
    float gust = .53 + .29 * sin(O.x * .27 + O.y * .49 - .95 * uT);
    vec2 s = waves(O, uT, gust, -vW.z - 72.) * uCalm;
    // The current draws small crests up the face and stretches them into fine lines.
    vec2 run = O + vec2(0., uHero.w);
    ${pc ? "s += small(run * vec2(1., .48), vec2(.998, .063), .89, -.54, .32 * face, uT) * vec2(1., .45);" : ""}
    s *= mix(.73, .67, face) * (1. - .31 * face * smoothstep(.0, .6, ph));
    vec3 Tx = normalize(vec3(1., 0., 1e-3) - Ng * Ng.x), Tz = cross(Tx, Ng); vec3 Nw = normalize(Ng - Tx * s.x + Tz * s.y * -1.);
    /* ---- foam: what has been left, what falls, what boils */
    vec2 left = texture2D(tLeft, O / ${N(SHEET)}).rg * inWin; vec4 f1 = texture2D(tFoam, vec2(O.x * .8 - O.y * .6, O.x * .6 + O.y * .8) * .163), f2 = texture2D(tFoam, vec2(O.x * .37 + O.y * .93, O.y * .37 - O.x * .93) * .43 + .31);
    vec4 fs = texture2D(tFoam, vec2(run.x * .43 + f2.r * .025, run.y * .10)); float pat = mix(f1.r * .5 + f2.r * .5, fs.r * .52 + fs.a * .26 + f2.r * .22, face * .85)${pc ? " + (texture2D(tFoam, O * 1.63).r - .5) * mix(.16, .30, uFree) * exp(-dist * .16)" : ""}, d = left.x * mix(1., .9, face); d += .5 * uFree * (.035 + .12 * face) * smoothstep(.62, .88, gust) * smoothstep(-60.,-14.,-(-72.-vW.z));
    float foam = cover(d * mix(.84, .93, max(uFree, smoothstep(.75, 1., left.y))), pat, mix(.07, .17, d)) * smoothstep(.015, .20, d) * mix(1., .25 + .75 * smoothstep(.08, .5, d), uFree); foam *= 1. - .8 * (1. - uFree) * clamp(left.x * 1.6, 0., 1.) * smoothstep(-.55,-.2,-left.y) * smoothstep(-.56,-.36,-(f2.r*.45+fs.a*.35+f1.b*.2)); /* (what a board leaves is lace, not a ribbon) */ /* (on a wave's face the white is drawn up in threads: thin, broken, never a painted patch) */ { vec4 th = texture2D(tFoam, vec2(O.x * 1.05 + f2.r * .03, (O.y + uHero.w) * .23) + .17); float lace = smoothstep(.40, .66, th.a * .46 + th.r * .30 + f2.g * .24); foam *= mix(1., .10 + .90 * lace, face * (1. - uFree) * .92); } float thick = smoothstep(.45, 1., d) * foam;

    /* the board: water that parts along its rails and boils behind its tail */
    for (int i = 0; i < 2; i++) { vec4 B = uBoardB[i]; if (B.z <= 0.) continue; vec2 e = vW.xz - uBoard[i].xy; if (dot(e, e) > 9.) continue; float al = dot(e, uBoard[i].zw) / (B.x * .5), ac = dot(e, vec2(uBoard[i].w, -uBoard[i].z)), hw = B.y * .5 * sqrt(max(.02, 1. - al * al * (al > 0. ? 1. : .55))), rl = abs(ac) - hw, wob = (f2.b - .5) * .22 + (f1.g - .5) * .12, side = 1. + .9 * clamp(sign(ac) * B.w * 1.6, -.9, 1.), hard = clamp(abs(B.w), 0., 1.);
      float band = (1. - smoothstep(.0,.035+(.03+.08*hard)*smoothstep(-.45,.9,-al)*side,rl+wob*.35)) * smoothstep(-.55, 0., -al) * smoothstep(-1.45, -.98, al), tail = smoothstep(.85, 1.02, -al) * smoothstep(-1.45 - .3 * hard, -1.05, al) * (1. - smoothstep(.04, .17 + .10 * hard, abs(ac) + wob * .7)), all = max(band, tail); foam = max(foam, clamp(all * B.z, 0., .86) * smoothstep(.36, .76, fs.a * .35 + f2.r * .35 + f2.b * .2 + all * mix(.12, .24, hard))); thick = max(thick, all * .4); }
    // The wake spreads and then opens into threads, still stuck to the moving face.
    float traced = smoothstep(.025, .35, left.x) * (1. - smoothstep(.29, .66, left.y));
    float lace = smoothstep(.37, .68, fs.a * .38 + f2.r * .36 + f1.g * .26 + .18 * left.x);
    foam = max(foam, traced * (.10 + .76 * lace));
    /* the lip: glass, then streaks, then torn white */
    vec2 lu = vec2(P.x + uO.x * .5, vF.x); vec4 fl = texture2D(tFoam, vec2(lu.x * .33, lu.y * .16 + uT * .55)); float tear = smoothstep(.12, .5, ph) * smoothstep(.1, 1., tip) ;
    float lipF = wave * (1. - back) * step(.0, ph) * clamp(cover(tear * .95 + smoothstep(.4, .75, ph) * .75 * step(.02, tip), fl.a * .55 + fl.r * .45, .12), 0., 1.) * smoothstep(-.02, .12, ph);
    // Shreds left on the back slide down more slowly than the water on the face.
    float blown = wave * back * smoothstep(-.6, .39, ph) * (1. - smoothstep(.18, 3.4, abs(q)));
    foam = max(foam, blown * smoothstep(.52, .78, fl.a * .55 + f2.b * .45 + .22 * blown) * .83);
    /* white water */
    vec2 bu = vec2(P.x + uO.x * .6, vW.z - vW.y * 1.1); vec4 b1 = vec4(.5), b2 = b1, b3 = b1; vec2 hg = vec2(0.); vec2 ux = dFdx(bu), uy = dFdy(bu);
    if (wht > .004) { vec2 q1 = bu * .21 + vec2(uT * .05, -uT * .42), q2 = bu * .47 + vec2(-uT * .09, -uT * .75); b1 = textureGrad(tFoam, q1, ux * .21, uy * .21); b2 = textureGrad(tFoam, q2, ux * .47, uy * .47); b3 = textureGrad(tFoam, bu * 1.35 + vec2(uT * .1, -uT * 1.1), ux * 1.35, uy * 1.35); hg = vec2(textureGrad(tFoam, q2 + vec2(.012, 0.), ux * .47, uy * .47).b - b2.b, textureGrad(tFoam, q2 + vec2(0., .012), ux * .47, uy * .47).b - b2.b) * 5. * wht; }
    float heap = b1.b * .5 + b2.b * .32 + b3.b * .18;
    float boil = clamp(cover(wht * 1.25, heap * .5 + b2.r * .25 + b3.g * .25, .18), 0., 1.) * smoothstep(.0, .35, wht) * smoothstep(uSpent * 1.1 - .25, uSpent * 1.1, heap * .55 + f1.r * .45);
    /* ---- the way the learner is to go: a clear lane up the face between two lines of foam */
    if (uGate.y > 0. || uGone.z > 0.) { float up1 = smoothstep(-2.9,-2.2,-q) * wave * (1. - back); vec2 g = uGate.y > 0. ? uGate.xy : uGone.xy; /* (the water runs up it slightly askew) */ float k = uGate.y > 0. ? uGate.z : uGone.z, dx = abs(P.x - g.x), hw = g.y + .10 * smoothstep(.6, 2.4, q) + .05 * sin(vF.x * 3.1 + uT * 2.), rail = (1. - smoothstep(.01, .145, abs(dx - hw - .1 + (f1.b - .5) * .42 + (f2.r - .5) * .20 + .07 * sin(vF.x * 1.7 + g.x)))), in1 = 1. - smoothstep(hw - .2, hw, dx); foam = mix(foam, 0., in1 * up1 * k); lipF *= 1. - in1 * k * .9; foam = max(foam, cover(rail * .60 * k * up1, f2.r * .42 + fs.a * .34 + f1.r * .24, .15) * mix(.17, .73, smoothstep(.39, .66, f2.b * .55 + fs.a * .45))); }
    float cave = wave * (1. - back) * (1. - smoothstep(.30, .85, vS.y)) * smoothstep(.0, .3, hk); /* (inside the tube: green glass with little white on it) */ foam *= 1. - .8 * cave; lipF *= 1. - .55 * cave; boil *= 1. - .72 * cave; lipF *= smoothstep(uSpent * 1.1 - .25, uSpent * 1.1, f1.r * .5 + f2.r * .5); float white = max(max(foam, lipF), boil); thick = max(max(thick, boil), lipF * smoothstep(.35, .8, ph));
    /* ---- light on it */
    float sunV = wave > .5 ? vS.x : 1., ao = wave > .5 ? mix(.25, 1., vS.y) : 1.;
    #ifdef RIDER
    { vec4 o = ownM * vec4(vW + Ng * .02 + vec3(s.x, 0., s.y) * .22, 1.); vec3 c = o.xyz / o.w; if (all(greaterThan(c, vec3(0.))) && all(lessThan(c, vec3(1.)))) { float sh = 0.; for (int i = 0; i < 4; i++) { vec2 o2 = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.) * .006; sh += texture(ownMap, vec3(c.xy + o2, c.z - .004)); } sunV *= mix(1., .32 + sh * .17, smoothstep(0., .06, min(min(c.x, 1. - c.x), min(c.y, 1. - c.y)))); } }
    #endif
    vec3 skyA = uSkyA; float nl = dot(Nw, uSun), wrap = clamp(nl * .75 + .25, 0., 1.);
    /* inside the water: how far one sees into it, what it gives back */
    float cosV = clamp(dot(Nw, V), .03, 1.); float deep = max(0., vP.z), through = min(vF.w, 6.) * 1.02, look = wave > .5 && q > -6. ? mix(through, deep / max(.35, sqrt(1. - (1. - V.y * V.y) * .56)), smoothstep(2.2, 4.5, abs(q))) : deep / max(.35, sqrt(1. - (1. - V.y * V.y) * .56));
    float tall = smoothstep(.06, .42, hk); look = mix(deep / max(.35, sqrt(1. - (1. - V.y * V.y) * .56)), look, wave > .5 ? tall : 1.); /* (a wave that has spent itself is the water it lies on) */ float off = -vW.z - 72.; vec3 turq = vec3(.014, .29, .32), blue = vec3(.007, .13, .235), navy = vec3(.005, .055, .125); float offB = mix(off, uRoll.w, uRoll.x), gr = smoothstep(.44, .60, texture2D(tFoam, mix(vW.xz, O, uRoll.x) * .0061 + .2).a) * smoothstep(26., 50., offB); if (uRoll.x > .5) { offB += 70. * (texture2D(tFoam, O * .0019 + .6).a - .5); for (int i = 0; i < 4; i++) { vec4 I = uIsle[i]; if (I.z <= 0.) continue; float q = length((vW.xz - I.xy) * vec2(1., I.w)) / I.z + (gr - .5) * .25; offB = mix(offB, 8., smoothstep(-3.4,-1.5,-q)); gr *= smoothstep(1.4, 3., q); } } vec3 body = mix(turq, blue, smoothstep(40., 120., offB + gr * 26.)); body = mix(body, navy, smoothstep(110., 300., offB)) * (1. - gr * .38); if (uRoll.x > .5) body = mix(body, vec3(.10, .50, .47), smoothstep(-26.,-6.,-offB) * .75);
    // Finish the foam lookups and their screen derivatives before any neighbour is discarded.
    /* (nor into a boat: a sea higher than her stern stays outside) */ if (uFree > .5 && uHullB.y > .1) { vec2 e = vW.xz - uHull.xy; float t = dot(e, uHull.zw) / uHullB.y, ac = abs(dot(e, vec2(uHull.w, -uHull.z))); if (t > -.97 && t < .96 && ac < uHullB.w * .93 * (t > 0. ? pow(max(0., 1. - pow(t, 2.2)), .8) : 1. - .08 * t * t)) discard; }
    /* (no water runs through a board: it lies in a hollow of its own, its working rail further under) */
    for (int i = 0; i < 2; i++) { vec4 B = uBoardB[i], C = uBoardC[i]; if (C.w <= 0.) continue; vec2 e = vW.xz - uBoard[i].xy; float al = dot(e, uBoard[i].zw), ac = dot(e, vec2(uBoard[i].w, -uBoard[i].z)), t = al / (B.x * .5); if (abs(t) > .985) continue; float hw = B.y * .5 * sqrt(max(0., 1. - t * t * (t > 0. ? 1. : .62))) - .03 - .045 * max(0., sign(ac) * B.w), y = C.x + C.z * ac - C.y * al; if (abs(ac) < hw && vW.y > y + .05 + .16 * t * t * step(0., t) && vW.y < y + .5) discard; }
    vec3 Ns = normalize(Ng + (Nw - Ng) * (1.6 + 1.4 * face)); vec3 E = (uSunC * sunV * (.14 + .70 * clamp(dot(Ns, uSun) * .85 + .12, 0., 1.)) + skyA * 1.1 * ao * (.75 + .5 * Ns.y)) * .3183 * (1. + face * (fs.a - .5) * .34);
    vec3 ext = vec3(.95, .115, .10); vec3 Tr = exp(-ext * look); float mist = 1. - exp(-look * .85);
    vec3 bodyW = mix(mix(vec3(.003, .079, .112), vec3(.019, .40, .37), exp(-look * .55)), body * .72, 1. - tall * wave * smoothstep(-6.,-3.,-abs(q))); vec3 inner = bodyW * mist * E * mix(1.12, .82, face); inner += vec3(.0, .085, .075) * cave * uSunC * .22;
    /* thin water at the top of the wave: the sky and the sun come through it from behind */
    float thin = tall * wave * (1. - back) * smoothstep(-3.2,-1.2,-q); float gs = pow(clamp(dot(-V, uSun) * .5 + .5, 0., 1.), 3.);
    float glow = thin * exp(-max(0., through) * 1.67) * (.44 + .56 * ao);
    inner += vec3(.12, .70, .52) * glow * (.72 + gs * 1.5);
    inner += vec3(.035, .27, .23) * tip * tall * (1. - wht) * (.47 + .53 * sunV);
    inner += vec3(.13, .32, .31) * rims * sunV * (.48 + .19 * face);
    /* the bottom, with the sun's net of light on it */
    vec3 T = refract(-V, Nw, .7502);
    vec2 floorP = vW.xz + T.xz * min(3., deep / max(.48, -T.y));
    float net = sunlight(floorP + uSun.xz * min(deep, 3.) * .88, uT) * (1. - smoothstep(.055, .38, span));
    float floorK = 1. - smoothstep(5., 8.5, off); vec3 sandC = vec3(.52, .43, .30) * (uSunC * .5 * (.85 + net * .95) + skyA) * .3183 * 1.1; inner += (1. - thin) * sandC * Tr * (1. - .0 * floorK) * smoothstep(-8.,-1.,-deep) ;
    /* bubbles under the foam make it milky */
    float milk = clamp(left.y * 1.1 + wht * .6, 0., 1.); inner = mix(inner, vec3(.16, .56, .54) * E * 1.25, milk * .55 * (1. - thin * .3));
    /* on it: the sky, the beach, the sun */
    vec3 R = reflect(-V, Nw); float low1 = smoothstep(0., .22, -R.y); R.y = abs(R.y) + .01; float F = .02 + .98 * pow(1. - cosV, 5.); F *= mix(1., .82, 1. - far) * mix(.35, 1., smoothstep(.0, .22, deep + hk)); vec3 mir = textureLod(tSky, R, mix(${pc ? "5.6" : "4.6"}, 4.2, uFree)).rgb; mir *= mix(vec3(.62, .78, .86), vec3(1.), uFree); /* (the sky lies on a wave as a soft light, not cloud by cloud: sharper, it broke up into grains) */ mir = mix(mir, min(mir, vec3(.62, .74, .86)), uFree * .8 * (1. - uRoll.x)); mir = min(mir, mix(vec3(1.06, 1.19, 1.28), uSkyA * 3.6 + uSunC * .12, uRoll.x)); mir = mix(mir, body * E * 1.4, low1 * .8) * mix(.35, 1., ao);

    /* a board and who stands on it, mirrored in the water before them: broken up by the ripples, stronger where one looks along the water */
    if (uFree < .5) for (int i = 0; i < 2; i++) { vec4 C = uBoardC[i], B = uBoardB[i]; if (C.w <= 0.) continue; vec2 c0 = uBoard[i].xy, e0 = vW.xz - c0; if (dot(e0, e0) > 30.) continue; vec3 Q = reflect(-V, normalize(mix(Ng, Nw, .42))); Q.y = abs(Q.y) + .03; vec2 axis = uBoard[i].zw, right = vec2(axis.y, -axis.x);
      float dy = C.x + .04 + C.z * dot(e0, right) - C.y * dot(e0, axis) - vW.y;
      float t = clamp(dy / max(.05, Q.y - C.z * dot(Q.xz, right) + C.y * dot(Q.xz, axis)), 0., 2.5);
      float edge = length(vec2(dot(e0, axis) / (B.x * .52), dot(e0, right) / (B.y * .57)));
      float dark = (1. - smoothstep(.84, 1.47, edge)) * (1. - smoothstep(.055, .38, abs(dy)));
      inner *= 1. - .42 * dark;
      vec2 e = e0 + Q.xz * t; float al = dot(e, uBoard[i].zw) / (B.x * .5), ac = dot(e, vec2(uBoard[i].w, -uBoard[i].z)), hw = B.y * .5 * sqrt(max(.03, 1. - al * al * .8));
      float un = smoothstep(-1.08,-.92,-abs(al)) * smoothstep(-(hw+.07),-(hw-.05),-abs(ac)) * smoothstep(-.04, .055, dy); float t2 = clamp(-dot(e0, Q.xz) / max(1e-3, dot(Q.xz, Q.xz)), 0., 7.), y2 = vW.y + Q.y * t2 - C.x, man = smoothstep(-.34,-.1,-length(e0+Q.xz*t2)) * smoothstep(.0, .06, y2) * smoothstep(-1.62,-1.42,-y2) * (1. - un);
      vec3 mc = mix(vec3(.50, .26, .15), vec3(.13, .035, .11), smoothstep(.62, .72, y2)) * (uSunC * .16 + skyA * .55), bc = mix(uPaint[i], uRail[i], smoothstep(hw - .14, hw - .06, abs(ac))) * (uSunC * .10 + skyA * .55); float k = max(un, man) * (1. - white) * (.55 + .45 * f1.b); mir = mix(mir, mix(mc, bc, un), k * .80); F = max(F, .33 * k * (1. - smoothstep(.36, .99, cosV))); }
    float spec = flash(V, Nw, uSun) * (.24 + .38 * smoothstep(.31, .75, f2.b)) * sunV * smoothstep(.03, .29, nl);
    F /= 1. + 24. * lost;
    vec3 water = mix(inner, mir, F) + uSunC * spec;
    /* foam in the light: heaps with blue shade between them */
    vec2 flecks = vec2(f1.g + f2.b, f2.g + fs.r) - 1.;
    hg += flecks * (1. - boil) * .82;
    float lump = mix(.62 + .61 * f2.b + .21 * f1.g, 1., boil);
    vec3 Nf = normalize(Ng - Tx * (hg.x + s.x) + Tz * -(hg.y + s.y));
    float fn = max(clamp(dot(Nf, uSun) * .62 + .38, 0., 1.), .5 * smoothstep(.02, .3, tip) * clamp(-dot(Nf, uSun), 0., 1.)), cav = mix(1., smoothstep(.02, .62, heap), boil * .8); vec3 snow = vec3(1.18, 1.30, 1.42) * (uSunC * fn * sunV * mix(.62, 1., cav) + skyA * vec3(1.05, 1.2, 1.25) * ao * mix(.5, 1.05, cav)) * .3183 * 1.02; snow = mix(snow, snow * vec3(.70, .93, .95) + inner * .25, (1. - thick) * .55); snow += vec3(.02, .10, .10) * (1. - cav) * boil; snow = mix(snow, snow * vec3(.42, 1.02, .96), cave);
    snow *= lump; float bubble = mix(1., .60 + .42 * f2.b + .26 * f2.g, (1. - .75 * boil) * mix(.95, .6, thick)); vec3 col = mix(water, snow * bubble, clamp(white, 0., 1.));
    /* the edge on the sand */
    float lap = .017 * sin(vW.x * .61 + sin(vW.x * .23) * 1.9 + uT * .06) + .010 * sin(vW.x * 1.83 + sin(vW.x * .7) * 1.2 - uT * .11), ed = max(0., vP.z + lap * smoothstep(-75., -71.5, vW.z)); float shore = smoothstep(-77., -72., vW.z), rim = (1. - smoothstep(.0, .07, ed)) * shore; float sf = cover(rim * mix(.85, .60, uFree), mix(pat, pat * .6 + f2.g * .25 + f1.b * .15, uFree), .12) * smoothstep(.0, .12, rim); col = mix(col, vec3(1.12, 1.22, 1.3) * (uSunC * .62 + skyA) * .3183 * mix(1., .70 + .30 * f2.r, uFree), sf * .85); white = max(white, sf);
    float alpha = max(max(white, 1. - exp(-look * 1.15)), F);
    alpha = max(thin, mix(alpha, 1., smoothstep(4., 7.5, off)));
    alpha *= mix(1., smoothstep(.0, .03, ed), shore * (1. - wave * step(.05, hk)));
    /* seen from below: a round window on the sky, round it the deep mirrored */
    if (cameraPosition.y < vW.y - .02 && uFree > .5) { vec3 Nd = Nw; if (dot(Nd, V) > 0.) Nd = -Nd; float ci = clamp(-dot(Nd, V), 0., 1.), win = smoothstep(.62, .74, ci); vec3 T = refract(-V, Nd, 1.333); T = dot(T, T) < .5 ? vec3(0., 1., 0.) : normalize(T); T.y = abs(T.y); vec3 sk = textureLod(tSky, T, 1.).rgb * vec3(.62, .95, .92) + uSunC * pow(max(dot(T, uSun), 0.), 90.) * 1.6, un = vec3(.016, .185, .22) * (.62 + .9 * smoothstep(.25, .8, f1.r * .5 + f2.b * .5) * smoothstep(.0, .5, ci) + .5 * clamp(Nd.x * .9 + .3, 0., 1.)); col = mix(un, sk, win); col = mix(col, vec3(.55, .75, .74), clamp(foam, 0., 1.) * .5); alpha = 1.; }
    bool low = uFree > .5 && cameraPosition.y < vW.y - .02; col = col.r + col.g + col.b < 60. ? max(col, vec3(0.)) : vec3(1.); float fg = 1. - exp(-fogDensity * fogDensity * dist * dist); vec3 fogC = HAZE_C; if (uRoll.x > .5) { fogC = textureLod(tSky, normalize(vec3(-V.x, .035, -V.z)), 2.5).rgb; fogC = min(fogC, vec3(2.4)); fg = 1. - exp(-dist * fogDensity); } col = mix(col, fogC, low ? 0. : fg); if (!(alpha >= 0.)) alpha = 1.; gl_FragColor = vec4(col, min(alpha, 1.));
    /* (nor into a boat: a sea higher than her stern stays outside) */ if (uFree > .5 && uHullB.y > .1) { vec2 e = vW.xz - uHull.xy; float t = dot(e, uHull.zw) / uHullB.y, ac = abs(dot(e, vec2(uHull.w, -uHull.z))); if (t > -.97 && t < .96 && ac < uHullB.w * .93 * (t > 0. ? pow(max(0., 1. - pow(t, 2.2)), .8) : 1. - .08 * t * t)) discard; }
    /* (no water runs through a board: it lies in a hollow of its own, its working rail further under) */
    for (int i = 0; i < 2; i++) { vec4 B = uBoardB[i], C = uBoardC[i]; if (C.w <= 0.) continue; vec2 e = vW.xz - uBoard[i].xy; float al = dot(e, uBoard[i].zw), ac = dot(e, vec2(uBoard[i].w, -uBoard[i].z)), t = al / (B.x * .5); if (abs(t) > .985) continue; float hw = B.y * .5 * sqrt(max(0., 1. - t * t * (t > 0. ? 1. : .62))) - .03 - .045 * max(0., sign(ac) * B.w), y = C.x + C.z * ac - C.y * al; if (abs(ac) < hw && vW.y > y + .05 + .16 * t * t * step(0., t) && vW.y < y + .5) discard; }
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    if (low) gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(HAZE_C, 1.)).rgb, fg); /* (as three does it: the same haze as all round down there) */
  }`;

export interface SurfWater { mesh: THREE.Mesh; tris: number; profile: Profile; /** shared with the spray, which rides the same wave */ uniforms: Record<string, THREE.IUniform>; head: string; table: string; swells: Swell[]; hero: Swell | null; /** the water that streams by, seen from the wave (m/s) */ stream: THREE.Vector2; splats: Splat[]; /** the boards that cut the water */ boards: { paint?: THREE.Color; rail?: THREE.Color; x: number; z: number; yaw: number; len: number; wid: number; k: number; lean: number; /** and how it lies: its height, nose down, roll: the water makes room for it */ y?: number; pitch?: number; roll?: number }[]; /** 0 to 1: the wave has broken for good, its foam falls apart */ spent: number; lane: number; rider: number; wide: number; /** no lesson: the fine part of the sheet lies round whoever is in the water */ free: boolean; /** out on the open sea: the game's own swell there; `uO` in the uniforms then says where in the world this sheet lies */ roll: { open: number; time: number; off: number } | null; /** a boat's waves */ hull: { x: number; z: number; yaw: number; v: number; half: number; wide: number; bend: number } | null; gate: { x: number; half: number; k: number } | null; gone: { x: number; half: number; k: number } | null; ownStream: number; at(x: number, z: number): { y: number; dx: number; dz: number }; phase(x: number): number; crest(x: number): number; /** where foam left at (x, z) belongs on the sheet that remembers it: along the surface, not the map */ along(x: number, z: number): number; /** the ridden wave's height there */ high(x: number): number; placeBoards(): void; update(dt: number, r: { x: number; z: number }): void; reset(): void; shade(u: Record<string, THREE.IUniform> | null): void; dispose(): void }

/** (worked out beforehand by whoever has time for it: 0.1 s) */
export const profileFor = (tier: Tier) => (tier === "pc" ? makeProfile(60, 18, 34) : makeProfile(36, 10, 20));
export function makeSurfWater(r: THREE.WebGLRenderer, tier: Tier, sky: { value: THREE.Texture | null }, fog: THREE.FogExp2, root: THREE.Object3D | null = null): SurfWater {
  const pc = tier === "pc", T = profileFor(tier), tex = (d: Float32Array) => { const t = new THREE.DataTexture(d, T.cols, ROWS, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }, shared = findSea(root)?.wave, rip = shared ?? windMap(tier), fo = foams(r, pc ? 1024 : 512), tA = tex(T.a), tB = tex(T.b);
  // ---- the sheet: columns close together round the rider, rows close together on the wave
  const near = pc ? 0.1 : 0.17, half = pc ? 9 : 7.5, xs: number[] = [0]; for (let x = 0, d = near; x < 760; ) { x += d; if (x > half) d *= pc ? 1.045 : 1.075; xs.push(x); } const X = [...xs.slice(1).reverse().map((x) => -x), ...xs];
  const fr = pc ? 90 : 46, bk = pc ? 110 : 60, rows: [number, number][] = []; for (let i = 0; i < fr; i++) rows.push([-1, 1 - i / fr]); for (let c = 0; c < T.cols; c++) rows.push([c, 0]); for (let i = 1; i <= bk; i++) rows.push([-2, i / bk]);
  const p = new Float32Array(X.length * rows.length * 3), ix: number[] = []; let o = 0; rows.forEach(([c, f], j) => X.forEach((x, i) => { p[o++] = x; p[o++] = c; p[o++] = f; if (i && j) { const a = j * X.length + i; ix.push(a - X.length - 1, a - X.length, a - 1, a - X.length, a, a - 1); } }));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aAt", new THREE.BufferAttribute(p, 3)); /* (seen from far off every other point will do: a quarter of the triangles, `drawList`) */ const full = Uint32Array.from(ix), few: number[] = [], by2 = (n: number) => { const l: number[] = []; for (let i = 0; i < n - 1; i += 2) l.push(i); l.push(n - 1); return l; }, cx = by2(X.length), cj = by2(rows.length); for (let j = 1; j < cj.length; j++) for (let i = 1; i < cx.length; i++) { const a = cj[j - 1] * X.length, b = cj[j] * X.length; few.push(a + cx[i - 1], a + cx[i], b + cx[i - 1], a + cx[i], b + cx[i], b + cx[i - 1]); } together(g, [full, Uint32Array.from(few)]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const U: Record<string, THREE.IUniform> = { uT: { value: 0 }, uO: { value: new THREE.Vector2() }, uWin: { value: new THREE.Vector2(-60, -84) }, uHero: { value: new THREE.Vector4(-90, 0, 1, 0) }, uCurl: { value: new THREE.Vector4(-62, -1, 0, 0) }, uLane: { value: new THREE.Vector3(-60, -60, 48) }, uMore: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uMoreB: { value: Array.from({ length: MAX }, () => new THREE.Vector2()) }, uSplat: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uHull: { value: new THREE.Vector4() }, uHullB: { value: new THREE.Vector4() }, uFree: { value: 0 }, uRoll: { value: new THREE.Vector4() } };
  const W: Record<string, THREE.IUniform> = { ...U, tA: { value: tA }, tB: { value: tB }, tFoam: { value: fo.texture }, uRip: { value: rip }, tSky: sky, uMesh: { value: new THREE.Vector4(-60, 0, 0, T.cols) }, uSun: { value: SUN }, uSunC: { value: new THREE.Vector3(...SUN_COLOR) }, fogColor: { value: fog.color }, fogDensity: { value: fog.density }, uGate: { value: new THREE.Vector4() }, uGone: { value: new THREE.Vector4() }, uCalm: { value: 1 }, uSkyA: { value: new THREE.Vector3(0.42, 0.55, 0.7) }, uIsle: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uBody: { value: new THREE.Vector4(0, 0, 3, 0) }, uPaint: { value: [new THREE.Color(), new THREE.Color()] }, uRail: { value: [new THREE.Color(), new THREE.Color()] }, uBoard: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uBoardB: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uBoardC: { value: [new THREE.Vector4(), new THREE.Vector4()] }, };
  const uSpent = { value: 0 }; W.uSpent = uSpent;
  const sheet = new FoamSheet(r, pc ? 768 : 384, `${HEAD} uniform vec4 uSplat[6]; uniform sampler2D tFoam; uniform float uSpent;
    vec2 foamSource(vec2 p){
      vec2 p0 = p, s = vec2(0.);
      float n = texture2D(tFoam, p * .11 + uT * .07).b;
      // Only a curling wave leaves a line of foam along its whole length.
      if (uHero.y > .05) {
        float h = uHero.y * edgeOf(p.x), t = (p.y - uHero.x - crookOf(p.x)) / uHero.z;
        p.x += (texture2D(tFoam, p * .043 + .2).b - .5) * 3.4 + (n - .5) * 1.2;
        float ph = phaseOf(p.x, uCurl.x, uCurl.y);
        float w = sst(.52, .72, ph) * (1. - smoothstep(3.1, 3.9, t + n)) * smoothstep(-2.6, -1.0, t - n) * smoothstep(.15, .5, h);
        w *= 1. - uSpent;
        s = vec2(w * mix(.62, 1.05, texture2D(tFoam, (p0 + uO) * .31).r), w);
      }
      for (int i = 0; i < ${MAX}; i++) {
        vec4 m = uMore[i];
        if (m.y < .05) continue;
        float q = p.y - m.x - bendOf(p.x, uMoreB[i].x);
        float b = sst(.45, .8, phaseOf(p.x, m.z, m.w)) * (1. - smoothstep(2.6, 3.6, q + n)) * smoothstep(-2.4, -.8, q - n) * smoothstep(.12, .4, m.y * edgeOf(p.x));
        s = max(s, vec2(b * mix(.8, 1., n), b));
      }
      // All the drops in a patch of water share its bubbles.
      float width = 1., holes = 1., edge = (n - .5) * .7;
      if (uFree < .5 && uSplat[0].w > 0.) {
        vec4 t1 = texture2D(tFoam, (p0 + uO) * .19), t2 = texture2D(tFoam, (p0 + uO).yx * .83);
        width = mix(.62, 1.7, t1.b);
        holes = smoothstep(.10, .52, t1.r * .6 + t2.b * .4);
        edge += (t2.r - .5) * 1.25;
      }
      for (int i = 0; i < 6; i++) {
        vec4 q = uSplat[i];
        if (q.w <= 0.) continue;
        float l = length(p0 - q.xy + (n - .5) * .16 * (1. - uFree)) / (q.z * width);
        s = max(s, q.w * vec2((1. - smoothstep(.25, 1., l + edge)) * holes, (1. - smoothstep(0., 1., l)) * mix(.24, .6, uFree)));
      }
      return s;
    }`, { ...U, tFoam: W.tFoam, uSpent });
  W.tLeft = sheet.map;
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG(pc), uniforms: W, transparent: true, side: THREE.DoubleSide, depthWrite: true, forceSinglePass: true });
  const mesh: THREE.Mesh = new THREE.Mesh(g, mat);
  mesh.name = mat.name = "surf-water";
  mat.customProgramCacheKey = () => mat.name + "-" + tier;
  mesh.frustumCulled = false; mesh.renderOrder = 2;
  // By the beach we borrow the town's material. The rows over the bar stay close together.
  // The drawing of a curl uses aAt. Position can use the same triangles for the bay.
  let sea: ReturnType<typeof findSea>;
  const plain = mesh.onBeforeRender;
  W.uEdge = { value: Array.from({ length: 3 }, () => new THREE.Vector4()) };
  W.uBelow = { value: 0 };
  W.uHit = { value: Array.from({ length: 4 }, () => new THREE.Vector4()) };
  function bay(me: { x: number; z: number }) {
    if (!self.free || self.roll) {
      if (mesh.material !== mat) {
        mesh.position.set(0, 0, 0); mesh.material = mat; mesh.geometry = g;
        mesh.onBeforeRender = plain; mesh.receiveShadow = false;
      }
      return;
    }
    if (!sea) {
      sea = findSea(mesh.parent);
      if (!sea) return;
      const pos = new Float32Array(p.length), last = rows.length - 1;
      const depth = pc ? .088 : .156;
      for (let j = 0; j <= last; j++) {
        const far = Math.max(0, (j / last - .70) / .30);
        const z = -69 - j * depth - 52 * far ** 2 - 790 * far ** 8;
        X.forEach((x, i) => {
          const a = 3 * (j * X.length + i);
          pos[a] = x; pos[a + 2] = z;
        });
      }
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    }
    const close = me.z < -58;
    mesh.position.set(close ? Math.round(me.x / near) * near : 0, LEVEL, 0);
    mesh.material = sea.mesh.material; mesh.geometry = close ? g : sea.mesh.geometry;
    mesh.receiveShadow = true; mesh.onBeforeRender = drawBay;
  }
  const drawBay: THREE.Object3D["onBeforeRender"] = (_, __, camera) => sea?.draw(camera, W);
  const wob = (x: number, t: number) => 0.2 * Math.sin(x * 1.31 + t * 1.9) + 0.13 * Math.sin(x * 2.9 - t * 3.1) + 0.08 * Math.sin(x * 6.1 + t * 4.3), phaseAt = (x: number, curl: number, cap: number) => { let d = curl - x; d += wob(x, U.uT.value) * sst(-0.6, 0.8, d) + (self.hero?.peak ?? 0) * (1.3 * Math.sin(x * 0.52 + U.uT.value * 0.74) + 0.9 * Math.sin(x * 0.93 - U.uT.value * 1.13 + 1)) * sst(0.5, 2.4, d); const q = d < 0 ? d / 7.5 : d < 3.22 ? d / 4.6 : 0.7 + (d - 3.22) / 9; return cap - q > 12 ? q : cap - Math.log(1 + Math.exp((cap - q) * 7)) / 7; };
  const swellAt = (x: number, z: number, t: number) => { const R = self.roll; if (R) { const o = U.uO.value as THREE.Vector2; x += o.x; z += o.y; return openSwell(x, z, R.time, R.open) + 0.05 * Math.sin(x * 0.31 + z * 0.23 + t * 1.1) + 0.035 * Math.sin(x * -0.53 + z * 0.71 + t * 1.5) + 0.03 * Math.sin(x * 1.1 + z * 0.8 + t * 1.9) + 0.018 * Math.sin(x * -1.7 + z * 2.1 + t * 2.6); } return seaY(x, z, t) - LEVEL; };
  const humpAt = (q: number, ph: number) => { const s = 1.7 * sst(0.35, 1, ph), w = 2.5 + (1 - 2.5) * sst(-1, 0.3, ph), a = q > s ? (q - s) / w : q < 0 ? q / 2.9 : 0; return Math.exp(-a * a) * (1 - 0.28 * sst(0.5, 1.2, ph)); };
  const self: SurfWater & { ownFlow: number } = {
    mesh, tris: ix.length / 3, profile: T, uniforms: W, head: HEAD, table: VERT.slice(VERT.indexOf("vec4 tab("), VERT.indexOf("vec3 flat3(")), swells: [], hero: null, stream: new THREE.Vector2(), splats: [], boards: [], spent: 0, lane: -60, rider: -60, wide: 48, free: false, roll: null, hull: null, gate: null, gone: null, ownStream: 0, ownFlow: 0,
    crest(x) {
      const h = self.hero, q = (x - self.rider) / 7, t = U.uT.value;
      if (!h) return -900;
      const crooked = .62 * Math.sin(x * .47 + t * .35) + .34 * Math.sin(x * 1.13 - t * .5) + .16 * Math.sin(x * 2.7 + t * 1.1);
      return h.z - .36 * (x - self.rider) / Math.sqrt(1 + q * q) * h.bend + crooked * sst(1.8, 6.5, h.curl - x) * Math.min(1, h.h);
    },
    high(x) { const h = self.hero; if (!h) return 0; const d = x - h.curl, q = (d - 0.1) / 2.6; return h.h * (1 - sst(0.2, 0.5, Math.abs(x - self.lane) / self.wide)) * (1 + 0.075 * Math.sin(x * 0.43 + (U.uT.value as number) * 0.38) + 0.045 * Math.sin(x * 1.07 - (U.uT.value as number) * 0.57 + 1)) * (1 + (h.peak ?? 0) * (Math.exp(-q * q) - 1.05 * sst(1.8, 9.5, d))); },
    along(x, z) { const h = self.hero; if (!h || h.h < 0.05) return z; const k = U.uHero.value.z, q = (z - self.crest(x)) / k; return Math.abs(q) > 6 ? z : z + sst(.12, .67, h.h) * (faceAt(T, self.phase(x), q).flow - q) * k; },
    phase(x) { return self.hero ? phaseAt(x, self.hero.curl, self.hero.cap) : -1; },
    at(x, z) {
      const t = U.uT.value, edge = (a: number) => 1 - sst(0.2, 0.5, Math.abs(a - self.lane) / self.wide), y = (a: number, b: number) => { let v = LEVEL + swellAt(a, b, t); for (const w of self.swells) { if (w === self.hero || w.h < 0.01) continue; const q0 = (a - self.rider) / 7, q = b - w.z + 0.36 * (a - self.rider) / Math.sqrt(1 + q0 * q0) * w.bend; if (Math.abs(q) < 9) v += w.h * edge(a) * humpAt(q, phaseAt(a, w.curl, w.cap)); } if (self.hero) { const k = U.uHero.value.z; v += self.high(a) * faceAt(T, phaseAt(a, self.hero.curl, self.hero.cap), (b - self.crest(a)) / k).y; } return v; };
      const e = 0.12, c = y(x, z); return { y: c, dx: (y(x + e, z) - y(x - e, z)) / (2 * e), dz: (y(x, z + e) - y(x, z - e)) / (2 * e) };
    },
    // The board moves after it has read the wave. Use this frame's rail for the hollow and mirror.
    placeBoards() {
      for (let i = 0; i < 2; i++) {
        const b = self.boards[i];
        W.uBoard.value[i].set(b?.x ?? 0, b?.z ?? 0, Math.sin(b?.yaw ?? 0), Math.cos(b?.yaw ?? 0));
        W.uBoardB.value[i].set(b?.len ?? 1, b?.wid ?? 1, b?.k ?? 0, b?.lean ?? 0);
        W.uBoardC.value[i].set(b?.y ?? 0, Math.sin(b?.pitch ?? 0), Math.sin(b?.roll ?? 0), b?.y === undefined ? 0 : 1);
        if (b?.paint && b.rail) {
          W.uPaint.value[i].copy(b.paint);
          W.uRail.value[i].copy(b.rail);
        }
      }
    },
    update(dt, me) {
      bay(me);
      U.uT.value = sea && !self.roll ? sea.time.value + dt : U.uT.value + dt;
      const h = self.hero, O = U.uO.value as THREE.Vector2; O.x -= self.stream.x * dt; O.y -= self.stream.y * dt; self.ownFlow -= self.ownStream * dt; (U.uWin.value as THREE.Vector2).set(self.lane, self.free ? me.z : Math.max(-104, Math.min(-82, me.z - 4)));
      (U.uHero.value as THREE.Vector4).set(h ? h.z : self.free ? Math.min(me.z, -72) : me.z - 30, h ? h.h : 0, h ? Math.min(1.16, Math.max(0.6, Math.sqrt((h.h * (1 + (h.peak ?? 0))) / DRAWN))) : 1, self.ownFlow); (U.uCurl.value as THREE.Vector4).set(h ? h.curl : 0, h ? h.cap : -1, h ? h.bend : 0, h?.peak ?? 0); (U.uLane.value as THREE.Vector3).set(self.lane, self.rider, self.wide); W.uFree.value = self.free ? 1 : 0; (W.uRoll.value as THREE.Vector4).set(self.roll ? 1 : 0, self.roll?.open ?? 0, self.roll?.time ?? 0, self.roll?.off ?? 0);
      const more = self.swells.filter((w) => w !== h); for (let i = 0; i < MAX; i++) { const w = more[i]; (U.uMore.value as THREE.Vector4[])[i].set(w?.z ?? 0, w?.h ?? 0, w?.curl ?? 0, w?.cap ?? -1); (U.uMoreB.value as THREE.Vector2[])[i].set(w?.bend ?? 0, 0); }
      for (let i = 0; i < 6; i++) { const s = self.splats[i]; (U.uSplat.value as THREE.Vector4[])[i].set(s?.x ?? 0, s ? self.along(s.x, s.z) : 0, s?.r ?? 1, s?.k ?? 0); }
      if (self.free) self.placeBoards();
      uSpent.value = self.spent;
      { const b = self.hull; (U.uHull.value as THREE.Vector4).set(b?.x ?? 0, b?.z ?? 0, Math.sin(b?.yaw ?? 0), Math.cos(b?.yaw ?? 0)); (U.uHullB.value as THREE.Vector4).set(b?.v ?? 0, b?.half ?? 0, b?.bend ?? 0, b?.wide ?? 1); }
      (W.uGate.value as THREE.Vector4).set(self.gate?.x ?? 0, self.gate?.half ?? 0, self.gate?.k ?? 0, 0); (W.uGone.value as THREE.Vector4).set(self.gone?.x ?? 0, self.gone?.half ?? 0, self.gone?.k ?? 0, 0); (W.uMesh.value as THREE.Vector4).x = Math.round(me.x / near) * near; if (dt > 0) sheet.step(dt);
    },
    reset() { sheet.step(0, true); }, shade(u) { mat.defines = u ? { RIDER: 1 } : {}; if (u) Object.assign(W, u); mat.needsUpdate = true; },
    dispose() { g.dispose(); mat.dispose(); sheet.dispose(); if (!shared) rip.dispose(); fo.dispose(); tA.dispose(); tB.dispose(); },
  };
  return self;
}
