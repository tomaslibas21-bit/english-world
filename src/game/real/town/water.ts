// The Atlantic along the town's beach, green in the shallows and dark offshore; small waves that run up the
// shore and leave foam; the still water of the pond, and the hotel's pool (basin.ts).
import { ATLANTIC as A } from "../maple/s2-atlantic";
import * as THREE from "three";
import type { V3 } from "@/game/real/kit";
import { looseMaterial, type Tier } from "@/game/real/materials";
import { GUST_GLSL } from "@/game/real/wind";
import { makeBasin } from "@/game/real/town/basin";
import { POND, RIPPLES } from "@/game/real/town/lists";
import { POINTS, ripples } from "@/game/real/town/ripples";
import { SHORE_AT } from "@/game/real/town/rocks";
import { FLOATS } from "@/game/real/town/buoy";
import { WASH } from "@/game/real/town/shore";
import { bend, LEVEL, PHASE, SAND, SWELL, WAKE } from "@/game/real/town/swell";
import { makeWet, STANDING, townBoats } from "./standing";

/** A wave's far side never mirrors what lies under the horizon: that light has hit the next wave and come from the sky after all. */
const UPWARD = THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/reflectVec = (\w+)\( reflectVec, viewMatrix \);/, "reflectVec = $1( reflectVec, viewMatrix ); reflectVec.y = abs(reflectVec.y) * .80 + .20; reflectVec = normalize(reflectVec);");

/** Clear water in a shade stays bright: the light comes in from beside and from the sand below. */
/** Shade on water lies on the waves and on the sand below: its edge is broken up and swims, a house's straight edge as well. */
const SHADE = THREE.ShaderChunk.lights_fragment_begin.replace(/(directionalLightShadow[\s\S]*?receiveShadow \) \? )(getShadow\([\s\S]*?)(vDirectionalShadowCoord\[ i \])/, "$1.66 + .34 * $2($3 + vec4(((texture2D(uRip, vW.xz * .13 + vec2(.017, -.012) * uTime).rg - .5) * .9 + (texture2D(uRip, vW.zx * .41 - vec2(.03, .02) * uTime).rg - .5) * .5) * .05, 0., 0.))");

/** The picture of its small waves (ripples.ts), as a rule made beforehand. */
function rippled(d: Uint8Array, N: number): THREE.DataTexture {
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const WATER_VERTEX = `
  #include <common>
  #include <shadowmap_pars_vertex>
  #include <fog_pars_vertex>
  varying vec3 vW;
  varying float vLvl;
  uniform float uTime;
  uniform vec4 uBody, uEdge[3]; uniform vec2 uWin;
  ${SAND} ${SWELL} ${WAKE}
  void main(){
    vec4 worldPosition = modelMatrix * vec4(position, 1.);
    // As the swimmer goes farther out, keep the same fine rows under the swimmer and the camera.
    worldPosition.z -= max(0., -89. - uWin.y) * smoothstep(80., 86., -worldPosition.z);
    // The sheet lies on the sand even where the water has run back. Keep the true level for its edge.
    vec2 p = worldPosition.xz;
    float lift = 0.;
    if (uBody.w > 0. && dot(p - uBody.xy, p - uBody.xy) < 2.25) {
      for (int i = 0; i < 3; i++) {
        vec4 q = uEdge[i]; float rim = (length(p - q.xy) - q.z) * 14.;
        lift = max(lift, q.w * .021 * exp(-rim * rim));
      }
    }
    vLvl = worldPosition.y + swell(p, uTime) + hullAt(p) + lift;
    worldPosition.y = max(vLvl, sandAt(worldPosition.z) + .006);
    vW = worldPosition.xyz;
    vec3 transformedNormal = normalMatrix * vec3(0., 1., 0.);
    vec4 mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;
    #include <shadowmap_vertex>
    #include <fog_vertex>
  }`;

/** The sea's small waves. Each picture of them runs with its own waves, so nothing slides along as a whole: `along` turns the picture's own main direction to where these waves go. What gets too fine
 *  for the points of the picture isn't drawn any more but makes the water duller by as much (`lost`), so the distance is calm instead of full of white specks. */
export const WAVES = (pc: boolean) => `vec2 along(vec2 p, vec2 cs){ return vec2(cs.x * p.x - cs.y * p.y, cs.y * p.x + cs.x * p.y); } vec2 back(vec2 s, vec2 cs){ return vec2(cs.x * s.x + cs.y * s.y, cs.x * s.y - cs.y * s.x); }
  const vec2 E1 = vec2(0., 1.);
  float lost, rims; vec2 dX, dY; float thin(vec2 k){ float w = abs(dot(dX, k)) + abs(dot(dY, k)); return exp(-w * w * .16); }
  vec2 one(vec2 p, vec2 k, float w, float a, float t, float q){ float f = thin(k); lost += a * a * .5 * (1. - f * f); return normalize(k) * a * cos(dot(p, k) - w * t + q) * f; }
  // Red and green give the slope. Blue gives the height, for light through the crests.
  vec2 small(vec2 p, vec2 cs, float n, float v, float m, float t){
    // The short waves turn with the groups of long ones, and drift past
    // each other. Two patches of the same size never meet edge to edge.
    vec2 run = p - cs * t * v;
    vec2 push = sin(mat2(.367,-.121,.158,.285) * run + n*12.);
    vec2 crossSea = sin(mat2(.138,.164,-.129,.097) * p - vec2(.09,.17)*t);
    vec2 q = along(p + (.43*push + .71*crossSea)/(1.+n), cs) * n - E1 * v * n * t;
    vec3 wave = texture2D(uRip, q).rgb;
    float w = max(length(dX), length(dY)) * n;
    float f = 1. - smoothstep(.012, .064, w);
    lost += m * m * .035 * (1. - f * f);
    rims += m * f * f * smoothstep(.735, .91, wave.b) * (1. - smoothstep(.06, .34, abs(wave.g - .5)));
    return back(wave.rg - .5, cs) * (m * f);
  }
  // two seas that cross: the swell comes in from outside, 14 and 8 m long; the wind's own waves, 6 to 2.4 m, run with the wind. They come in groups.
  vec2 waves(vec2 p, float t, float g, float off){ vec2 s = vec2(0.); float q = sin(p.x * .06 + p.y * .04) * 1.7 + sin(p.y * .09 - p.x * .03) * 1.3, far = smoothstep(1., 16., off); vec2 D = vec2(.8336, .5524);
    float e1 = .55 + .9 * texture2D(uRock, p * .0047 + vec2(-.0006, -.0052) * t).b, e2 = .25 + 1.5 * texture2D(uRock, p * .0083 - D * .0105 * t + .4).b * (.35 + 1.1 * g);
    s += one(p, vec2(.05, .447), 1.75, .058 * e1, t, q); s += one(p, vec2(-.21, .74), 2.35, .050 * e1, t, -q * .8 + 2.);
    vec2 drift = p + .29*sin(mat2(.217,.158,-.19,.33)*p + vec2(.31,-.27)*t);
    s += one(drift, vec2(.93, .47), 2.75, .062 * e2, t, q * 1.2 + 1.); s += one(drift, vec2(1.17, 1.13), 3.45, .052 * e2, t, -q * 1.6 + 4.); s += one(drift, vec2(2.32, 1.18), 4.4, .050 * e2, t, q * 2.1); s *= far; lost *= far * far;
    float k = (.74 + .26 * smoothstep(0., 26., off)) * (.76 + .25*e1 + .21*sin(q*2.35));
    s += small(p, vec2(.93, .368), .103, 1.03, .53 * k, t);
    s += small(p, vec2(.52, .854), .298, .63, .42 * k * (.78 + .45 * g), t);
    s += small(p, vec2(.965, -.262), .764, .38, .32 * k * (.6 + .8 * g), t);
    ${pc ? "s += small(p, vec2(.68, .733), 1.81, .26, .24 * k * (.55 + .9 * g), t); s += small(p, vec2(-.76, .65), 1.14, .3, .25 * k * (.61 + .75 * g), t);" : ""}
    return s; }`;

// The same little points of sunlight on the surf, and the same net on the sand.
export const LIGHT = `
  float sunlight(vec2 lit, float t){
    vec4 a = texture2D(uRip, lit * .38 - vec2(.015, .048) * t);
    vec4 b = texture2D(uRip, lit.yx * .66 + a.rg * .023 + vec2(.046, -.018) * t);
    return (.39 * smoothstep(.69, .98, a.a) + .211 * smoothstep(.72, .98, b.a)) * (.44 + .90 * b.b);
  }
  float flash(vec3 V, vec3 N, vec3 sun){
    vec3 H = normalize(V + sun), e = N - H;
    float width = .00028 + .36 * lost + min(.006, .07 * (dot(dFdx(N), dFdx(N)) + dot(dFdy(N), dFdy(N))));
    return exp(-.5 * dot(e, e) / width) * min(12., .0041 / width);
  }`;

/** One ray to the sand, one to the sky that already lights the town. */
function seaLight(tier: Tier) {
  const pc = tier === "pc";
  return `
  #include <common>
  #include <packing>
  #include <cube_uv_reflection_fragment>
  #include <envmap_common_pars_fragment>
  #include <shadowmap_pars_fragment>
  #include <fog_pars_fragment>
  varying vec3 vW; varying float vLvl;
  uniform sampler2D uRip, uRock, tLeft;
  uniform vec4 uBody, uEdge[3], uHit[4], uHull, uHullB;
  uniform vec2 uWin; uniform float uBelow;
  uniform float uTime;
  ${pc ? `uniform vec4 uBuoy[3], uBuoyC[3];
  // How near the ray from \`a\` along \`d\` comes to a float's body (0: through its middle, 1: along its edge; 9: it lies behind), and where it meets it, seen from its middle.
  float floatAt(vec3 a, vec3 d, vec4 f, out vec3 m){
    vec3 e = vec3(1., 1.6, 1.) * f.w, o = (a - f.xyz - vec3(0., .2 * f.w, 0.)) / e, r = d / e;
    float A = dot(r, r), B = dot(o, r), q = dot(o, o) - B * B / A;
    m = o - r * (B + sqrt(max(0., A * (1. - q)))) / A;
    return B < 0. ? q : 9.;
  }` : ""}
  ${GUST_GLSL} ${SAND} ${PHASE} ${STANDING(tier)} ${WAVES(pc)} ${LIGHT} ${WASH}

  void main(){
    vec2 p = vW.xz;
    float t = uTime, dist = length(cameraPosition - vW), off = -72. - p.y;
    vec3 V = (cameraPosition - vW) / max(.001, dist);
    dX = dFdx(p); dY = dFdy(p); lost = 0.; rims = 0.;
    float span = max(length(dX), length(dY));
    vec4 stand = standing(p, t);
    float gust = gustAt(p, t);
    vec2 sl = waves(p, t, gust, off);
    // At arm's length even a phone can see the fine cross chop.
    ${pc ? "" : `if (span < .031) sl += small(p, vec2(.68, .733), 1.72, .26, .29 * (.67 + .68 * gust), t);`}
    float ph = phase(p, t), lap = (.016 * sin(p.x * .61 + sin(p.x * .23) * 1.9 + t * .06) + .008 * sin(p.x * 1.83 + sin(p.x * .7) * 1.2 - t * .11)) * (1. - smoothstep(.1, 3., off));
    float slope = sandAt(p.y);
    float level = vLvl - slope + lap, deep = max(0., level);
    sl *= .045 + .955 * smoothstep(.0, .25, deep);
    // The lip and its slope both follow the moving crest. A trough is half a wavelength away.
    float w = sin(ph), c = cos(ph), rise = high(p, t), tip = exp((w - 1.) * (17. - 11. * c));
    float lean = rise * tip * (c * (17. - 11. * c) + 11. * w * (w - 1.)) + .07 * c * smoothstep(70.5, 76., -p.y);
    float ax = .136 * cos(p.x * .17 + p.y * .11), az = .35 * cos(p.x * .41 - p.y * .19 + 1.);
    vec2 face = vec2(.072 * cos(p.x * .045) + .026 * cos(p.x * .013 + 2.) + ax + .41 * az, .62 + .647 * ax - .19 * az);
    float visible = thin(face);
    lost += .001 * (1. - visible * visible);
    sl += face * lean * visible * smoothstep(.0, .08, deep) + stand.zw;
    // A very small lift where the water touches skin. Waves spread from each stroke.
    vec2 arm = p - uBody.xy;
    float nearBody = uBody.w * (1. - smoothstep(.34, 1.65, length(arm)));
    float glint = 0., leg = 0.;
    if (nearBody > 0.) {
      for (int i = 0; i < 3; i++) {
        vec4 edge = uEdge[i]; vec2 v = p - edge.xy;
        float r = length(v), e = (r - edge.z) * 28.;
        float rim = edge.w * exp(-e * e);
        sl -= .94 * rim * e * v / max(r, .01);
        glint += rim * rim * (.5 + .5 * sin(r * 146. + t * 1.7));
        if (uBelow > .5) {
          float h = max(0., dot(v, V.xz));
          float d = length(v - (V.xz + sl * .74) * h);
          leg = max(leg, edge.w * (1. - smoothstep(.5, 1.35, d / max(.05, edge.z))) * (1. - smoothstep(.03, .52, h)));
        }
      }
      stand.y += nearBody * .19 * (1. - smoothstep(.1, .53, length(arm)));
    }
    vec2 local = abs(p - uWin);
    float wake = 0.;
    if (max(local.x, local.y) < 22.) {
      wake = texture2D(tLeft, p / 44.).r * (1. - smoothstep(18., 22., max(local.x, local.y)));
      if (dot(local, local) < 16.) for (int i = 0; i < 4; i++) {
        vec4 hit = uHit[i]; float age = t - hit.z;
        if (hit.w <= 0. || age < 0. || age >= 1.5) continue;
        vec2 ray = p - hit.xy;
        float r = length(ray), d = (r - .09 - age * .93) * 8.;
        float k = hit.w * (1. - smoothstep(.0, 1.5, age)) * (1. - smoothstep(.012, .075, span));
        sl += ray / max(.045, r) * (.19 * k * sin(4. * d) * exp(-d * d * .48));
      }
    }
    // A float bobs: rings go out from it, the water stands up round it and lies dark under its belly.
    float under1 = 0., collar = 0.;
    ${pc ? `if (dist < 80.) for (int i = 0; i < 3; i++) {
      vec4 f = uBuoy[i];
      vec2 ray = p - f.xz;
      float r = length(ray), q = r / max(.01, f.w) - 1.;
      if (f.w <= 0. || q > 6.) continue;
      sl += ray / max(r, .05) * (.20 * sin(q * 7.4 - t * 3.7 + f.x) * exp(-max(0., q) * .95) * (1. - smoothstep(.02, .13, span)));
      under1 = max(under1, 1. - smoothstep(-.05, .75, q));
      collar = max(collar, 1. - smoothstep(.05, .30, abs(q - .05)));
    }` : ""}
    vec3 N = normalize(vec3(-sl.x, 1., -sl.y));
    float nv = saturate(dot(N, V)), nl = saturate(dot(N, ST_SUN)), light = 1.;
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      DirectionalLightShadow sun = directionalLightShadows[0];
      vec4 at = vDirectionalShadowCoord[0];
      at.xy += sl * min(.014, deep * .05);
      light = getShadow(directionalShadowMap[0], sun.shadowMapSize, sun.shadowIntensity, sun.shadowBias, sun.shadowRadius, at);
    #endif
    ${pc ? `if (dist < 80.) for (int i = 0; i < 3; i++) if (uBuoy[i].w > 0.) { vec3 m; light *= .18 + .82 * smoothstep(.62, 1.25, floatAt(vec3(p.x + sl.x * .25, vW.y, p.y + sl.y * .25), ST_SUN, uBuoy[i], m)); }` : ""}

    // Where the wind has been, rough strips lie beside smooth ones.
    vec2 wind = vec2(.8336, .5524), alongWind = vec2(dot(p, wind), dot(p, vec2(-wind.y, wind.x)));
    float band = texture2D(uRock, alongWind * vec2(.004, .036) - vec2(.004 * t, 0.)).b - .5;
    float reef = texture2D(uRock, p * .007 + .2).b - .5;
    float blue = smoothstep(25., 115., off + 43. * reef);
    vec3 body = mix(${A.shallows}, ${A.bay}, blue);
    body = mix(body, ${A.deep}, smoothstep(95., 270., off));
    body *= 1. + (.15 - .39 * gust + .59 * band - .25 * reef) * smoothstep(4., 25., off);

    // Follow the bent ray down to the sand. The farther it travels the more red it loses.
    vec3 T = refract(-V, N, .7502);
    float path = deep / max(.48, -T.y);
    vec2 bottom = p + T.xz * min(path, 3.);
    vec4 sand = texture2D(uRock, bottom * vec2(.12, .29));
    vec2 lit = bottom + ST_SUN.xz * min(deep, 3.) * .88;
    float net = sunlight(lit, t);
    float sunlit = smoothstep(.015, .19, deep) * (1. - smoothstep(.055, .38, span)) * light;
    float grain = ${pc ? "(texture2D(uRip, bottom * 3.2).b - .5) * .19" : "0."};
    vec3 bed = ${A.sand} * (.88 + .25 * sand.b + grain + sunlit * (net - .13));
    vec3 through = exp(-${A.extinction} * path);
    vec3 inner = mix(body, bed, through);
    inner += vec3(.004, .012, .01) * exp(-.58 * path) * smoothstep(.02, .72, path);
    inner *= (.65 + .35 * light) * (1. - stand.y) * (1. - .55 * under1) * (.38 + 1.03 * nl);

    // A wave looking down sees the next wave. A face looking up sees the sky or the pier.
    vec3 R = reflect(-V, N);
    float under = 1. - smoothstep(-.19, .035, R.y);
    R.y = abs(R.y) + .015;
    vec3 air = textureCubeUV(envMap, normalize(R), .14 + min(.34, 1.6 * sqrt(lost))).rgb;
    air = min(air, vec3(.252, .342, .458));
    // From a wave the house is only a few degrees high: its picture runs along the wave as a line thinner than a picture point, and point by point that was a row of hard dots.
    // ${pc ? "Four" : "Two"} looks inside each point give the line its true share. Far out the calm shape of the water mirrors the house, drawn out up and down as on every bay.
    vec4 mirror = vec4(0.); { float farM = smoothstep(9., 38., dist); vec3 Nx = dFdx(N), Ny = dFdy(N);
      for (int i = 0; i < ${pc ? "4" : "2"}; i++) { float a = 1.249 + ${pc ? "1.5708" : "3.1416"} * float(i); vec3 n = N + (Nx * cos(a) + Ny * sin(a)) * .395; n.xz *= 1. - .7 * farM; vec3 r = reflect(-V, normalize(n)); r.y = abs(abs(r.y) + .015 + (float(i) - ${pc ? "1.5" : ".5"}) * ${pc ? ".024" : ".04"} * farM) + .004;
        vec4 m = mirrored(vW, normalize(r), .0012 * dist); mirror += vec4(m.rgb * m.a, m.a) * ${pc ? ".25" : ".5"}; }
      mirror.rgb /= max(mirror.a, .001); }
    air = mix(air, mirror.rgb, mirror.a * (1. - .55 * smoothstep(25., 80., dist)));
    // (its picture in the water, broken by every wave: paint above, weed below)
    ${pc ? `if (dist < 80.) for (int i = 0; i < 3; i++) {
      vec4 f = uBuoy[i]; vec3 m;
      if (f.w <= 0.) continue;
      float a = 1. - smoothstep(.80, 1.12, floatAt(vec3(p.x, vW.y, p.y), normalize(R), f, m));
      vec3 paint = mix(vec3(.05, .062, .022), uBuoyC[i].rgb, smoothstep(-.12, .06, m.y));
      air = mix(air, paint * (.55 + 1.9 * max(0., dot(normalize(m * vec3(1., .62, 1.)), ST_SUN))), a);
    }` : ""}
    float F = .0204 + .9796 * pow(1. - nv, 5.);
    float chop = smoothstep(6., 31., dist) * clamp(.29 + .39 * gust - .41 * band, .22, .77);
    F *= (1. - .91 * under) * .94 / (1. + 36. * lost) * (1. - .73 * smoothstep(.25, 2.8, span)) * (1. - chop);
    // The thin water lets the sand show through. Its reflection still gets its full share of the light.
    float alpha = max(stand.y * .72, 1. - (1. - F) * exp(-path * ${A.opacity}));
    alpha = mix(alpha, 1., smoothstep(3., 7.5, off));
    alpha = mix(alpha, min(alpha, max(.43, F)), nearBody);
    vec3 water = mix(inner, air * (1. - .57 * stand.y), F / max(.18, alpha));
    water += vec3(.12, .175, .159) * rims * light * smoothstep(.08, .55, deep);
    float thinTop = tip * rise * 4.7;
    water *= 1. - rise * smoothstep(.23, .95, w) * smoothstep(.06, .48, c);
    water += ${A.crest} * thinTop * (.66 + .75 * max(0., dot(-V, ST_SUN))) * light;

    // Only the facets that bisect the directions to the eye and the sun flash.
    float shine = flash(V, N, ST_SUN) * light * (1. - mirror.a);
    water += ST_LIT * (shine + .075 * light * glint);

    // Foam moves shoreward more slowly than the crest that left it.
    vec4 strings = texture2D(uRip, p * .33 - vec2(.023, .044) * t);
    vec4 bits = texture2D(uRip, p.yx * 1.36 + .05 * strings.rg - vec2(.071, .035) * t);
    vec4 fizz = texture2D(uRip, p * 4.3 + .074 * bits.rg - vec2(.14, .26) * t);
    vec4 torn = texture2D(uRock, p * vec2(.145, .26) - vec2(.012, .032) * t);
    float lace = strings.a * .48 + bits.a * .32 + fizz.a * .20;
    float q = (fract(ph / PI2 + .25) - .5) * 10.13;
    float d = q + (strings.b - .5) * .47 + (bits.b - .5) * .21 + (fizz.b - .5) * .09;
    float spilling = smoothstep(-82., -78., p.y + (torn.b - .5) * 5.);
    float breaking = spilling * smoothstep(.30, .71, torn.b * .58 + strings.b * .27 + .17 * sin(p.x * 1.7 + t) + .11);
    float lip = smoothstep(-.4, .08, d + .18 * breaking) * (1. - smoothstep(.12, .43, d - .42 * breaking));
    float age = max(0., -d);
    float trail = spilling * smoothstep(-4.8, -2.3, d) * (1. - smoothstep(-.18, .24, d)) * exp(-age * .85);
    float froth = max(lip * (.14 * spilling + .97 * breaking), trail * (.35 + .61 * breaking)) * (1. - smoothstep(-74., -71.5, p.y));
    float foam = smoothstep(.63, .93, lace + froth * .6 + (bits.b - .5) * .52 + (fizz.b - .5) * .34) * smoothstep(.005, .18, froth) * (1. - smoothstep(.1, .6, span));
    water = mix(water, ${A.bubbles} * (.6 + .4 * light), .32 * froth);
    vec2 wet = wash(level, slope, lap, ph, bits, fizz, lace);
    foam = max(foam, wet.y);
    foam = max(foam, smoothstep(.06, .48, wake) * smoothstep(.21, .68, lace + .42 * (bits.b - .5) + .29 * wake));
    foam = max(foam, stand.x * (.32 + .68 * smoothstep(.18, .56, lace)));
    foam = max(foam, .75 * collar * smoothstep(.36, .74, lace + .5 * (bits.b - .5)));

    vec2 ru = (p - vec2(${SHORE_AT[0].toFixed(1)}, ${SHORE_AT[1].toFixed(1)})) / ${SHORE_AT[2].toFixed(1)};
    if (min(ru.x, ru.y) > 0. && max(ru.x, ru.y) < 1.) {
      float d = textureLod(uRock, ru, 0.).a * 5. - 1. + (strings.b - .5) * .93 + (bits.b - .5) * .24;
      float ring = 1. - smoothstep(.22, 2.7 + .72 * sin(ph + d), d);
      water *= 1. - .25 * ring;
      foam = max(foam, ring * smoothstep(.48 - .37 * ring, .93 - .58 * ring, lace));
    }
    foam = saturate(foam);
    // Each clump faces the sun on one side and shelters blue bubbles on the other.
    vec2 lumps = (bits.rg - .5) * 1.35 + (fizz.gr - .5) * 1.05;
    vec3 foamN = normalize(N + vec3(lumps.x, .14, lumps.y));
    float specks = ${pc ? "texture2D(uRip, p * 11.6 + bits.rg * .14 - vec2(.43, .81) * t).b" : "fizz.b"};
    float shade = saturate(.11 + .82 * dot(ST_SUN, foamN));
    vec3 snow = (ST_AIR * 1.34 + ST_LIT * (.13 + .84 * shade) * light) * (.36 + .42 * strings.b + .35 * fizz.b + .61 * specks);
    snow *= mix(${A.grey}, ${A.foam}, smoothstep(.15, .81, froth));
    float shallow = smoothstep(0., .052, deep);
    float coat = wet.x * (.14 + .86 * F);
    alpha = mix(coat, alpha, shallow);
    water = mix(mix(vec3(.081, .058, .042) * light, air, F / (.14 + .86 * F)), water, shallow);
    water = mix(water, snow, foam);
    alpha = max(alpha, foam * max(wet.x, smoothstep(0., .012, deep)));
    float haze = max(.82 * smoothstep(123., 565., dist), .64 * (1. - smoothstep(.0, .011, V.y)) * smoothstep(40., 125., dist));
    water = mix(water, vec3(.50, .61, .72), haze);
    if (uBelow > .5) {
      // From below the sky fits in a bright circle. Farther out the sea mirrors its floor.
      float window = smoothstep(.58, .73, -dot(V, N));
      water = mix(vec3(.021, .18, .19) * (1. + .8 * sl.y), air * vec3(.38, .82, .91), window);
      // The soles disappear last. Their reflection breaks up as the feet go under.
      water = mix(water, vec3(.32, .25, .17), .74 * leg * (1. - window));
      water += vec3(.36, .51, .49) * (.4 * glint + .45 * wake) * bits.b;
      alpha = .97;
    }
    if (uHullB.y > .1) {
      vec2 e = p - uHull.xy;
      float t = dot(e, uHull.zw) / uHullB.y, ac = abs(dot(e, vec2(uHull.w, -uHull.z)));
      if (t > -.97 && t < .96 && ac < uHullB.w * .93 * (t > 0. ? pow(max(0., 1. - pow(t, 2.2)), .8) : 1. - .08 * t * t)) discard;
    }
    gl_FragColor = vec4(water, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
}

/** The lesson can also run by itself, away from the town. */
export function windMap(tier: Tier) {
  const N = POINTS[tier];
  return rippled(ripples(N).subarray(N * N * 4), N);
}

type Bay = {
  wave: THREE.Texture;
  mesh: THREE.Mesh;
  time: { value: number };
  draw(camera: THREE.Camera, near?: Record<string, THREE.IUniform>): void;
};
const bays = new WeakMap<THREE.Object3D, Bay>();
export function findSea(root: THREE.Object3D | null) {
  const mesh = root?.getObjectByName("real-sea");
  return mesh && bays.get(mesh);
}

export function makeWater(tier: Tier, time: { value: number }, sky: THREE.Texture): THREE.Group {
  const g = new THREE.Group(), pc = tier === "pc", N = POINTS[tier], d = RIPPLES.d ?? ripples(N);
  const rip = rippled(d.subarray(0, N * N * 4), N), wave = rippled(d.subarray(N * N * 4), N);
  RIPPLES.d = null;
  const boats = townBoats(g,time);
  const stillBody = new THREE.Vector4(0, 0, 0, 0), away = new THREE.Vector2(10000, 10000);
  const hits = Array.from({ length: 4 }, () => stillBody);
  const stillEdges = hits.slice(0, 3);
  const touch = {
    uEdge: { value: stillEdges }, uBelow: { value: 0 },
    uBody: { value: stillBody }, uHit: { value: hits }, uHull: { value: stillBody },
    uHullB: { value: stillBody }, tLeft: { value: null }, uWin: { value: away },
  };
  const sea = new THREE.MeshStandardMaterial({ envMap: sky, transparent: true, depthWrite: true, side: THREE.DoubleSide });
  sea.forceSinglePass = true; sea.name = "real-sea";
  sea.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, boats.uniforms, touch, { uRip: { value: wave }, uRock: { value: rip }, uTime: time }, pc ? { uBuoy: { value: FLOATS.at }, uBuoyC: { value: FLOATS.paint } } : {});
    sh.vertexShader = WATER_VERTEX;
    sh.fragmentShader = seaLight(tier);
  };
  sea.customProgramCacheKey = () => sea.name + "-" + tier;
  const pond = (m: THREE.MeshStandardMaterial) => {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uRip: { value: rip }, uTime: time });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform float uTime;`).replace("#include <project_vertex>", "#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform float uTime; uniform sampler2D uRip; vec2 slope(vec2 p, float t){ vec2 a = texture2D(uRip, p * .045 + vec2(.011, .017) * t).rg, b = texture2D(uRip, p.yx * .13 + vec2(-.021, .03) * t + .3).gr, c = texture2D(uRip, p * .37 + vec2(.05, -.06) * t + .6).rg; return (a - .5) * .9 + (b - .5) * .75 + (c - .5) * .55; }
          float lace(vec2 p, float t){ float a = texture2D(uRip, p * .23 + vec2(.01, .02) * t).b, b = texture2D(uRip, p * .61 - vec2(.02, .013) * t).b; return abs(a - .5) + abs(b - .5) * .8; }`)
        .replace("#include <color_fragment>", "#include <color_fragment>\nfloat foam = 0.; diffuseColor.rgb *= .85 + .6 * (texture2D(uRip, vW.xz * .11 + uTime * .01).b - .3); { float ca = lace(vW.xz * 1.6, uTime * 1.3); diffuseColor.rgb += vec3(.5,.6,.5) * (1. - smoothstep(.0, .05, ca)) * .16; }")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, .85, foam);")
        .replace("#include <envmap_physical_pars_fragment>", UPWARD)
        .replace("#include <lights_fragment_begin>", SHADE).replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n{ float dc = length(vW - cameraPosition), far1 = smoothstep(12., 90., dc); reflectedLight.indirectSpecular *= mix(.95, .62, smoothstep(4., 60., dc)); /* (the sun far out: many small flashes that come and go, not one white field) */ vec2 pa = mat2(.83, .56, -.56, .83) * vW.xz, pb = mat2(.34, -.94, .94, .34) * vW.xz; float gl = texture2D(uRip, pa * .117 + vec2(.05, .07) * uTime).b * .42 + texture2D(uRip, pb * .283 - vec2(.09, .04) * uTime).b * .36 + texture2D(uRip, pa.yx * .031 + .3).b * .22; reflectedLight.directSpecular *= mix(1., .10 + 4.6 * smoothstep(.55, .70, gl), far1); }")
        // (the sun's glint is never endless, and no point is without a colour: such points came out as black dots on the horizon)
        .replace("#include <opaque_fragment>", "outgoingLight = min(outgoingLight, vec3(24.)); if (!(outgoingLight.r + outgoingLight.g + outgoingLight.b >= 0.)) outgoingLight = diffuseColor.rgb; if (!(diffuseColor.a >= 0.)) diffuseColor.a = 1.;\n#include <opaque_fragment>")
        .replace("#include <normal_fragment_maps>", `{ vec2 s = slope(vW.xz, uTime) * .10; vec3 wn = normalize(vec3(-s.x, 1., -s.y)); normal = normalize((viewMatrix * vec4(wn, 0.)).xyz); }`); };
    m.customProgramCacheKey = () => "real-pond-" + tier; };
  const q = sheet(pc);
  const s = new THREE.Mesh(q, sea);
  function draw(camera: THREE.Camera, near?: Record<string, THREE.IUniform>) {
    boats.update(camera);
    touch.uEdge.value = near?.uEdge.value ?? stillEdges;
    touch.uBelow.value = near?.uBelow.value ?? 0;
    touch.uBody.value = near?.uBody.value ?? stillBody;
    touch.uHit.value = near?.uHit.value ?? hits;
    touch.uHull.value = near?.uHull.value ?? stillBody;
    touch.uHullB.value = near?.uHullB.value ?? stillBody;
    touch.tLeft.value = near?.tLeft.value ?? null;
    touch.uWin.value = near?.uWin.value ?? away;
  }
  bays.set(s, { mesh: s, time, wave, draw });
  // The nearest row is at z = -69 and the vertex shader only shifts rows farther out.
  // Even with a shifted lens the eye and the four far corners bound the whole view.
  const corner = new THREE.Vector3();
  s.onBeforeRender = (_, __, camera) => {
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera && camera.matrixWorld.elements[14] > -68) {
      let inland = true;
      for (let i = 0; i < 4 && inland; i++) inland = corner.set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, 1).unproject(camera).z > -68;
      if (inland) { q.setDrawRange(q.index!.count + 1, 0); return; }
    }
    draw(camera);
  };
  s.onAfterRender = () => q.setDrawRange(0, Infinity); // the swimming mesh borrows this sheet
  s.position.y = LEVEL; s.frustumCulled = false; s.name = sea.name; s.receiveShadow = true; s.renderOrder = 2; g.add(s);
  // Keep the deep floor inside sheet() on both tiers. An overhang
  // projects as a black rectangle beyond the hazy sea from above.
  const under = new THREE.Mesh(new THREE.PlaneGeometry(1440, 824).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.014, 0.052, 0.059) })); under.position.set(20, -1.6, -488); under.name = "real-deep"; g.add(under);
  // the sea floor past the beach's own shape, for whoever looks into the water from low down
  { const f = new THREE.BufferGeometry(), v: number[] = [], w: number[] = [], k: number[] = []; ([[-79.9, -0.94], [-85, -1.2], [-91, -1.5], [-97, -1.59]] as const).forEach(([z, y], j) => { for (const x of [-420, 420]) { v.push(x, y, z); w.push(0, 1, 0); } if (j) k.push(j * 2 - 2, j * 2 - 1, j * 2, j * 2 - 1, j * 2 + 1, j * 2); }); f.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); f.setAttribute("normal", new THREE.Float32BufferAttribute(w, 3)); f.setIndex(k);
    const m = new THREE.Mesh(f, looseMaterial({ tier }, { color: new THREE.Color(0.251, 0.223, 0.184), roughness: 0.9, envMapIntensity: 0.12 }, undefined, "seafloor")); m.name = "real-seafloor"; m.receiveShadow = true; g.add(m); }
  const still = (pts: V3[], c: string, y: number, bottom: number) => { if (!pts.length) return; const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.05, envMapIntensity: 1 }); pond(m); const sh = new THREE.Shape(pts.map(([x, , z]) => new THREE.Vector2(x, -z))), o = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), m); o.position.y = y; o.receiveShadow = true; o.name = "real-still-water"; g.add(o); void bottom; };
  g.add(makeWet(tier, (_, z) => (z > -68.5 ? 0.03 : z > -70.6 ? (z + 68.5) * 0.024 : -0.05 + (z + 70.6) * 0.072)));
  still(POND, "#1d3a2b", 0.19, 0); g.add(makeBasin(tier, time, sky, rip));
  return g;
}

/** Extra points only where waves stand up over the bar. Join each row to the next in order,
 *  so where the rows widen we still have one edge between two triangles. */
function sheet(pc: boolean) {
  const wide: number[] = [], close: number[] = [];
  for (let x = -700; x < -120; x += 80) wide.push(x);
  for (let x = -120; x <= 190; x += pc ? 2.6 : 5.2) wide.push(x);
  for (let x = 260; x <= 760; x += 80) wide.push(x);
  wide.forEach((x, i) => {
    close.push(x);
    if (x >= -120 && x < 116) {
      const third = (wide[i + 1] - x) / 3;
      close.push(x + third, x + 2 * third);
    }
  });
  const p: number[] = [], normals: number[] = [], ix: number[] = [];
  let start = 0;
  function row(z: number, xs: number[]) {
    const next = p.length / 3;
    for (const x of xs) { p.push(x, 0, z); normals.push(0, 1, 0); }
    if (next && xs === close) {
      // Split each square along the wave. A diagonal across its face would shave off the tip.
      const mid = (z + p[start * 3 + 2]) * .5;
      let left = bend(xs[0], mid);
      for (let i = 1; i < xs.length; i++) {
        const a = start + i - 1, b = next + i - 1, right = bend(xs[i], mid);
        if (right > left) ix.push(a, a + 1, b + 1, a, b + 1, b);
        else ix.push(a, a + 1, b, b, a + 1, b + 1);
        left = right;
      }
    } else if (next) {
      let a = start, b = next;
      const end = next + xs.length - 1;
      while (a < next - 1 || b < end) {
        if (b === end || (a < next - 1 && p[3 * (a + 1)] <= p[3 * (b + 1)])) { ix.push(a, a + 1, b); a++; }
        else { ix.push(a, b + 1, b); b++; }
      }
    }
    start = next;
  }
  for (const z of [-69, -70, -70.6]) row(z, close);
  const steps = pc ? 62 : 29;
  for (let i = 0; i <= steps; i++) row(-71 - 13 * i / steps, close);
  for (let z = -85; z > -92; z -= pc ? .55 : 1.1) row(z, wide);
  for (const z of [-94, -98, -104, -114, -130, -160, -210, -300, -480, -900]) row(z, wide);
  const q = new THREE.BufferGeometry();
  q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  q.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  q.setIndex(ix);
  return q;
}
