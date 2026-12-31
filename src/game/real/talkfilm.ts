// Talks as film, off unless chosen. `?talk=film` in the address switches it on and is remembered, `?talk=figure` switches it off
// again. Whoever is in the lists below has two short clips, both made from one and the same picture of them, made after this look's
// own talk: in one they listen, in the other they speak (tools/real/talk_clips.py cuts them out and packs
// them: colours above, how solid each dot is below). In a talk the clip stands where the figure's head and body are, as large as they
// are, in the finished picture; whatever stands before them hides it. From the learner's side of the talk only: where one looks over
// their shoulder at the learner, and everywhere outside a talk, one sees the figure.
// The change between listening and speaking isn't a cut: the clip that comes next already waits at a moment that looks much like the
// one now on the screen, both run on while one goes over into the other for a quarter of a second, and on the way they are bent into
// each other, so that brows, shoulders and hair lie on one another and nothing is seen twice (where each part of the person is in
// every picture was worked out beforehand). It begins as a line begins (the voice comes a moment later) and goes back only after the
// last word.
import * as THREE from "three";
import { EDITION } from "../../edition";
import { useStore } from "../../state/store";
import { heard } from "./cast/voice";
import { fetchFile } from "./line";
import type { Tier } from "./materials";
import { breath, foresee, warm } from "./shaders/warm";
import { FINE_LAYER, LAST } from "./stage";
import type { TalkCam } from "./talkcam";

const KEEP = "real-talkfilm";
/** The switch. (A build made with VITE_TALK=film has them on from the start: the owner's sample pages, which can't be given anything in their address, tools/real/page.config.mjs.) */
export const FILMED: boolean = (() => { if (typeof location === "undefined") return false; const q = new URLSearchParams(location.search).get("talk"), first = import.meta.env.VITE_TALK as string | undefined; try { if (q === "film" || q === "figure") localStorage.setItem(KEEP, q); return (q ?? localStorage.getItem(KEEP) ?? first) === "film"; } catch { return (q ?? first) === "film"; } })();

/** Who has clips. `m`: how much one dot of the clip is (m; without it: as it stands in NAME.json); `cut`: above this height (m) the figure is hidden while the clip is seen, below it the figure stays (without it: where the clip ends); `up`: how much higher the clip's eyes are than the figure's (m); `fade`: over how much of its height the clip's lower end goes over into the figure; `legs`: whose legs are seen below it: how far the figure is turned from the camera (as in the picture the clips began with), how much narrower it stands and how far to the side of the clip's eyes (m). */
interface Way { file: string; m?: number; cut?: number; up?: number; fade?: number; legs?: { turn: number; wide: number; aside: number }; /** what stands farther before their eyes than this (m) covers them: more than a belly and knees reach, where the figure's legs go on below them */ near?: number; /** made to be seen out of the learner's own eyes (talkcam.ts, `face`) */ face?: true; /** the clips show them sitting, their hands in their lap, down to the knees: their own legs are seen where the picture ends */ lap?: true }
const WHO: Record<string, Way> = {
  priya: { file: "itzel", m: 0.000718, cut: 0.93, up: -0.046, face: true },
};
/** Who stands as in their film outside the talk, too, arms hanging: the talk begins, and nothing of them changes. (Everybody else goes on holding their cup, their bag or their papers until then.) */
const SAME = new Set(Object.keys(WHO)); export const stands = (id: string): boolean => FILMED && SAME.has(id);
/** Everybody else whose clips are there: all made in the same way, standing upright, the arms hanging, down to the hips; their own legs go on below. */
for (const id of "aaron aduana ben brooks carter chloe chuck custodio dan denise diaz dot earl emily emma frank gloria grant greg hana harold jake jessie jordan kate kevin lucy maggie marco marco_host marcus maria mark memo mia mrs_lee nina nora okafor olivia patel paul pintora queta renata reyes rita rosa rosario russo sam sophie st_polo surf tienda tina tona tyler vanessa vinnie walter whitaker".split(" ").filter(Boolean)) WHO[id] = { file: id, up: -0.035, legs: { turn: 0, wide: 1, aside: 0 }, face: true };
/** Whoever has no table before them. */
for (const id of ["rosa", "tona"]) WHO[id].lap = true; WHO.maren = { ...WHO.surf }; /* (Maple Harbor has people of its own by the same names, cast/people.ts, `OWN`, with films of their own; and Marcus there is a young man, not Doña Licha) */ if (EDITION.id === "en") { WHO.marcus = { ...WHO.marcus, file: "cashier" }; for (const id of "nina mia ben chloe okafor jessie patel brooks kate emma tyler lucy mrs_lee sophie frank maggie maren".split(" ")) WHO[id] = { ...WHO[id], file: "mh_" + id }; }
/** Whoever is one of the townspeople indoors, too, without a figure of their own (cast/people.ts): their film stands on that one. (Nobody at present: Dot, the last one, has her own.) */
export const PLAIN = new Set<string>([]);
/** How long one clip takes to go over into the other, and the film into the figure (s). */
const OVER = 0.25, IN = 0.3;
/** Nodes across and down in the card the clips are drawn on (talk_clips.py, `ways`). */
const NODES = [19, 33];

type Kind = "hear" | "say";
/** NAME.json (tools/real/talk_clips.py). `hs`, `ss`: how unlike each other every third picture of one clip and every third of the other are. `lids`: how far the eyes are open in every picture (0 to 255). The rest: how the person moves. `grid`: nodes across, nodes down, dots between two; `base`: the movements that say most, each for all nodes (x, y); `hear`, `say`: how much of each there is in every picture, times `much`. */
interface Sheet { w: number; h: number; /** how much one dot is (m), from how large a face is (tools/real/talk_size.py) */ m?: number; fps: number; n: number; step: number; eye: [number, number]; speaks: [number, number]; hs: string; ss: string; lids: Record<Kind, string>; grid: [number, number, number]; much: number[]; base: string; hear: string; say: string }
/** films of whole talks are made with a clock turned by hand (tools/real/talkfilm.mjs): then the clips go by it, too */
const turned = () => import.meta.env.DEV && "STEP" in window;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), smooth = (t: number) => t * t * (3 - 2 * t);

/** One clip in its player. */
class Reel {
  readonly v = document.createElement("video"); readonly tex: THREE.VideoTexture; /** it runs */ on = false; /** where it waits (s; -1: nowhere yet), and whether its picture is there */ at = -1; there = false; private mine = 0; private turn = 0; private drawn = 0;
  constructor(readonly kind: Kind, url: string, private long: number) {
    const v = this.v; v.muted = v.playsInline = true; v.loop = kind === "hear"; v.preload = "auto"; v.disableRemotePlayback = true; v.src = url;
    const t = (this.tex = new THREE.VideoTexture(v)); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; /* (from far off it is five times finer than the screen) */
  }
  /** Which moment one sees (s). */
  get t() { return turned() ? this.mine : this.v.currentTime; }
  /** …and which the picture on the screen belongs to. */
  get seen() { return turned() ? this.drawn : this.v.currentTime; }
  /** Its first picture, so that it can be shown at once later. */
  async wake() { const v = this.v; if (!turned()) { await v.play(); v.pause(); } else if (v.readyState < 2) await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; }); await this.wait(0); }
  /** Goes to a moment and waits there. */
  wait(t: number): Promise<void> { const v = this.v, n = ++this.turn; this.on = this.there = false; this.at = this.mine = t; if (!v.paused) v.pause(); return new Promise((ok) => { const done = () => { v.removeEventListener("seeked", done); if (n === this.turn && !this.there) { this.there = this.tex.needsUpdate = true; this.drawn = t; } ok(); }; v.addEventListener("seeked", done); setTimeout(done, 700); v.currentTime = Math.min(this.long - 0.02, t + 0.5 / 24); }); }
  go() { this.on = true; this.at = -1; if (!turned()) void this.v.play().catch(() => {}); }
  stop() { this.on = false; this.at = -1; this.there = false; if (!this.v.paused) this.v.pause(); }
  /** The hand-turned clock. */
  tick(dt: number) { if (this.on && turned()) { this.mine += dt; if (this.kind === "hear") this.mine %= this.long; else this.mine = Math.min(this.mine, this.long - 0.03); } }
  /** …and the very picture that belongs to it. */
  exact(): Promise<void> { const v = this.v, t = Math.min(this.long - 0.02, (Math.floor(this.mine * 24) + 0.5) / 24); this.drawn = t; if (Math.abs(v.currentTime - t) < 0.004) return Promise.resolve(); return new Promise((ok) => { const done = () => { v.removeEventListener("seeked", done); this.tex.needsUpdate = true; ok(); }; v.addEventListener("seeked", done); setTimeout(done, 1500); v.currentTime = t; }); }
  dispose() { const u = this.v.src; this.turn++; this.stop(); this.tex.dispose(); this.v.removeAttribute("src"); this.v.load(); URL.revokeObjectURL(u); }
}

/** Somebody's clips: which of them one sees, and what comes next. */
class Pair {
  private reels: Reel[]; now: Reel; next: Reel | null = null; /** how far one is over into the other */ m = 0; private look = 0; private dry = 0; private HS: Uint8Array; private SS: Uint8Array; private lid: Record<Kind, Uint8Array>; private M: number; private held = 0; private base: Int8Array; private much: Record<Kind, Int16Array>; private a: Float32Array; private b: Float32Array; /** where they began to speak the last two times */ private used = [-99, -99]; /** (while developing) every change: when, from which moment to which, how unlike they are */ readonly log: string[] = [];
  constructor(private S: Sheet, urls: Record<Kind, string>) { const raw = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); this.HS = raw(S.hs); this.SS = raw(S.ss); this.lid = { hear: raw(S.lids.hear), say: raw(S.lids.say) }; this.M = Math.ceil(S.n / S.step); this.base = new Int8Array(raw(S.base).buffer); this.much = { hear: new Int16Array(raw(S.hear).buffer), say: new Int16Array(raw(S.say).buffer) }; this.a = new Float32Array(S.grid[0] * S.grid[1] * 2); this.b = this.a.slice(); this.reels = (["hear", "say", "say"] as const).map((k) => new Reel(k, urls[k], S.n / S.fps)); this.now = this.reels[0]; }
  async wake() { for (const r of this.reels) await r.wake(); }
  get sheets() { return this.reels.map((r) => r.tex); }
  /** Where the eyes are in the picture both clips begin with, and how large it is (dots). */
  get eye() { return this.S.eye; }
  get size(): [number, number] { return [this.S.w, this.S.h]; }
  /** how much one dot is (m) */ get dot() { return this.S.m ?? 0.00078; }
  /** The talk begins: they listen. */
  begin() { if (this.now.on) return; this.dry = this.look = 0; this.now = this.reels[0]; this.next = null; this.now.go(); }
  end() { for (const r of this.reels) r.stop(); this.next = null; this.now = this.reels[0]; }
  private idx(t: number) { return clamp(Math.floor((t * this.S.fps) / this.S.step), 0, this.M - 1); }
  /** How unlike each other two moments are, over the quarter of a second in which both are seen. */
  private unlike(a: Kind, i: number, b: Kind, j: number) { const M = this.M; let s = 0; for (let k = 0; k < 3; k++) { const x = Math.min(M - 1, i + k), y = Math.min(M - 1, j + k); s += a === "hear" ? this.HS[x * M + y] : b === "hear" ? this.HS[y * M + x] : this.SS[x * M + y]; } return s / 3; }
  /** Eyes that are open in one clip and shut in the other while one goes over into the other, or that blink again right after a blink: 0, nothing of the kind, to 255. */
  private eyes(a: Kind, t: number, b: Kind, u: number) {
    const n = this.S.n - 1, i = Math.round(t * this.S.fps), j = Math.round(u * this.S.fps), A = (k: number) => this.lid[a][clamp(i + k, 0, n)], B = (k: number) => this.lid[b][clamp(j + k, 0, n)]; let s = 0, was = false, soon = false;
    for (let k = 1; k < 7; k++) s = Math.max(s, Math.abs(A(k) - B(k))); for (let k = -9; k < 1; k++) was ||= A(k) < 110; for (let k = 5; k < 15; k++) soon ||= B(k) < 110; return was && soon ? Math.max(s, 200) : s;
  }
  /** Both together: how much one would see of the change (20: hardly anything, 180: one looks twice). */
  private cost(a: Kind, t: number, b: Kind, u: number) { return this.unlike(a, this.idx(t), b, this.idx(u)) + this.eyes(a, t, b, u) * 0.5; }
  /** The moment of the other clip that looks most like this one: one of the best, so that no two lines begin alike. */
  private fit(from: Reel, to: Kind): { t: number; cost: number } {
    const S = this.S, k = S.step / S.fps, t = from.t + 0.04, i = this.idx(t), end = S.speaks[1], a = to === "say" ? this.idx(S.speaks[0] + 0.1) : 0, b = to === "say" ? this.idx(end - 3.6) : this.M - 4, L: [number, number, number][] = []; let best = 1e9;
    for (let j = a; j <= b; j++) { if (from.kind === to && Math.abs(j - i) * k < 1.5) continue; let u = j * k, e = this.eyes(from.kind, t, to, u); for (const d of [-1, 1]) { const v = Math.max(0, j * k + d / S.fps), w = this.eyes(from.kind, t, to, v); if (w < e) { e = w; u = v; } } /* (a blink falls upon a blink only if both come at the same picture) */ const c = this.unlike(from.kind, i, to, j) + e * 0.5 + (to === "say" ? j * k * 1.2 + (this.used.some((u) => Math.abs(u - j) < 7) ? 60 : 0) : 0); /* (rather an early moment: then they can speak on for longer; and not the same one again: both clips begin with one picture, so the beginning fits best every time, and every line would begin with the same blink and the same smile. Up to about 9 (the numbers of `log`) one is bent into the other without anybody seeing it) */ L.push([j, c, u]); best = Math.min(best, c); } const near = L.filter((q) => q[1] <= best + (from.kind === "hear" ? 40 : 7)), q = near[Math.floor(Math.random() * near.length)] ?? [a, best, a * k]; return { t: q[2], cost: q[1] };
  }
  update(dt: number, speaking: boolean, voice: boolean) {
    const S = this.S, end = S.speaks[1]; for (const r of this.reels) r.tick(dt);
    // (a line has begun, but its recording doesn't come: they don't move their lips without a voice)
    this.dry = !speaking || voice ? 0 : this.dry + dt; const says = speaking && this.dry < 0.8;
    if (this.next) { this.m += dt / OVER; if (this.m < 1) return; this.now.stop(); this.now = this.next; this.next = null; this.m = 0; this.look = 0; }
    const now = this.now; if (!now.on) return; const early = now.kind === "say" && says && now.t > end - 1.3 && this.reels.find((r) => r !== now && r.kind === "say" && r.there), over: Kind | null = now.kind === "hear" ? (says ? "say" : null) : !says ? "hear" : now.t > end - OVER - 0.12 || (early && this.cost("say", now.t, "say", early.t) < 110) ? "say" : null; /* (near the end of the clip they close their lips: whoever has more to say goes on from an earlier moment, as soon as the two look alike) */
    const goal: Kind = over ?? (now.kind === "hear" || now.t > end - 1.3 ? "say" : "hear"), other = this.reels.find((r) => r !== now && r.kind === goal)!;
    /* (they blink just as the line ends: a few pictures later their eyes are open again) */ if (over && other.there && now.kind === "say" && this.held < 0.13 && this.eyes("say", now.t, goal, other.t) > 110) { this.held += dt; this.look = Math.min(this.look, 0.04); } else if (over && other.there) { this.held = 0; if (import.meta.env.DEV) this.log.push(`${(((window as unknown as { __now?: () => number }).__now?.() ?? performance.now()) / 1000).toFixed(2)} ${now.kind} ${now.t.toFixed(2)} -> ${goal} ${other.t.toFixed(2)} (${(this.unlike(now.kind, this.idx(now.t), goal, this.idx(other.t)) / 20).toFixed(1)})${this.eyes(now.kind, now.t, goal, other.t) > 110 ? " eyes" : ""}`); if (goal === "say") this.used = [this.used[1], this.idx(other.t)]; this.next = other; this.m = 0; other.go(); return; }
    if (over && other.at < 0) this.look = 0; this.look -= dt; if (this.look <= 0 && (other.at < 0 || other.there)) { this.look = 0.12; const f = this.fit(now, goal); if (other.at < 0 || this.cost(now.kind, now.t + 0.04, goal, other.at) > f.cost + 24) void other.wait(f.t); }
  }
  /** How far each node has gone in the picture one sees of this clip (dots, since the picture both clips begin with). */
  private gone(r: Reel, o: Float32Array) { const S = this.S, K = S.much.length, i = clamp(Math.floor(r.seen * S.fps), 0, S.n - 1) * K, W = this.much[r.kind], n = o.length; o.fill(0); for (let k = 0; k < K; k++) { const c = W[i + k] * S.much[k]; for (let j = 0, b = k * n; j < n; j++) o[j] += c * this.base[b + j]; } return o; }
  /** What the picture needs: both clips, how far one is over into the other, and the card (`g`) with every node on its way from where one clip has it to where the other has it. */
  dress(u: Record<string, THREE.IUniform>, g: THREE.BufferGeometry) {
    const e = this.next ? smooth(clamp(this.m, 0, 1)) : 0; u.tA.value = this.now.tex; u.tB.value = (this.next ?? this.now).tex; u.uMix.value = this.next ? smooth(clamp((this.m - 0.2) / 0.6, 0, 1)) : 0; /* (the bending takes the whole quarter of a second, the colours change in the middle of it: so there is hardly a picture with two mouths) */ if (!this.next && !g.userData.bent) return; g.userData.bent = !!this.next;
    const { w, h, grid: [nx, ny, d] } = this.S, a = this.next ? this.gone(this.now, this.a) : this.a.fill(0), b = this.next ? this.gone(this.next, this.b) : this.b.fill(0), P = g.attributes.position as THREE.BufferAttribute, T = g.attributes.from as THREE.BufferAttribute;
    for (let y = 0, i = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) { const X = x * d, Y = y * d, ax = a[i * 2], ay = a[i * 2 + 1], bx = b[i * 2], by = b[i * 2 + 1]; P.setXY(i, (X + ax + (bx - ax) * e) / w - 0.5, 0.5 - (Y + ay + (by - ay) * e) / h); T.setXYZW(i, (X + ax) / w, (Y + ay) / h, (X + bx) / w, (Y + by) / h); } P.needsUpdate = T.needsUpdate = true;
  }
  exact() { return Promise.all([this.now, ...(this.next ? [this.next] : [])].map((r) => r.exact())); }
  dispose() { for (const r of this.reels) r.dispose(); }
}

/** (while developing) One picture instead of the clips: `window.__still` = the name of a file in real/talk/ (NAME.png: colours above, how solid each dot is below, as in a clip; NAME.still.json: `eye`, `size`, `m`, `up`), "figure" (the figure stays) or "none" (nobody). */
interface Still { eye: [number, number]; size: [number, number]; m: number; up?: number; tex?: THREE.Texture }
const still = () => (import.meta.env.DEV ? (window as unknown as { __still?: string }).__still : undefined);

const VERT = "attribute vec4 from; uniform float uFlip; varying vec2 vU; varying vec4 vT; varying vec3 vW; void main(){ vU = position.xy + .5; vT = from; vec4 w = modelMatrix * vec4(uFlip > .5 ? -position.x : position.x, position.yz, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";
/** Both clips, one going over into the other, and how far the upright plane is in which they stand: a counter or a table hides them as it would hide the figure. */
const LOOK = `uniform sampler2D tA, tB; uniform float uMix, uShow, uFade, uNear, uLow; uniform vec3 uAt, uTo; varying vec2 vU; varying vec4 vT; varying vec3 vW;
  vec4 clip(sampler2D t, vec2 q){ q = clamp(q, vec2(.001), vec2(.999)); vec3 k = texture2D(t, vec2(q.x, 1. - q.y * .6666667), -.6).rgb; float a = texture2D(t, vec2(q.x, (1. - q.y) * .3333333), -.6).g; return vec4(k, clamp((a - .04) / .92, 0., 1.)); }
  vec4 both(){ vec4 a = clip(tA, vT.xy); if (uMix > 0.) { vec4 b = clip(tB, vT.zw); float s = mix(a.a, b.a, uMix); a = vec4(mix(a.rgb * a.a, b.rgb * b.a, uMix) / max(s, 1e-4), s); } a.a *= uShow * smoothstep(uLow, uLow + uFade, vU.y) * smoothstep(0., .02, 1. - vU.y); return a; }
  float upright(){ vec3 w = vW - cameraPosition, f = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); return dot(uAt - cameraPosition, uTo) / dot(w, uTo) * dot(w, f); }`;
/** Computers: onto the page, over the finished picture (stage.ts, LAST). What stands before them covers them, with a smooth edge, and as softly as it is blurred there. */
const PC = `uniform sampler2D uZ, uB; uniform vec4 uQ; uniform vec2 uPage, uJ; ${LOOK}
  float far(vec2 s){ float d = textureLod(uZ, s, 0.).r * 2. - 1.; return 2. * uQ.x * uQ.y / (uQ.y + uQ.x - d * (uQ.y - uQ.x)); }
  void main(){ vec4 c = both(); if (c.a < .004) discard; vec2 s = gl_FragCoord.xy / uPage + uJ, p = 1. / vec2(textureSize(uZ, 0)); float here = upright() - uNear, hid = 0., z = 1e3; for (int i = 0; i < 9; i++) { float r = sqrt((float(i) + .5) / 9.) * 1.1, g = float(i) * 2.39996, q = far(s + vec2(cos(g), sin(g)) * r * p); hid += step(q, here) / 9.; z = min(z, q); }
    if (uQ.w > 0.) { vec2 e = .8 / vec2(textureSize(uB, 0)); float over = (texture2D(uB, s + e).a + texture2D(uB, s - e).a + texture2D(uB, s + vec2(e.x, -e.y)).a + texture2D(uB, s + vec2(-e.x, e.y)).a) * .25, k = clamp((uQ.z - z) / z, 0., 1.); if (z < here && k > .25) { /* (a stalk far out of focus: what is to be seen through it, a table before them or they themselves?) */ float n = 0., t = 0.; for (int i = 0; i < 8; i++) { float g = float(i) * .785398, q = far(s + vec2(cos(g), sin(g)) * vec2(uPage.y / uPage.x, 1.) * .016); if (q > z * 1.3) { n += 1.; t += step(q, here); } } hid = mix(max(hid, over), max(clamp(over / max(k * k, .05), 0., 1.), n > 0. ? t / n : 0.), smoothstep(.25, .5, k)); } else hid = max(z < here ? hid : 0., over); }
    gl_FragColor = vec4(c.rgb + (fract(sin(dot(gl_FragCoord.xy + uJ * 9e3, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .012 /* (the film's grain, as everywhere) */, c.a * (1. - hid)); }`;
/** Phones: in the picture itself, with the depth of the plane they stand in. */
const PHONE = `uniform vec4 uQ; ${LOOK}
  void main(){ vec4 c = both(); if (c.a < .004) discard; float z = upright() - uNear; gl_FragDepth = clamp(((uQ.y + uQ.x) / (uQ.y - uQ.x) - 2. * uQ.x * uQ.y / ((uQ.y - uQ.x) * z)) * .5 + .5, 0., 1.); gl_FragColor = c; }`;

/** The words' dark ground (ui/look.css) begins well above them, and there it lay over the chest of whoever is seen as film out of the learner's own eyes. For them it begins lower and comes faster; behind the words it is as dark as always. */
const GROUND = `@media (min-width: 901px) and (min-height: 521px) { html[data-talkfilm][data-look="film"] .convo:not(:has(.scene-intro), [data-call-opening])::before { height: calc(var(--talk-h) + 26px); background: linear-gradient(rgba(var(--veil), 0), rgba(var(--veil), .2) 10px, rgba(var(--veil), .52) 21px, rgba(var(--veil), .78) 32px, rgba(var(--veil), .89) 44px, rgba(var(--veil), .93)); } }`;
let ground = false; const lower = (on: boolean) => { if (on === ground) return; ground = on; if (on && !document.getElementById("talkfilm-ground")) { const e = document.createElement("style"); e.id = "talkfilm-ground"; e.textContent = GROUND; document.head.append(e); } document.documentElement.toggleAttribute("data-talkfilm", on); };

/** What of a figure can't be cut: it is left out altogether while the film is seen. */
const whole = (m: THREE.Mesh) => /hair|brow|lash|beard|eye|teeth|tongue|glass|under|mug|thing|hat/.test(m.name) || [m.material].flat().some((q) => (q as THREE.ShaderMaterial).isShaderMaterial);
/** What is needed to hide the upper part of a figure: the height it is cut at, and what of it is left out altogether. */
interface Half { plane: THREE.Plane; /** the same for bare skin: where the figure's legs go on below the film, its own hands don't hang beside those of the film */ bare: THREE.Plane; off: THREE.Object3D[]; masks: number[]; own: boolean; arms?: THREE.Object3D[] }
/** Whom one sees as film: their figure, and where its eyes are; how high the lap is of whoever sits (m). */
export interface Filmed { id: string; root: THREE.Object3D; eyes: THREE.Vector3; /** whoever sits: how high their lap is (m) */ lap?: number; /** their forearms: where the film shows hands in a lap (`Way.lap`) these are drawn in */ arms?: THREE.Object3D[] }
export class TalkFilm {
  private pairs = new Map<string, Pair | null>(); private card: THREE.Mesh; private u: Record<string, THREE.IUniform>; private who: string | null = null; private show = 0; private at = new THREE.Vector3(); private since = 0; private hidden = new Map<THREE.Object3D, Half>(); private gone = false; private rolled = false;
  constructor(private r: THREE.WebGLRenderer, private tier: Tier, private base: string) {
    r.localClippingEnabled = true; const pc = tier === "pc"; this.u = { tA: { value: null }, tB: { value: null }, uMix: { value: 0 }, uShow: { value: 0 }, /* (a film is never mirrored: the letters on a badge would be, too, and a braid would hang on the other side than the figure's) */ uFlip: { value: 0 }, uFade: { value: 0.035 }, /* (whoever sits: from here up, above their lap) */ uLow: { value: 0 }, uNear: { value: 0.12 }, uAt: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3(0, 0, 1) }, uQ: { value: new THREE.Vector4() }, ...(pc ? { uZ: { value: null }, uB: { value: null }, uPage: { value: new THREE.Vector2(1, 1) }, uJ: { value: new THREE.Vector2() } } : {}) };
    const m = new THREE.ShaderMaterial({ name: "talk-film", uniforms: this.u, vertexShader: VERT, fragmentShader: pc ? PC : PHONE, transparent: true, depthTest: !pc, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), g = new THREE.PlaneGeometry(1, 1, NODES[0] - 1, NODES[1] - 1); for (const k of ["normal", "uv"]) g.deleteAttribute(k); g.setAttribute("from", new THREE.BufferAttribute(new Float32Array(NODES[0] * NODES[1] * 4), 4)); g.userData.bent = true; this.card = new THREE.Mesh(g, m); this.card.name = "talk-film"; this.card.frustumCulled = false; this.card.matrixAutoUpdate = false; this.card.renderOrder = 50; this.card.visible = false; if (pc) { this.card.layers.set(FINE_LAYER); LAST.add(this.card); }
    if (import.meta.env.DEV) Object.assign(window, { __reel: () => { const p = this.pair; return { who: this.who, show: this.show, at: this.at.toArray(), now: p?.now.kind, t: p?.now.t, m: p?.next ? p.m : 0, log: p?.log }; }, __exact: async () => { const p = this.pair; if (p && this.show > 0) await p.exact(); } });
  }
  private stills = new Map<string, Still | null>();
  /** (while developing) */
  private one(name: string): Still | null {
    if (!this.stills.has(name)) { this.stills.set(name, null); const b = `${this.base}talk/${name}`; void Promise.all([fetch(`${b}.still.json`).then((q) => q.json() as Promise<Still>), new THREE.TextureLoader().loadAsync(`${b}.png`)]).then(([S, t]) => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; this.stills.set(name, { ...S, tex: t }); }).catch((e) => console.warn("talk film", name, e)); }
    return this.stills.get(name) ?? null;
  }
  private get pair() { return this.who ? this.pairs.get(this.who) ?? null : null; }
  /** Has this person clips? */
  has(id: string | null | undefined): id is string { return !!id && id in WHO; }
  /** How far everybody with clips is just now (m), and whether somebody's are on their way. */
  private ways = new Map<string, number>(); private busy = false;
  /** Somebody with clips is near (`root`: their figure in `scene`): the clips come down (once), and what the first picture with them needs is made beside the page. `way`: how far they are (m; 0: one talks with them): only who is near enough to be talked to soon, one after the other, and no more than a few at a time: each is a film of some megabytes. */
  near(id: string, root?: THREE.Object3D, scene?: THREE.Scene, cam?: THREE.Camera, way = 0) {
    if (!this.has(id)) return; const pc = this.tier === "pc"; this.ways.set(id, way); if (way > (pc ? 5 : 3.5)) return; if (root && scene && cam && !this.cutting.has(root)) void this.ahead(root, scene, cam); if (this.pairs.has(id) || (way > 0 && this.busy)) return;
    if (this.pairs.size >= (pc ? 4 : 2)) { /* (whoever is farthest makes room) */ let far = "", d = way > 0 ? way + 0.6 : -1; for (const k of this.pairs.keys()) { const w = k === this.who ? -1 : this.ways.get(k) ?? 99; if (w > d) { d = w; far = k; } } if (!far) return; this.pairs.get(far)?.dispose(); this.pairs.delete(far); }
    this.busy = true; this.pairs.set(id, null); const s = pc ? "" : "-s", b = `${this.base}talk/${WHO[id].file}`;
    void Promise.all([fetchFile(`${b}.json`).then((q) => q.json() as Promise<Sheet>), ...(["hear", "say"] as const).map((k) => fetchFile(`${b}-${k}${s}.mp4`).then(async (q) => { if (!q.ok) throw new Error(`${q.status}`); return new Blob([await q.arrayBuffer()], { type: "video/mp4" }); }))]).then(async ([S, hear, say]) => { const p = new Pair(S as Sheet, { hear: URL.createObjectURL(hear as Blob), say: URL.createObjectURL(say as Blob) }); try { await p.wake(); for (const t of p.sheets) { await breath(); if (this.gone) break; this.r.initTexture(t); } } catch (e) { p.dispose(); throw e; } /* (their first pictures lie on the card already) */ if (this.gone || this.pairs.get(id) !== null) p.dispose(); else this.pairs.set(id, p); }).catch((e) => { console.warn("talk film", id, e); /* (tried again after a while, unless the browser plays no films at all) */ if ((e as Error | undefined)?.name !== "NotAllowedError") setTimeout(() => { if (this.pairs.get(id) === null) this.pairs.delete(id); }, 15000); }).finally(() => { this.busy = false; });
  }
  /** Figures that can be cut off: whether their shaders for it are there. */
  private cutting = new WeakMap<THREE.Object3D, boolean>();
  /** Cut off at a height a figure needs other shaders, some of the largest there are: made in the first picture of a talk they held it up for a second. So they are made beforehand, on twins, and the card's with them (computers: one for the page, one for a picture that goes over into another); until they are there one talks with the figure. */
  private async ahead(root: THREE.Object3D, scene: THREE.Scene, cam: THREE.Camera) {
    this.cutting.set(root, false); const r = this.r, pc = this.tier === "pc", any = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4), alone = this.card as unknown as THREE.Scene; /* (drawn by itself, without the scene's lights) */
    try { if (pc) for (const film of [false, true]) await warm(r, film, this.card, alone, cam, undefined, true); else await warm(r, false, this.card, scene, cam, undefined, true); const free = await foresee(r, pc, [root], scene, cam, (q, o) => { if (!whole(o) && !q.clippingPlanes) q.clippingPlanes = [any]; }); if (!this.gone) this.cuts(root); setTimeout(free, 3000); } catch (e) { console.warn("talk film", e); } this.cutting.set(root, true);
  }
  /** The figure can be cut off at a height from now on. (Whatever can't be cut, single hairs above all, is left out while the film is seen.) */
  private cuts(root: THREE.Object3D) {
    let h = this.hidden.get(root) ?? (root.userData.half as Half | undefined); if (h) { this.hidden.set(root, h); return; } h = root.userData.half = { plane: new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4), bare: new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4), off: [], masks: [], own: root.matrixAutoUpdate }; const O = h;
    root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const L = Array.isArray(m.material) ? m.material : [m.material]; if (whole(m)) { O.off.push(m); O.masks.push(m.layers.mask); } else for (const q of L) if (!q.clippingPlanes) { q.clippingPlanes = [/skin/.test(m.name) ? O.bare : O.plane]; q.needsUpdate = true; } }); this.hidden.set(root, h);
  }
  /** While the film is seen (`W`), only the lower part of the figure is there; and where its legs go on from the film's, they stand as in the picture the clips were made from. */
  private half(g: THREE.Object3D, h: Half, W: Way | null, cam?: THREE.Camera, /** where the clip ends below (height, m) */ end = 0, /** whoever sits: where their lap is (height, m) */ sits?: number) {
    h.plane.normal.set(0, -1, 0); h.bare.normal.set(0, -1, 0); h.arms?.forEach((o) => o.scale.setScalar(W?.lap ? 0.001 : 1));
    h.plane.constant = W ? (W.cut !== undefined ? W.cut + g.position.y : end) : 1e4; /* (bare legs below a skirt stay, bare hands don't) */ h.bare.constant = !W ? 1e4 : W.cut === undefined ? Math.min(end, g.position.y + 0.56) : W.legs ? -1e4 : h.plane.constant; h.off.forEach((o, i) => { o.layers.mask = W ? 0 : h.masks[i]; }); const L = sits !== undefined ? undefined : W?.legs; if (W?.lap && sits !== undefined && cam) { /* (thighs come towards who looks: of the figure one sees what lies below the picture's lower end, seen from here) */ const C = AY.setFromMatrixPosition(cam.matrixWorld), n = h.plane.normal.setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize().cross(AZ.set(this.at.x, end, this.at.z).sub(C)).normalize(); if (n.y > 0) n.negate(); h.plane.constant = -n.dot(C); h.bare.copy(h.plane); } if (!L || !cam) { if (g.matrixAutoUpdate !== h.own) { g.matrixAutoUpdate = h.own; g.updateMatrix(); } return; }
    const x = AX.setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize(), e = AY.setFromMatrixPosition(cam.matrixWorld).sub(this.at); g.matrixAutoUpdate = false; g.matrix.compose((W?.cut === undefined ? MID.copy(g.position) : MID.set(this.at.x, g.position.y, this.at.z)).addScaledVector(x, L.aside), Q.setFromAxisAngle(UP, Math.atan2(e.x, e.z) - L.turn), AZ.set(L.wide, 1, 1));
  }
  /** Where the eyes of whoever one talks with are, for the camera: the figure sways a little, the film has its own small movements and stands still. (`eyes` is changed.) */
  stand(dt: number, id: string | null | undefined, eyes: THREE.Vector3) { if (!this.has(id) || !this.pairs.get(id)) { this.since = 0; return; } this.since += dt; if (this.since <= dt || this.at.distanceTo(eyes) > 0.25) this.at.copy(eyes); else if (this.since < 1.2) this.at.lerp(eyes, 1 - Math.exp(-dt * 5)); eyes.copy(this.at); }
  /** After whoever one talks with has been moved and before the picture is drawn. `who`: null, nobody whom one could see as film. */
  update(dt: number, cam: THREE.PerspectiveCamera, scene: THREE.Object3D, who: Filmed | null, shots: TalkCam) {
    const id = who && this.has(who.id) && this.cutting.get(who.root) !== false ? who.id : null; if (who) this.near(who.id); const c = useStore.getState().conv;
    if (id !== this.who && (id || this.show <= 0)) { this.pair?.end(); this.who = id; this.show = 0; } const p = this.pair, W = this.who ? WHO[this.who] : null; if (!W || !p) { this.card.visible = false; lower(false); return; }
    // (from their own side of the talk one sees the figure's shoulder)
    const on = shots.rolling, seen = !!id && on && shots.kind !== "mine" && shots.kind !== "mineClose", cut = shots.cut || (on && !this.rolled && shots.sits); /* (as long as the learner sits down, seen from the side, the figure is there; then the picture changes) */ this.rolled = on; shots.flat = !!id; shots.face = !!id && !!WHO[id].face; lower(seen && shots.kind === "eyes"); if (id) { p.begin(); p.update(dt, c.active && c.speaking !== null && c.npcId === id, shots.cues.him || heard()); }
    this.show = cut ? +seen : !id ? 0 /* (the talk is over and the figure is whole again: a film that went slowly stood beside it) */ : clamp(this.show + (seen ? dt : -dt) / IN, 0, 1);
    const S1 = still(), P1 = S1 && S1 !== "figure" && S1 !== "none" ? this.one(S1) : null; if (S1 && who) who.root.visible = S1 === "figure" || (!P1 && S1 !== "none");
    const whole = this.show >= 1 && !S1, S = P1?.size ?? p.size, m = P1?.m ?? W.m ?? p.dot, e = P1?.eye ?? p.eye, up = (P1 ?? W).up ?? 0, tall = S[1] * m, foot = this.at.y + up - (S[1] - e[1]) * m, low = who?.lap !== undefined && W.cut === undefined && !W.lap ? Math.max(foot, who.lap) : foot, fade = W.fade ?? 0.035; if (who && id) { this.cuts(who.root); this.hidden.get(who.root)!.arms = who.arms; } for (const [g, h] of this.hidden) this.half(g, h, whole && g === who?.root ? W : null, cam, low + fade * tall * 0.7, who?.lap);
    const o = this.card; o.visible = (this.show > 0 || (!!id && !on)) /* (drawn unseen beforehand: the card needs a few pictures until it has everything) */ && (!S1 || !!P1); if (!o.visible) { if (!id) { p.end(); this.who = null; } return; } if (o.parent !== scene) scene.add(o);
    // the card: as if it had been filmed from here, its eyes where theirs are
    const x = AX.setFromMatrixColumn(cam.matrixWorld, 0), y = AY.setFromMatrixColumn(cam.matrixWorld, 1), z = AZ.setFromMatrixColumn(cam.matrixWorld, 2); MID.copy(this.at).addScaledVector(x, (S[0] / 2 - e[0]) * m).addScaledVector(y, (e[1] - S[1] / 2) * m + up);
    o.matrix.makeBasis(x.clone().multiplyScalar(S[0] * m), y.clone().multiplyScalar(S[1] * m), z).setPosition(MID); o.updateMatrixWorld(true); const u = this.u; u.uShow.value = smooth(this.show); u.uFade.value = fade; u.uLow.value = (low - foot) / tall; u.uNear.value = W.near ?? 0.12; (u.uAt.value as THREE.Vector3).copy(this.at); (u.uTo.value as THREE.Vector3).setFromMatrixPosition(cam.matrixWorld).sub(this.at).setY(0).normalize(); if (this.tier !== "pc") (u.uQ.value as THREE.Vector4).set(cam.near, cam.far, 0, 0); p.dress(u, this.card.geometry); if (P1?.tex) { u.tA.value = u.tB.value = P1.tex; u.uMix.value = 0; }
  }
  /** This figure is gone for good. */
  forget(root: THREE.Object3D) { this.hidden.delete(root); }
  /** The room is left, the talk broken off. */
  leave() { lower(false); this.ways.clear(); this.pair?.end(); this.who = null; this.show = this.since = 0; this.card.visible = false; this.card.removeFromParent(); for (const [g, h] of this.hidden) this.half(g, h, null); this.hidden.clear(); }
  dispose() { this.gone = true; this.leave(); for (const p of this.pairs.values()) p?.dispose(); this.pairs.clear(); LAST.delete(this.card); this.card.geometry.dispose(); (this.card.material as THREE.Material).dispose(); this.r.localClippingEnabled = false; if (one === this) one = null; }
}
const AX = new THREE.Vector3(), AY = new THREE.Vector3(), AZ = new THREE.Vector3(), MID = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(); let one: TalkFilm | null = null;
/** The films of this visit, in the open and in rooms; null while the switch is off. */
export const talkFilm = (r: THREE.WebGLRenderer, tier: Tier): TalkFilm | null => (FILMED ? (one ??= new TalkFilm(r, tier, `${import.meta.env.BASE_URL}real/`)) : null);
