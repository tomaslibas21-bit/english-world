// A picture drawn with fewer points is brought to full size, with its edges kept sharp: AMD FidelityFX Super Resolution 1.0, the upscaling part ("EASU"),
// (c) 2021 Advanced Micro Devices, Inc., MIT licence (CREDITS.md), written anew here for WebGL 2 without gathered looks. The picture has to be smoothed and as the page wants it (sRGB).
import * as THREE from "three";

export const wide = () => new THREE.ShaderMaterial({ name: "real-wide", depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, big: { value: new THREE.Vector2(1, 1) } },
  vertexShader: "void main(){ gl_Position = vec4(position.xy, 0., 1.); }",
  fragmentShader: `uniform sampler2D t; uniform vec2 big;
float lit(vec3 c){ return c.r * .5 + c.g + c.b * .5; }
// the way an edge runs, and how clearly: a and e below and above, b and d beside c
void edge(inout vec2 dir, inout float len, float w, float a, float b, float c, float d, float e){
  float dc = d - c, cb = c - b, x = d - b, l = clamp(abs(x) / max(max(abs(dc), abs(cb)), 1e-5), 0., 1.); dir.x += x * w; len += l * l * w;
  float ec = e - c, ca = c - a, y = e - a, m = clamp(abs(y) / max(max(abs(ec), abs(ca)), 1e-5), 0., 1.); dir.y += y * w; len += m * m * w; }
void look(inout vec4 sum, vec2 off, vec2 dir, vec2 len, float lob, float clp, vec3 c){
  vec2 v = vec2(dot(off, dir), dot(off, vec2(-dir.y, dir.x))) * len; float d2 = min(dot(v, v), clp), wb = .4 * d2 - 1., wa = lob * d2 - 1.; wb *= wb; wa *= wa; float w = (1.5625 * wb - .5625) * wa; sum += vec4(c * w, w); }
void main(){
  vec2 small = vec2(textureSize(t, 0)), p = gl_FragCoord.xy * small / big - .5, f0 = floor(p); p -= f0; ivec2 o = ivec2(f0), top = ivec2(small) - 1;
  #define AT(x, y) texelFetch(t, clamp(o + ivec2(x, y), ivec2(0), top), 0).rgb
  vec3 b = AT(0, -1), c = AT(1, -1), e = AT(-1, 0), f = AT(0, 0), g = AT(1, 0), h = AT(2, 0), i = AT(-1, 1), j = AT(0, 1), k = AT(1, 1), l = AT(2, 1), n = AT(0, 2), q = AT(1, 2);
  float B = lit(b), C = lit(c), E = lit(e), F = lit(f), G = lit(g), H = lit(h), I = lit(i), J = lit(j), K = lit(k), L = lit(l), N = lit(n), Q = lit(q);
  vec2 dir = vec2(0.); float len = 0.; edge(dir, len, (1. - p.x) * (1. - p.y), B, E, F, G, J); edge(dir, len, p.x * (1. - p.y), C, F, G, H, K); edge(dir, len, (1. - p.x) * p.y, F, I, J, K, N); edge(dir, len, p.x * p.y, G, J, K, L, Q);
  float r = dot(dir, dir); dir = r < 1. / 32768. ? vec2(1., 0.) : dir * inversesqrt(r); len = len * .5; len *= len;
  float far = dot(dir, dir) / max(abs(dir.x), abs(dir.y)); vec2 way = vec2(1. + (far - 1.) * len, 1. - .5 * len); float lob = .5 - .29 * len, clp = 1. / lob; vec4 s = vec4(0.);
  look(s, vec2(0., -1.) - p, dir, way, lob, clp, b); look(s, vec2(1., -1.) - p, dir, way, lob, clp, c); look(s, vec2(-1., 1.) - p, dir, way, lob, clp, i); look(s, vec2(0., 1.) - p, dir, way, lob, clp, j); look(s, -p, dir, way, lob, clp, f); look(s, vec2(-1., 0.) - p, dir, way, lob, clp, e);
  look(s, vec2(1., 1.) - p, dir, way, lob, clp, k); look(s, vec2(2., 1.) - p, dir, way, lob, clp, l); look(s, vec2(2., 0.) - p, dir, way, lob, clp, h); look(s, vec2(1., 0.) - p, dir, way, lob, clp, g); look(s, vec2(1., 2.) - p, dir, way, lob, clp, q); look(s, vec2(0., 2.) - p, dir, way, lob, clp, n);
  gl_FragColor = vec4(clamp(s.rgb / s.a, min(min(f, g), min(j, k)), max(max(f, g), max(j, k))), 1.); }` });
