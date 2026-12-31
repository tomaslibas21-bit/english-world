// The street's windows show the rooms that are really behind them: each finished room's picture (rooms/peeks.json, tools/real/peek.mjs) lies behind
// the glass (glass.ts). Only the nearest houses' pictures are kept; one comes up softly when one gets near. Farther off, in the upper
// floors and in houses without a room, the glass shows a dim room of its own.
import * as THREE from "three";
import type { Tier } from "../materials";
import { fetchFile } from "../line";
import { bitmapOf } from "../thrift";
import { usable, warm } from "../shaders/warm";
import { PEEKS } from "../rooms";
import plans from "../rooms/plans.json";
import { HOUSES, PEEK } from "./glass";

const P = plans as unknown as Record<string, { w: number; d: number }>;
/** A picture's file: the colours, 8 wide to 3 high; for computers two more right behind them (tools/real/peek_pack.py): how far away things are, and the bare walls. (Each says at its head how long it is.) */
async function pictures(url: string, n: number): Promise<THREE.Texture[]> {
  const file = await fetchFile(url); if (!file.ok) throw new Error(url);
  const b = await file.arrayBuffer(), v = new DataView(b), parts: ArrayBuffer[] = []; for (let i = 0; i + 12 < b.byteLength && parts.length < n; ) { const l = v.getUint32(i + 4, true) + 8; parts.push(b.slice(i, i + l)); i += l + (l % 2); } if (parts.length < n) throw new Error("an old picture");
  return Promise.all(parts.map(async (p, i) => { const file = new Blob([p], { type: "image/webp" }), b = await bitmapOf(file); /* (unpacked beside the page: out of an <img> the page unpacks it when the card wants it, a tenth of a second for each house one passed) */ if (b) { const im = b.image as { width: number; height: number }; if (Math.abs(im.width / im.height - (i === 1 ? 16 : 8) / 3) > 0.02) { b.dispose(); throw new Error("an old picture"); } b.generateMipmaps = false; b.minFilter = b.magFilter = THREE.LinearFilter; return b; } const u = URL.createObjectURL(file); try { const im = await new THREE.ImageLoader().loadAsync(u); await im.decode?.().catch(() => 0); if (Math.abs(im.naturalWidth / im.naturalHeight - (i === 1 ? 16 : 8) / 3) > 0.02) throw new Error("an old picture"); const t = new THREE.Texture(im); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; } finally { URL.revokeObjectURL(u); } }));
}
/** Rooms that are dim by day, and the open market hall: how much lighter they are seen from the street (of the root; the eye is used to them). */
const LIT: Record<string, number> = { museum: 1.9, market: 1.5 };
/** Keeps the pictures of the houses near by behind their windows. */
export class Peeks {
  private size: [number, number, number]; private rt: THREE.WebGLArrayRenderTarget | null = null; private held: number[] = []; private busy = false; /** the house whose picture goes out softly to make room */ private leaves = -1; private bad = new Set<number>(); private wait = 0; private m: THREE.ShaderMaterial; private sc = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private street: THREE.Texture | null; private plane = new THREE.PlaneGeometry(2, 2);
  constructor(private r: THREE.WebGLRenderer, private base: string, private tier: Tier) {
    this.size = tier === "pc" ? [2048, 768, 7] : [768, 288, 6]; // Even far away, map the window to the right part of its own room.
    HOUSES.forEach(({ b, room }, i) => {
      const f = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[b.face], along = Math.abs(f[0]) > 0.5, W = along ? b.d : b.w, D = along ? b.w : b.d, R = P[room]; PEEK.a.value[i].set(b.x, b.z, f[1], -f[0]); PEEK.b.value[i].set(R.w / W, R.d / D, b.door - W / 2, 0); PEEK.c.value[i].set(R.w / 2, PEEKS[room], R.d / 2, 0);
    });
    this.street = new THREE.TextureLoader().load(base + "rooms/street.webp", t => {
      if (this.street === t) PEEK.street.value = t;
    });
    this.m = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, z: { value: null }, two: { value: 0 }, lit: { value: 1 } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "varying vec2 v; uniform sampler2D t, z; uniform float two, lit; void main(){ gl_FragColor = vec4(texture2D(t, v).rgb * lit, two > .5 ? texture2D(z, v).g : 1.); }", depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    const q = new THREE.Mesh(this.plane, this.m); q.frustumCulled = false; this.sc.add(q); void warm(r, true, this.sc, this.sc, this.cam).catch(() => 0); /* (its brush, or the first house would hold up the picture for it) */
  }
  get loading() { return this.busy; }
  /** They come past by car or at a run: no new house then, nobody looks through its windows. */ quick = false;
  /** `dt` in seconds */
  update(dt: number, eye: THREE.Vector3) {
    for (const i of this.held) if (i >= 0) { const c = PEEK.c.value[i]; if (i === this.leaves) c.w = Math.max(0, c.w - dt * 2.5); else if (c.w < 1) c.w = Math.min(1, c.w + dt * 1.4); }
    if (this.busy || this.quick || (this.wait -= dt) > 0) return; this.wait = 0.5; const far = (i: number) => { const b = HOUSES[i].b; return Math.hypot(Math.max(0, Math.abs(eye.x - b.x) - b.w / 2), Math.max(0, Math.abs(eye.z - b.z) - b.d / 2)); };
    let best = -1, near = 62; HOUSES.forEach((_, i) => { if (this.held.includes(i) || this.bad.has(i)) return; const f = far(i); if (f < near) { near = f; best = i; } }); if (best < 0) { this.leaves = -1; return; }
    const n = this.size[2]; let k = this.held.length; if (k >= n) { let most = near + 8; k = -1; this.held.forEach((i, j) => { const f = far(i); if (f > most) { most = f; k = j; } }); if (k < 0) { this.leaves = -1; return; } if (PEEK.c.value[this.held[k]].w > 0) { this.leaves = this.held[k]; this.wait = 0.1; return; } }
    // Keep the old layer dim until the copy finishes, even on a slow line.
    this.leaves = this.held[k] ?? -1; void this.fetch(best, k);
  }
  private async fetch(i: number, k: number) {
    this.busy = true; const { room } = HOUSES[i], [w, h, n] = this.size, pc = this.tier === "pc", r = this.r; try {
      const [t, z] = await pictures(`${this.base}rooms/${room}-in${pc ? "" : "-s"}.webp`, pc ? 2 : 1);
      await usable(r, [this.m]);
      // A picture can finish decoding after the town has closed. The next town
      // already uses the same window uniforms.
      if (!this.street) { t.dispose(); z?.dispose(); return; }
      if (!this.rt) { this.rt = new THREE.WebGLArrayRenderTarget(w, h, n, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); PEEK.map.value = this.rt.texture; }
      const old = this.held[k]; if (old !== undefined) { PEEK.b.value[old].w = 0; PEEK.c.value[old].w = 0; }
      const to = r.getRenderTarget(), tone = r.toneMapping, auto = r.autoClear, en = r.shadowMap.enabled; r.toneMapping = THREE.NoToneMapping; r.autoClear = false; r.shadowMap.enabled = false; const U = this.m.uniforms; U.lit.value = LIT[room] ?? 1; U.t.value = t; U.z.value = z ?? null; U.two.value = z ? 1 : 0; r.setRenderTarget(this.rt, k); r.render(this.sc, this.cam); r.setRenderTarget(to); r.toneMapping = tone; r.autoClear = auto; r.shadowMap.enabled = en; t.dispose(); z?.dispose(); U.t.value = U.z.value = null;
      PEEK.b.value[i].w = k + 1; PEEK.c.value[i].w = 0; this.held[k] = i;
    } catch { this.bad.add(i); } finally { this.leaves = -1; this.busy = false; }
  }
  dispose() { this.street?.dispose(); this.street = null; PEEK.street.value = null; this.rt?.dispose(); (this.sc.children[0] as THREE.Mesh).geometry.dispose(); this.plane.dispose(); this.m.dispose(); PEEK.map.value = null; }
}
