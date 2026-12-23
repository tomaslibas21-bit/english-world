// The realistic look's materials: each surface's painted texture (surfaces.ts) lit by the sun with its shadows, by the
// light map (sky and bounce light, worked out beforehand) and, for the shine, by the surroundings caught in one picture.
import * as THREE from "three";
import { steadyShadow } from "./light";
import type { SurfaceTextures } from "./surfaces";

export type Tier = "pc" | "phone";
export interface Look {
  tier: Tier; surfaces: Record<string, SurfaceTextures>; lightMap: THREE.Texture | null; lightScale: number;
  /** road paint, stains and cracks: a picture laid over the ground, and where (x, z, 1 / width, 1 / depth) */
  paint: THREE.Texture; paintAt: THREE.Vector4; time: { value: number };
}
interface Def { surf: string; k?: number; metal?: number; rough?: number; env?: number; bump?: number; special?: "road" | "wall" | "ground" }
const DEFS: Record<string, Def> = {
  asphalt: { surf: "asphalt", special: "road", env: 0.7, bump: 0.9 }, pavers: { surf: "pavers", special: "ground", env: 0.6 }, concrete: { surf: "concrete", special: "ground", env: 0.5 },
  stucco: { surf: "stucco", special: "wall", env: 0.35, bump: 0.8 }, stone: { surf: "stone", special: "wall", env: 0.4 }, wood: { surf: "wood", env: 0.7 }, steel: { surf: "paint", env: 1, rough: 0.9 },
  chrome: { surf: "plain", metal: 1, rough: 0.35, env: 1.1 }, clay: { surf: "clay", env: 0.4 }, thatch: { surf: "thatch", env: 0.15, bump: 1.1 }, grass: { surf: "grass", env: 0.12, bump: 0.8 }, soil: { surf: "soil", env: 0.15 },
  trunk: { surf: "trunk", env: 0.25 }, bark: { surf: "bark", env: 0.25 }, plain: { surf: "plain", env: 0.7 }, gloss: { surf: "plain", rough: 0.3, env: 1 }, rubber: { surf: "plain", rough: 1.45, env: 0.4 },
};
/** The painted surfaces the materials above need. */
export const SURFACES_USED = [...new Set(Object.values(DEFS).map((d) => d.surf))];

/** A walk with the camera behind the learner: what stands between `a` and `b` is left out, `a.w` metres round the line. */
export const SEE = { a: { value: new THREE.Vector4() }, b: { value: new THREE.Vector3(0, 1, 0) } };

/** Whoever walks about throws a shadow of their own (person.ts OwnShadow) on everything that stands still. */
const none = (() => { const t = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; return t; })(), noneIn = new THREE.WebGLRenderTarget(4, 4, { depthTexture: none });
/** (its stand-in while nobody walks has to be a real depth picture too) */
export const readyWalker = (r: THREE.WebGLRenderer) => { const t = r.getRenderTarget(); r.setRenderTarget(noneIn); r.clear(); r.setRenderTarget(t); WALKER.map.value = none; WALKER.on.value = 0; };
export const WALKER: { map: { value: THREE.Texture }; m: { value: THREE.Matrix4 }; on: { value: number } } = { map: { value: none }, m: { value: new THREE.Matrix4() }, on: { value: 0 } };
/** Clouds passing the sun: a slow, soft pattern drawn over the ground, and where it has got to. */
export const CLOUDS = { at: { value: new THREE.Vector2() }, k: { value: 0 } };
export const CLOUD_GLSL = `uniform vec2 uCloudAt; uniform float uCloudK; float ch(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ch(i), ch(i + vec2(1., 0.)), f.x), mix(ch(i + vec2(0., 1.)), ch(i + vec2(1., 1.)), f.x), f.y); }
  float cloudSun(vec2 p){ vec2 q = (p - uCloudAt) / 46.; float n = cn(q) * .62 + cn(q * 2.3 + 4.) * .28 + cn(q * 5.1) * .1; return 1. - uCloudK * smoothstep(.52, .70, n); }`;

export function materials(L: Look): (name: string) => THREE.Material {
  const made = new Map<string, THREE.Material>();
  return (name) => {
    const hit = made.get(name); if (hit) return hit;
    const d = DEFS[name] ?? DEFS.plain, t = L.surfaces[d.surf];
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: d.rough ?? 1, metalness: d.metal ?? 0, envMapIntensity: d.env ?? 0.6, map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(d.bump ?? 1, d.bump ?? 1) });
    t.map.repeat.setScalar(1 / t.s); t.normal.repeat.setScalar(1 / t.s);
    if (L.lightMap) { m.lightMap = L.lightMap; m.lightMapIntensity = Math.PI * L.lightScale; }
    const road = d.special === "road", wall = d.special === "wall", ground = d.special === "ground" || road || name === "grass";
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uWalkMap: WALKER.map, uWalkM: WALKER.m, uWalkOn: WALKER.on, uCloudAt: CLOUDS.at, uCloudK: CLOUDS.k }); sh.uniforms.uSeeA = SEE.a; sh.uniforms.uSeeB = SEE.b; sh.uniforms.uPaint = { value: L.paint }; sh.uniforms.uPaintAt = { value: L.paintAt };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <project_vertex>", "#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;");
      sh.fragmentShader = steadyShadow(sh.fragmentShader, L.tier === "pc" ? 12 : 5)
        .replace("#include <common>", `#include <common>
          varying vec3 vW; ${CLOUD_GLSL} uniform sampler2DShadow uWalkMap; uniform mat4 uWalkM; uniform float uWalkOn; float walkSun(vec3 n){ if (uWalkOn < .5) return 1.; vec3 c = (uWalkM * vec4(vW + n * .012, 1.)).xyz; if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. || c.z > 1.) return 1.; float s = 0.; for (int i = 0; i < ${L.tier === "pc" ? 9 : 4}; i++) { float r = sqrt((float(i) + .5) / ${L.tier === "pc" ? 9 : 4}.), a = float(i) * 2.39996; s += texture(uWalkMap, vec3(c.xy + vec2(cos(a), sin(a)) * r * .0042, c.z - .002)); } return s / ${L.tier === "pc" ? 9 : 4}.; }
          uniform vec4 uSeeA; uniform vec3 uSeeB; uniform sampler2D uPaint; uniform vec4 uPaintAt; vec4 gTx; float gH;
          float mh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          float mn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mh(i), mh(i + vec2(1., 0.)), f.x), mix(mh(i + vec2(0., 1.)), mh(i + vec2(1., 1.)), f.x), f.y); }`)
        .replace("#include <map_fragment>", `${ground ? "" : "if (uSeeA.w > 0.) { vec3 sl = uSeeB - uSeeA.xyz; float st = clamp(dot(vW - uSeeA.xyz, sl) / dot(sl, sl), 0., 1.); if (st < .94 && distance(vW, uSeeA.xyz + sl * st) < uSeeA.w * (.75 + .25 * mh(floor(gl_FragCoord.xy)))) discard; }"}
          gTx = texture2D(map, vMapUv); vec3 alb = gTx.rgb * gTx.rgb; gH = texture2D(normalMap, vNormalMapUv).a;
          ${ground ? "vec2 mq = vW.xz;" : "vec2 mq = vec2(vW.x + vW.z, vW.y);"}
          float mac = mn(mq * .23) * .6 + mn(mq * .9 + 7.) * .4; alb *= .84 + mac * .32;
          ${wall ? `float foot = smoothstep(.95, .0, vW.y) * (.45 + .8 * mn(vec2(vW.x + vW.z, vW.y * .6) * 1.7)); alb = mix(alb, alb * vec3(.66,.6,.52), clamp(foot, 0., 1.) * .6);
            float run = smoothstep(.62, .95, mn(vec2((vW.x + vW.z) * 2.6, vW.y * .16))); alb *= 1. - run * .1;` : ""}
          ${road ? `vec2 pu = (vW.xz - uPaintAt.xy) * uPaintAt.zw; if (pu.x > 0. && pu.x < 1. && pu.y > 0. && pu.y < 1.) { vec4 pt = texture2D(uPaint, vec2(pu.x, 1. - pu.y)); float lum = max(pt.r, max(pt.g, pt.b)); float wear = lum > .3 * max(pt.a, .001) ? smoothstep(.2, .5, gH + mn(vW.xz * 2.3) * .45 - .12) : 1.; vec3 pc = pt.rgb / max(pt.a, .001); alb = mix(alb, pc * pc * (.82 + .3 * gH), pt.a * wear); }` : ""}
          diffuseColor.rgb *= alb;`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = min(1., roughness * gTx.a);")
        .replace("#include <lights_fragment_begin>", "#include <lights_fragment_begin>\nfloat ws = walkSun(inverseTransformDirection(geometryNormal, viewMatrix)) * cloudSun(vW.xz); reflectedLight.directDiffuse *= vColor.a * ws; reflectedLight.directSpecular *= vColor.a * ws;")
        .replace("#include <lights_fragment_maps>", L.lightMap ? `vec4 lt = texture2D(lightMap, vLightMapUv); vec3 li = lt.rgb * lt.rgb * lightMapIntensity * mix(.55, 1.08, smoothstep(.0, .75, gH)); irradiance += li;
          float so = clamp(dot(li, vec3(.33)) * .62, 0., 1.); radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * so;`
          : `iblIrradiance += getIBLIrradiance(geometryNormal); radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness);`);
    };
    m.customProgramCacheKey = () => `real:${d.special ?? ""}:${ground}:${!!L.lightMap}:${L.tier}`;
    m.name = "real-" + name; made.set(name, m);
    return m;
  };
}

/** Window glass: the street mirrored in it, and behind it a dim room worked out from the way you look in. */
export function glassMaterial(L: Look): THREE.Material {
  const m = new THREE.MeshStandardMaterial({ color: "#050708", roughness: 0.05, metalness: 0, envMapIntensity: 1 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vN2;").replace("#include <project_vertex>", "#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz; vN2 = normalize(mat3(modelMatrix) * objectNormal);");
    sh.fragmentShader = steadyShadow(sh.fragmentShader, L.tier === "pc" ? 12 : 5).replace("#include <common>", `#include <common>
      varying vec3 vW; varying vec3 vN2; float gh(float n){ return fract(sin(n * 91.7) * 43758.5453); }
      vec3 room(vec3 w, vec3 n, vec3 d){ vec3 t = normalize(cross(vec3(0., 1., 0.), n)); vec3 p = vec3(dot(w, t), w.y - .15, 0.), v = vec3(dot(d, t), d.y, -dot(d, n)); float up = step(3.95, p.y); p.y -= up * 4.; const vec3 R = vec3(5.6, 3.55, 5.); float id = floor(p.x / R.x) + up * 31.; p.x = mod(p.x, R.x);
        vec3 s = (step(0., v) * R - p) / (v + sign(v) * 1e-4 + 1e-6); s.z = R.z / max(v.z, 1e-3); float q = min(s.x, min(s.y, s.z)); vec3 h = p + v * q; float lit = .35 + .5 * gh(id + 3.); vec3 wall = mix(vec3(.5,.43,.33), vec3(.33,.42,.42), gh(id)); vec3 c;
        if (q == s.y) { if (v.y > 0.) { vec2 g = fract(h.xz / vec2(1.4, 1.65)); float L = step(.3, g.x) * step(g.x, .7) * step(.42, g.y) * step(g.y, .58); c = vec3(.5) * .5 + L * vec3(4.5, 4.1, 3.4); } else c = vec3(.3,.25,.2) * (.7 + .3 * exp(-h.z)); }
        else { c = wall * (.45 + .4 * h.y / R.y); float sh2 = step(.0, sin(h.x * 2.2 + h.z * 2.2 + id)) * step(h.y, 1.0 + gh(id + 9.) * .9); c = mix(c, vec3(.1,.075,.05) + .12 * gh(floor(h.x * 1.3 + h.z * 1.3) + id), sh2 * .8); }
        return c * lit * exp(-h.z * .16); }`)
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += room(vW, normalize(vN2), normalize(vW - cameraPosition)) * .3;")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.specularColor = vec3(.15); material.specularColorBlended = vec3(.15); material.specularF90 = 1.;");
  };
  m.customProgramCacheKey = () => "real:glass" + L.tier; m.name = "real-glass";
  return m;
}

/** Things that move or are drawn many times (leaves, the taxis, people): lit by the surroundings' picture. */
export function looseMaterial(L: Pick<Look, "tier">, p: THREE.MeshPhysicalMaterialParameters & { physical?: boolean }, edit?: (sh: THREE.WebGLProgramParametersWithUniforms) => void, key = "") {
  const { physical, ...q } = p, m = physical ? new THREE.MeshPhysicalMaterial(q) : new THREE.MeshStandardMaterial(q as THREE.MeshStandardMaterialParameters);
  m.onBeforeCompile = (sh) => { sh.fragmentShader = steadyShadow(sh.fragmentShader, L.tier === "pc" ? 12 : 5); edit?.(sh); };
  m.customProgramCacheKey = () => "real-loose:" + key + L.tier + !!physical;
  return m;
}
