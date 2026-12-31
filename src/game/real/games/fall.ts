// The shade two people throw on the floor in a room: their own shadow pictures (person.ts: OwnShadow, drawn anyway for nose and
// chin) looked at from the ground. Sharp where a shoe stands, softer the higher what throws it is, as light from a window does.
import * as THREE from "three";
import type { OwnShadow } from "../person";
import { EMPTY_SHADOW, type Tier } from "../materials";

export interface Fall { mesh: THREE.Mesh; /** how dark it is (0 to 1) */ k: { value: number }; /** whose shade falls now (null: nobody's) */ of(a: OwnShadow | null, b: OwnShadow | null): void; dispose(): void }
/** `at`: middle x, height, middle z; `size`: how far it reaches (m); `wide`: how wide the light is that comes in (0.1: a window some metres off). */
export function fall(tier: Tier, at: [number, number, number], size: [number, number], wide = 0.11): Fall {
  const n = tier === "pc" ? 14 : 7, last = tier === "pc" ? 20 : 9, k = { value: 0.68 }, no = new THREE.Matrix4(), U = { a: { value: EMPTY_SHADOW as THREE.Texture | null }, b: { value: EMPTY_SHADOW as THREE.Texture | null }, ma: { value: new THREE.Matrix4() }, mb: { value: new THREE.Matrix4() }, sa: { value: new THREE.Vector2(1, 1) }, sb: { value: new THREE.Vector2(1, 1) }, k };
  const geo = new THREE.PlaneGeometry(size[0], size[1]).rotateX(-Math.PI / 2), m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
    vertexShader: "varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `precision highp sampler2DShadow; varying vec3 w; uniform sampler2DShadow a, b; uniform mat4 ma, mb; uniform vec2 sa, sb; uniform float k;
      // (the picture is 4.9 m deep: person.ts) p: where, s: size of the picture in metres, g: a turn of one's own for each point
      float shade(sampler2DShadow t, mat4 M, vec2 s, float g){ vec3 p = (M * vec4(w, 1.)).xyz; if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) return 0.; float n0 = 0., n1 = 0., n2 = 0., r2 = 0.;
        for (int i = 0; i < ${n}; i++) { float r = sqrt((float(i) + .5) / ${n}.), q = float(i) * 2.39996 + g; vec2 u = p.xy + vec2(cos(q), sin(q)) * r * ${(1.1 * wide).toFixed(3)} / s; n0 += 1. - texture(t, vec3(u, p.z - .003)); n1 += 1. - texture(t, vec3(u, p.z - .070)); n2 += 1. - texture(t, vec3(u, p.z - .19)); }
        if (n0 < .01) return 0.; float far = ((n0 - n1) * .16 + (n1 - n2) * .62 + n2 * 1.25) / n0, R = max(.012, far * ${wide.toFixed(3)}), o = 0.;
        for (int i = 0; i < ${last}; i++) { float r = sqrt((float(i) + .5) / ${last}.), q = float(i) * 2.39996 + g * 1.7; o += 1. - texture(t, vec3(p.xy + vec2(cos(q), sin(q)) * r * R / s, p.z - .003)); }
        vec2 e = smoothstep(vec2(0.), vec2(.05), p.xy) * smoothstep(vec2(0.), vec2(.05), 1. - p.xy); return o / ${last}. * e.x * e.y * mix(1., .72, clamp(far, 0., 1.)); }
      void main(){ float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832; float q = max(shade(a, ma, sa, g), shade(b, mb, sb, g)); if (q < .004) discard; gl_FragColor = vec4(0., 0., 0., q * k); }` });
  const mesh = new THREE.Mesh(geo, m); mesh.position.set(at[0], at[1], at[2]); mesh.renderOrder = 2; mesh.name = "fall"; mesh.visible = false; const put = (o: OwnShadow | null, x: "a" | "b") => { if (o) { U[x].value = o.uniforms.ownMap.value; U[`m${x}`].value.copy(o.uniforms.ownM.value); U[`s${x}`].value.set(...o.size); } else U[`m${x}`].value.copy(no).multiplyScalar(0).setPosition(-9, -9, 0); };
  return { mesh, k, of(a, b) { const some = a ?? b; mesh.visible = !!some; if (!some) return; put(a, "a"); put(b, "b"); if (!a) U.a.value = U.b.value; if (!b) U.b.value = U.a.value; }, dispose() { geo.dispose(); m.dispose(); } };
}
