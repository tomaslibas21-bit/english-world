// Knitwear, painted once on the graphics card when somebody is made: every stitch is a V of round yarn, cables cross over and under each
// other, and the hollows between them are dark. The sheets hold slope and shade and get smaller copies of themselves (mipmaps), so a knit
// stays a knit near by and turns into calm wool far off instead of flickering.
import * as THREE from "three";

export type Knit = "cable" | "jersey" | "chunkyRib" | "fineRib";
/** what one tile covers (mm), across and up */
export const TILE: Record<Knit, [number, number]> = { cable: [160, 80], jersey: [40, 32], chunkyRib: [16.8, 16], fineRib: [11.2, 9.6] };

const HEIGHT = `
  uniform vec2 uMm; varying vec2 vUv;
  float oval(vec2 p, vec2 r){ p /= r; return sqrt(max(0., 1. - dot(p, p))); }
  // one column of knit stitches: V over V, each leg a slanted oval of yarn (p in stitches)
  float knit(vec2 p){ float x = fract(p.x) - .5, y = fract(p.y), s = x < 0. ? -1. : 1., h = 0.; for (int j = -1; j < 2; j++) { vec2 d = vec2(abs(x) - .245, y - .5 - float(j)); vec2 a = normalize(vec2(.40, 1.)); vec2 q = vec2(dot(d, vec2(a.y, -a.x)), dot(d, a)); h = max(h, oval(q, vec2(.235, .80)) * (1. - .16 * float(j))); } return h; }
  // the wrong side: rows of small arcs that hold each other
  float purl(vec2 p){ float h = 0.; for (int j = 0; j < 2; j++) { vec2 q = p + (j == 0 ? vec2(0.) : vec2(.5, .5)); q = fract(q) - .5; h = max(h, oval(q, vec2(.50, .31))); } return h; }
  float seed(vec2 p){ vec2 i = floor(p), f = fract(p) - .5; float k = mod(i.x + i.y, 2.); return k < .5 ? oval(f, vec2(.56, .46)) : .32 * knit(p); }
  // a strand of a cable: how far from its middle (over its half width), rows, how high it lies, stitches across
  float strand(float d, float y, float z, float n){ return abs(d) < 1. ? z + 2.0 * sqrt(1. - d * d) + .95 * knit(vec2((d * .5 + .5) * n, y)) : -9.; }
  float high(vec2 m){`, KINDS: Record<Knit, string> = {
    // from the middle: a plait of three, a gutter, a rope of two, a gutter, moss stitch; all of it twice, mirrored
    cable: `float x = m.x, a = abs(x), y = m.y; float h = 1.0 * purl(vec2(x / 4.7059, y / 4.)); h = mix(h, .5 + 1.25 * seed(vec2(x / 5. + .5, y / 4.)), smoothstep(64.6, 66.4, a));
      for (int k = 0; k < 2; k++) { float t = 6.2831853 * (y / 40. + float(k) * .5), c = 5.4 * cos(t); h = max(h, strand((a - 46. - c) / 6.6, y / 4. + .35 * c / 4., 1.7 + 1.5 * sin(t), 3.)); }
      for (int k = 0; k < 3; k++) { float t = 6.2831853 * (y / 80. + float(k) / 3.), c = 14.2 * sin(t); h = max(h, strand((x - c) / 7.8, y / 4., 1.9 + 1.5 * sin(2. * t), 4.)); } return h;`,
    jersey: "return .52 * knit(vec2(m.x / 2.5, m.y / 2.)) + .05 * sin(m.x * .62832);",
    chunkyRib: `float x = m.x / 4.2, u = abs(fract(x / 4.) - .5) * 4.; /* (0 in the middle of the two knit columns, 2 between them) */ float up = 1. - smoothstep(.62, 1.30, u); return 2.5 * up * (1. - .18 * u) + mix(.55 * purl(vec2(x, m.y / 4.)), .95 * knit(vec2(x, m.y / 4.)), up);`,
    fineRib: `float x = m.x / 1.4, u = abs(fract(x / 4.) - .5) * 4.; float up = 1. - smoothstep(.60, 1.32, u); return .95 * up * (1. - .18 * u) + mix(.20 * purl(vec2(x, m.y / 1.2)), .36 * knit(vec2(x, m.y / 1.2)), up);`,
  };
const DEEP: Record<Knit, [number, number]> = { cable: [1.5, 4.2], jersey: [0.5, 1.2], chunkyRib: [1.2, 3.0], fineRib: [0.5, 1.1] };

/** red and green: how steeply it rises across and up (±2), blue: how much light reaches it, alpha: how high it lies (0 to 1) */
export function knitSheet(r: THREE.WebGLRenderer, kind: Knit, w: number, h: number): THREE.WebGLRenderTarget {
  const mm = TILE[kind], [near, far] = DEEP[kind], opt = { depthBuffer: false, generateMipmaps: false, type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const, rough = new THREE.WebGLRenderTarget(w, h, opt), done = new THREE.WebGLRenderTarget(w, h, { ...opt, type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
  const vertexShader = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }", plain = { depthTest: false, depthWrite: false, vertexShader }, tall = new THREE.ShaderMaterial({ ...plain, uniforms: { uMm: { value: new THREE.Vector2(...mm) } }, fragmentShader: `${HEIGHT} ${KINDS[kind]} } void main(){ vec2 m = (vUv - vec2(.5, 0.)) * uMm; gl_FragColor = vec4(high(m), 0., 0., 1.); }` });
  const light = new THREE.ShaderMaterial({ ...plain, uniforms: { uH: { value: rough.texture }, uMm: { value: new THREE.Vector2(...mm) }, uDot: { value: new THREE.Vector2(1 / w, 1 / h) } }, fragmentShader: `uniform sampler2D uH; uniform vec2 uMm, uDot; varying vec2 vUv; float H(vec2 u){ return texture2D(uH, u).r; }
    void main(){ float h = H(vUv); vec2 g = vec2(H(vUv + vec2(uDot.x, 0.)) - H(vUv - vec2(uDot.x, 0.)), H(vUv + vec2(0., uDot.y)) - H(vUv - vec2(0., uDot.y))) / (2. * uDot * uMm); float s = 0.; for (int i = 0; i < 20; i++) { float a = float(i) * 2.39996, r = mix(${near.toFixed(2)}, ${far.toFixed(2)}, float(i) / 19.); s += clamp((H(vUv + vec2(cos(a), sin(a)) * r / uMm) - h) / r, 0., 1.4); } gl_FragColor = vec4(clamp(g * .25 + .5, 0., 1.), 1. - clamp(s / 20. * 1.35, 0., .85), clamp(h / 7., 0., 1.)); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), tall), cam = new THREE.OrthographicCamera(), was = r.getRenderTarget(); o.frustumCulled = false; r.setRenderTarget(rough); r.render(o, cam); o.material = light; r.setRenderTarget(done); r.render(o, cam); r.setRenderTarget(was); o.geometry.dispose(); tall.dispose(); light.dispose(); rough.dispose(); return done;
}
