// The town's light: for each part of town a picture of how bright every point is, and one half as fine of its colour (tools/real/light.py). WebP keeps colour in squares of sixteen points; in one picture thin things (posts, beams,
// frames) took on the colour of whatever lay beside them on the sheet: white columns were pink here and green there. Here the card puts both together again.
import * as THREE from "three";
import { SHEET } from "./join";

const vert = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", frag = `uniform sampler2D uBright, uColour; uniform float uHas; uniform vec3 uAt; varying vec2 v;
void main(){ float l = texelFetch(uBright, ivec2((gl_FragCoord.xy - uAt.xy) * uAt.z), 0).g, m = .5 / float(textureSize(uColour, 0).x), x = clamp(v.x * .5, m, .5 - m);
  vec2 q = uHas > .5 ? (vec2(texture2D(uColour, vec2(x, v.y)).g, texture2D(uColour, vec2(x + .5, v.y)).g) - .50196) * .6 : vec2(.10, -.06); float b = l + q.x * l, r = l + q.y * l; gl_FragColor = vec4(r, (l - .299 * r - .114 * b) / .587, b, 1.); }`;
const ready = (t: THREE.Texture) => { t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const target = (w: number, h: number) => { const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }); rt.texture.channel = 1; rt.texture.name = "town-light"; return rt; };
/** `bright`, `colour`: as they came down (they are let go of here). `x`, `y`, `side`: where on the target it goes, and how large. */
function put(renderer: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget, bright: THREE.Texture, colour: THREE.Texture | null, x: number, y: number, w: number, h: number) {
  ready(bright); if (colour) ready(colour); const { width } = bright.image as { width: number };
  const m = new THREE.ShaderMaterial({ uniforms: { uBright: { value: bright }, uColour: { value: colour ?? bright }, uHas: { value: colour ? 1 : 0 }, uAt: { value: new THREE.Vector3(x, y, width / w) } }, vertexShader: vert, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; m.name = "light-sheet";
  const was = renderer.getRenderTarget(), clear = renderer.autoClear; rt.viewport.set(x, y, w, h); renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.render(q, new THREE.Camera()); renderer.setRenderTarget(was); renderer.autoClear = clear; q.geometry.dispose(); m.dispose(); bright.dispose(); colour?.dispose();
}
export function lightSheet(renderer: THREE.WebGLRenderer, bright: THREE.Texture, colour: THREE.Texture | null): THREE.Texture {
  const { width, height } = bright.image as { width: number; height: number }, rt = target(width, height); put(renderer, rt, bright, colour, 0, 0, width, height); return rt.texture;
}
/** Computers: the light of all the parts on one large picture (join.ts), in the order of ZONES. A part that hasn't come stays dark there: that means an even shade (materials.ts). */
export function lightWhole(renderer: THREE.WebGLRenderer, bright: (THREE.Texture | null)[], colour: (THREE.Texture | null)[]): THREE.Texture | null {
  const last = bright.reduce((a, t, i) => (t ? i : a), -1); if (last < 0) return null; const S = Math.min(2048, renderer.capabilities.maxTextureSize >> 2), rt = target(S * SHEET.across, S * SHEET.down), was = renderer.getRenderTarget(), c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha();
  renderer.setClearColor(0, 1); renderer.setRenderTarget(rt); renderer.clear(true, false, false); renderer.setRenderTarget(was); renderer.setClearColor(c, a);
  /* (its smaller sizes are made once, with the last part) */ bright.forEach((t, i) => { if (!t) return; rt.texture.generateMipmaps = i === last; const [x, y] = SHEET.at(i); put(renderer, rt, t, colour[i], x * S, y * S, S, S); }); return rt.texture;
}
