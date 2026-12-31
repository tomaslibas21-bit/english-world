// The realistic look's light: a late Caribbean afternoon. One sky for everything (the dome, the reflections and the
// path tracer that made the light map: tools/real/bake.py has the same formula), one sun, one film curve.
import * as THREE from "three";
import { GUST_GLSL } from "./wind";

/** Where the sun is (from the street towards it), and how bright it is; `SKY` below is in the same units. */
export const SUN = new THREE.Vector3(-0.66, 0.56, 0.5).normalize();
export const SUN_COLOR: [number, number, number] = [4.55, 3.95, 3.1];
/** (in a room the sun stands where it does for that house: rooms/room.ts turns `SUN` while one is inside, and back) */
export const TOWN_SUN = SUN.clone();

export const SKY_GLSL = `
vec3 skyBase(vec3 d, vec3 s){ float h = max(d.y, 0.), mu = dot(d, s);
  vec3 z = vec3(.075,.185,.44), m = vec3(.2,.38,.66), o = vec3(.6,.7,.77);
  vec3 c = mix(m, z, smoothstep(.16, .85, h)); c = mix(o, c, 1. - exp(-h * 7.5)); c *= .82 + .3 * mu * mu;
  float g = max(mu, 0.); c += vec3(1.,.8,.56) * (pow(g, 7.) * .3 + pow(g, 60.) * .5) ; return c; }
vec3 skyFull(vec3 d, vec3 s, sampler2D clouds, float drift){
  vec3 c = skyBase(d, s);
  float el = asin(clamp(d.y, .002, .94)) / 1.2217305;
  // (short way round the join)
  vec2 p = vec2((d.xz==vec2(0.)?0.:atan(d.z,d.x)) * .159154943 + drift, .002 + pow(el, .625) * .496);
  vec2 dx = dFdx(p), dy = dFdy(p);
  if (el >= 1. || d.y <= .002) return c;
  dx.x -= round(dx.x); dy.x -= round(dy.x);
  #ifdef CLOUD_CURL
    // (on a big screen, bend cover and light together by a fraction of a point.
    // The turns round the sky are whole numbers and go with the wind.)
    if (el < .46) {
      const mat2 turn = mat2(295., -72., 31., 126.);
      const vec2 pixel = 1. / vec2(8192., 3584.);
      vec2 at = (vec2(16., 1648.) + 128. * fract(turn * p)) * pixel;
      vec2 x = (turn * dx) * 128. * pixel, y = (turn * dy) * 128. * pixel;
      vec2 curl = vec2(textureGrad(clouds, at, x, y).r, textureGrad(clouds, at + vec2(160. * pixel.x, 0.), x, y).r);
      p += (curl - .5) * pixel * 1.35 * (1. - smoothstep(.34, .46, el));
    }
  #endif
  float a = textureGrad(clouds, p + vec2(0., .5), dx, dy).r;
  float l = textureGrad(clouds, p, dx, dy).r; l *= l * 1.7;
  // (leave air at the join of the two pictures, or one row of sky picks up the light below it)
  a *= smoothstep(.002, .022, d.y) * (1. - smoothstep(.93, 1., el));
  // (blue light under the cloud, more air between us and the ones far off)
  float mu = max(dot(d, s), 0.);
  vec3 shade = mix(vec3(.455,.55,.67), vec3(.294,.36,.465), smoothstep(.015,.27,d.y));
  // (sunlight through the thin rim, strongest when we look towards the sun)
  float silver = (1. - a) * (1. - a) * smoothstep(.86, .998, mu);
  vec3 lit = shade + vec3(1.16,1.115,.725) * (l + silver * 2.2) + vec3(.21,.18,.12) * pow(mu, 6.);
  return mix(c, lit, a);
}`;

/** How the film is developed: contrast, colour, tint, light in, light of the print, how far the shade in rooms opens, how much more the sun shines in the open (measured on photographs of the same places, tools/real/briefs/targets; while developing: `?film=1.2,1.38,1.02,1,1.03,1.06,1.2,.024,.2`). */
const F = ((q) => { const v = [1.2, 1.38, 1.02, 1, 1.03, 1.06, 1.2, .009, .2].map((d, i) => q?.[i] || d), n = (x: number) => x.toFixed(4); return { pow: n(v[0]), sat: n(v[1]), tint: v.slice(2, 5).map(n).join(", "), gain: n(v[5]), print: n(v[6]), open: n(v[7]), sun: n(v[8]) }; })(import.meta.env?.DEV && typeof location !== "undefined" ? new URLSearchParams(location.search).get("film")?.split(",").map(Number) : undefined);
/** The film: neutral highlights that roll off softly (AgX), a little more contrast and colour than its flat start. */
export const FILM_GLSL = `
vec3 filmCurve(vec3 c){ float eyeK = floor(toneMappingExposure / 16.); c *= (toneMappingExposure - 16. * eyeK) * vec3(1., 1., 1. + .04 * eyeK) * ${F.gain}; float some = min(1., dot(max(c, 0.), vec3(20.)));
  const mat3 I = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104);
  const mat3 O = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116);
  c = I * c; c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.);
  vec3 x2 = c * c, x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232;
  float l = dot(c, vec3(.2126,.7152,.0722)); c = pow(max(c, 0.), vec3(${F.pow})); l = dot(c, vec3(.2126,.7152,.0722)); c = l + (c - l) * (${F.sat} - .24 * smoothstep(.02, .22, c.g - .86 * c.r) * smoothstep(.03, .28, c.g - c.b)); /* (yellow greens calmer: leaves, lime walls) */ c *= vec3(${F.tint}); c = pow(max(O * c, 0.), vec3(2.2)) * ${F.print} + .005 * some; /* (no black is quite black, but nothing at all stays nothing: phones develop soft and shining things one by one, and a puff of dust would get its square; white paint in the sun is white: up to there evenly, then a soft end) */ c *= 1. + (1. - step(.5, eyeK)) * ${F.sun} * smoothstep(.34, .62, dot(c, vec3(.2126,.7152,.0722))); /* (in the open what lies in the sun is brighter still: white walls, clouds) */ c += step(.5, eyeK) * ${F.open} * some * max(c - .005, 0.) / (c + .001) * exp(-6. * c); /* (indoors what is dark still shows its form: black chairs, corners) */ c *= c; c *= c; c *= c; return pow(c / (1. + c), vec3(.125)); }`;

/** A room's exposure `ev` with how far the eye has got used to the yellow of its light (`k`, 0 to 1): it travels above it in steps of 16, so that every material and the computers' film know it without another number (at least one step: that says "indoors"). */
export const adapted = (ev: number, k: number) => ev + 16 * Math.max(1, Math.round(Math.min(1, k) * 15));

/** How much of the air one sees at `l` metres (GLSL): nothing up to 80 m, 2 % at 120, 10 % at 300, never more than 26 (on photographs of such a day the trees at the end of an avenue are as dark as those beside one, and the woods on the hills stay dark green). */
export const hazeOf = (l: string) => `.26 * (1. - exp(-pow(max(${l}, 0.) * .0025, 2.3)))`;

/** The haze's colour as light. three.js hands `fogColor` over as the screen writes it wherever one draws straight to the screen (phones), so there it went through the screen's way of writing twice, and everything far off stood in white. (An exposure below zero: glance.ts `asLight`, where it is light already.) */
export const HAZE_GLSL = `
#ifdef TONE_MAPPING
	#define HAZE_C ( toneMappingExposure < 0. ? fogColor : sRGBTransferEOTF( vec4( fogColor, 1. ) ).rgb )
#else
	#define HAZE_C fogColor
#endif
`;
let filmOn = false;
/** three.js's own slot for a tone curve (CustomToneMapping) gets the film above; nothing else in the game uses it. */
/** Which of the pictures that make one this is (1 to 16), or 0: each stands for itself. */
export const MANY = { value: new Float32Array(1) };
/** At the end of a program whose `gl_FragColor.a` says how much of the point it covers. */
export const BY_TURNS = "if (uMany[0] > 0.) { if (gl_FragColor.a < fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uMany[0], vec2(.06711056, .00583715))))) discard; gl_FragColor.a = 1.; }";
export function installFilm() {
  if (filmOn) return; filmOn = true;
  // (leaves, hair, frayed cloth: how much of a point they cover is worked out in their programs and left to the card, which looks four times. Where several pictures make one, shaders/steady.ts, it looks once: then a
  // point that is covered by a third is there in every third picture. One number for all of them, handed on by itself: three.js copies every program's own numbers, but not what stands in such a list.)
  for (const k of ["basic", "standard", "physical"] as const) (THREE.ShaderLib[k].uniforms as Record<string, THREE.IUniform>).uMany = MANY;
  THREE.ShaderChunk.common += "\n#ifdef ALPHA_TO_COVERAGE\nuniform float uMany[1];\n#endif\n";
  THREE.ShaderChunk.opaque_fragment += `\n#ifdef ALPHA_TO_COVERAGE\n${BY_TURNS}\n#endif\n`;
  // Some translators (including glslang) already own the name 'average'. Nothing in three's shaders calls this helper.
  THREE.ShaderChunk.common = THREE.ShaderChunk.common.replace(/^float average\(.*$/m, "");
  // (the town's haze, the same in the country beyond it, far/shade.ts: hardly any in one's own street, a sixth or so at the end of an avenue, and it stops growing far off, where it has the colour of the low sky)
  THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace("gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );", `vec3 hazeC = fogColor;
	#ifdef FOG_EXP2
		if ( fogDensity > 0.002 && fogDensity < 0.004 ) { fogFactor = ${hazeOf("vFogDepth")}; hazeC = mix( HAZE_C, vec3( 0.50, 0.60, 0.70 ), smoothstep( 180.0, 520.0, vFogDepth ) ); }
		#ifdef TONE_MAPPING /* (phones: the picture is finished already when the haze is laid over it, so the haze has to be, too; before, far trees stood there without any) */
			if ( fogDensity > 0.002 && fogDensity < 0.004 ) hazeC = linearToOutputTexel( vec4( toneMapping( hazeC ), 1.0 ) ).rgb;
		#endif
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeC, fogFactor );`);
  THREE.ShaderChunk.fog_pars_fragment = HAZE_GLSL + THREE.ShaderChunk.fog_pars_fragment;
  // (an exposure below zero: glance.ts `asLight`, just what the screen's way of writing colours undoes again)
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", FILM_GLSL + "\nvec3 CustomToneMapping( vec3 color ) { if (toneMappingExposure < 0.) { color = max(color, 0.); return mix(pow((color + .055) / 1.055, vec3(2.4000384)), color / 12.92, vec3(lessThanEqual(color, vec3(.04045)))); } return filmCurve(color); }");
}

export function makeSky(clouds: THREE.Texture): THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> {
  if (clouds.format !== THREE.RedFormat) { clouds.format = THREE.RedFormat; clouds.needsUpdate = true; } // (one number a point: a quarter of the memory)
  // (only the large picture carries the two little squares of eddies)
  const m = new THREE.ShaderMaterial({ defines: clouds.width === 8192 && clouds.height === 3584 ? { CLOUD_CURL: 1 } : {}, side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: { clouds: { value: clouds }, s: { value: TOWN_SUN.clone() }, drift: { value: 0 } },
    vertexShader: "varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }",
    fragmentShader: `varying vec3 vD; uniform sampler2D clouds; uniform vec3 s; uniform float drift; ${SKY_GLSL}
      void main(){
        vec3 d = normalize(vD);
        vec3 c = skyFull(d, s, clouds, drift);
        float l = dot(c, vec3(.25, .6, .15)), blue = clamp((c.b - c.r) / (c.b + .001), 0., 1.);
        // (keep the blue deep in clear air and the light warm on the tops)
        c = mix(c, max(vec3(0.), l + (c - l) * 1.6) * vec3(.81, 1.005, 1.15), smoothstep(.12, .85, blue) * blue * smoothstep(.02, .2, d.y));
        c *= 1. + .44 * (1. - smoothstep(.15, .5, blue)) * smoothstep(.60, 1.45, l);
        // (a little sea haze. From a roof we look down to the last water, about a kilometre off.)
        float dip = max(cameraPosition.y - 1.8, 0.) * .001;
        vec3 haze = mix(vec3(.55, .70, .83), vec3(.25, .37, .52), smoothstep(dip, .0035 + 1.28 * dip, -d.y));
        vec3 air = mix(vec3(.60, .725, .83), vec3(.34, .40, .43), smoothstep(.12, .5, -d.y));
        air = mix(haze, air, smoothstep(.018, .075, -d.y - dip));
        c = mix(air, c, smoothstep(0., .045, d.y));
        float q = max(dot(d, s), 0.); c += vec3(9.,7.4,5.) * smoothstep(.99985, .99995, q);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), m);
  sky.frustumCulled = false; sky.renderOrder = 1000; sky.name = "real-sky";
  return sky;
}

/** Where the fine shadows round the learner end and the whole town's picture takes over goes along with them step by step (`x`, `y`: how far they have
 *  walked from the middle of the sun's picture, as shares of it): when the sun's picture is drawn anew, some metres further on, nobody sees it.
 *  Only for the town's sun (its `intensity` says so: `SUN_OWN`); a room's shadows fill its picture to the edge. (Not a vector: three.js would copy it for each material.) */
export const SUN_OFF = { value: { x: 0, y: 0 } }, SUN_OWN = 0.9995;
for (const n of ["standard", "physical", "lambert", "phong"] as const) (THREE.ShaderLib[n].uniforms as Record<string, THREE.IUniform>).uSunOff = SUN_OFF;
/** `sunEdge`: 1 = the fine picture alone, 0 = the town's alone, at a place in the fine picture. */
export const SUN_EDGE = `
#ifndef SUN_EDGE
#define SUN_EDGE
uniform vec2 uSunOff; float sunEdge(vec2 c, float own){ vec2 b = min(c, 1. - c); float e = smoothstep(0., .03, min(b.x, b.y)); if (own < .999 || own > .9999) return e; vec2 q = c - uSunOff; q = (min(q, 1. - q) - vec2(.12, .165)) * vec2(60., 42.); return min(e, smoothstep(0., 5., min(q.x, q.y))); }
#endif
`;

/** three.js's sun shadow with a steady pattern of `taps` samples instead of five that flicker from pixel to pixel.
 *  `soft`: the edge grows with how far away the thing is that throws it (a chair's foot sharp, a roof's edge soft): a look round first at two depths. */
export function steadyShadow(fragmentShader: string, taps: number, soft = false) {
  const C = THREE.ShaderChunk.shadowmap_pars_fragment, a = C.indexOf("float phi = interleavedGradientNoise"), b = C.indexOf("}", C.indexOf(") * 0.2;", a));
  if (a < 0 || b < 0) return fragmentShader;
  const T = Array.from({ length: taps }, (_, i) => `texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( ${i}, ${taps}, phi ) * radius, shadowCoord.z ) )`).join(" + ");
  const look = (z: string) => [0, 1, 2, 3, 4].map((i) => `texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( ${i}, 5, 1.1 ) * radius * 2.0, shadowCoord.z - ${z} ) )`).join(" + "), wide = `radius *= 0.5 + 0.5 * smoothstep( 0.0, 0.5, 1.0 - ( ${look("0.009")} ) * 0.2 ) + 0.8 * smoothstep( 0.0, 0.5, 1.0 - ( ${look("0.045")} ) * 0.2 );`;
  const own = C.slice(0, a) + `float phi = ${taps > 8 ? "0.6" : "0.0"}; ${soft ? wide : ""} shadow = ( ${T} ) * ${(1 / taps).toFixed(6)}; if ( shadowIntensity < 0.9999 && shadowIntensity > 0.999 ) shadow = mix( 1.0, shadow, sunEdge( shadowCoord.xy, shadowIntensity ) );\n` + C.slice(b);
  return fragmentShader.replace("#include <shadowmap_pars_fragment>", SUN_EDGE + own);
}

/** Wind for leaves: sways the vertex by its `aSway` weight, more in gusts. */
export const WIND_GLSL = `${GUST_GLSL} uniform float uTime;
vec3 windAt(vec3 w, float k){ float g = .2 + 1.1 * gustAt(w.xz, uTime); vec3 o = vec3(sin(uTime * 1.3 + w.x * .5 + w.z * .3), .35 * sin(uTime * 1.7 + w.z * .6), cos(uTime * 1.1 + w.z * .45 + w.x * .2)); o += vec3(sin(uTime * 4.3 + w.x * 3. + w.y * 2.), sin(uTime * 5.1 + w.z * 3.3), cos(uTime * 4.7 + w.y * 3.)) * .16; return o * k * g; }`;

/** After a picture drawn straight onto the page (phones): every point of it solid. The page's own canvas can be seen through, and the soft edges of leaves and hair (their cover
 *  is written as how solid they are) would let the white page shine through as light specks. */
export function solidPicture(r: THREE.WebGLRenderer) {
  if (r.getRenderTarget()) return; const g = r.getContext(), c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(); r.state.buffers.color.setClear(0, 0, 0, 1, false); g.colorMask(false, false, false, true); g.clear(g.COLOR_BUFFER_BIT); g.colorMask(true, true, true, true); r.setClearColor(c, a);
}
