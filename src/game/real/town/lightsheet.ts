// The town's light: for each part of town a picture of how bright every point is, and one half as fine of its colour (tools/real/light.py). WebP keeps colour in squares of sixteen points; in one picture thin things (posts, beams,
// frames) took on the colour of whatever lay beside them on the sheet: white columns were pink here and green there. Here the card puts both together again.
import * as THREE from "three";

const vert = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", frag = `uniform sampler2D uBright, uColour; uniform float uHas; varying vec2 v;
void main(){ float l = texelFetch(uBright, ivec2(gl_FragCoord.xy), 0).g, m = .5 / float(textureSize(uColour, 0).x), x = clamp(v.x * .5, m, .5 - m);
  vec2 q = uHas > .5 ? (vec2(texture2D(uColour, vec2(x, v.y)).g, texture2D(uColour, vec2(x + .5, v.y)).g) - .50196) * .6 : vec2(.10, -.06); float b = l + q.x * l, r = l + q.y * l; gl_FragColor = vec4(r, (l - .299 * r - .114 * b) / .587, b, 1.); }`;
/** `bright`, `colour`: as they came down (they are let go of here). */
export function lightSheet(renderer: THREE.WebGLRenderer, bright: THREE.Texture, colour: THREE.Texture | null): THREE.Texture {
  for (const t of [bright, colour]) if (t) { t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; }
  const { width, height } = bright.image as { width: number; height: number }, rt = new THREE.WebGLRenderTarget(width, height, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 });
  const m = new THREE.ShaderMaterial({ uniforms: { uBright: { value: bright }, uColour: { value: colour ?? bright }, uHas: { value: colour ? 1 : 0 } }, vertexShader: vert, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; m.name = "light-sheet";
  const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(q, new THREE.Camera()); renderer.setRenderTarget(was); q.geometry.dispose(); m.dispose(); bright.dispose(); colour?.dispose(); rt.texture.channel = 1; rt.texture.name = "town-light"; return rt.texture;
}
