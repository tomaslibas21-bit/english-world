import * as THREE from "three";

// The sky of the games outside town (the desert road, the open water): one dome, one draw call, no textures.
// It paints the gradient, the sun with its halo, thin high cloud, and two far ranges on the horizon that the sun can
// sink behind. A look is one moment of the day; two looks blend, so a run can travel from afternoon into sunset.

export type SkyLook = {
  /** The dome from the top down to the horizon. Everything far fades into `horizon` (use it as the fog colour). */
  zenith: string; mid: string; horizon: string;
  sun: string; halo: string;
  /** The sun's height above the horizon, in degrees. */
  elevation: number;
  /** The far ranges painted on the horizon, back and front. */
  ridgeFar: string; ridgeNear: string;
  /** Thin high cloud: its colour and how much of it there is (0–1). */
  streak: string; streaks: number;
  /** Cumulus: the lit side, and a tint over the whole cloud. */
  cloud: string;
  /** The light this sky gives the things under it. */
  light: string; lightPower: number; fillSky: string; fillGround: string; fill: number;
};

const COLOURS = ["zenith", "mid", "horizon", "sun", "halo", "ridgeFar", "ridgeNear", "streak", "cloud", "light", "fillSky", "fillGround"] as const;
const NUMBERS = ["elevation", "streaks", "lightPower", "fill"] as const;
type Compiled = Record<typeof COLOURS[number], THREE.Color> & Record<typeof NUMBERS[number], number>;

const compile = (look: SkyLook) => {
  const out = {} as Compiled;
  for (const key of COLOURS) out[key] = new THREE.Color(look[key]);
  for (const key of NUMBERS) out[key] = look[key];
  return out;
};

const vertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const fragment = /* glsl */ `
uniform vec3 zenith, mid, horizon, sunColor, haloColor, ridgeFar, ridgeNear, streakColor, sunDir;
uniform float streaks, flash, ridges, drift, alpha;
varying vec3 vDir;
float tri(float x) { return abs(fract(x) - 0.5) * 2.0; }
// A low-poly silhouette: straight slopes between peaks. Whole multipliers keep it seamless around the dome.
float ridge(float turn, float seed) {
  return tri(turn * 5.0 + seed) * 0.52 + tri(turn * 13.0 + seed * 2.3) * 0.30 + tri(turn * 31.0 + seed * 5.1) * 0.18;
}
void main() {
  vec3 d = normalize(vDir);
  float e = d.y;
  float turn = atan(d.x, -d.z) / 6.2831853;
  vec3 col = mix(horizon, mid, smoothstep(0.005, 0.085, e));
  col = mix(col, zenith, smoothstep(0.06, 0.42, e));

  float toSun = max(dot(d, sunDir), 0.0);
  float wide = toSun * toSun; wide *= wide; wide *= wide; wide *= wide;   // ^16
  float tight = wide * wide; tight *= tight;                              // ^64
  vec2 flat2 = normalize(d.xz + vec2(0.0, -1e-4));
  float side = max(dot(flat2, normalize(sunDir.xz)), 0.0);
  float band = exp(-abs(e) * 8.0) * (0.25 + 0.75 * side * side);
  col += haloColor * (wide * 0.16 + tight * 0.95 + band * 0.2) * (1.0 + flash * 1.6);
  col += haloColor * flash * 0.07;

  // thin high cloud: long wavy bands, brightest toward the sun
  float wave = sin(e * 88.0 + sin(turn * 18.850 + drift) * 1.1 + sin(turn * 69.115 + 1.3) * 0.7);
  float veil = smoothstep(0.72, 1.0, wave) * smoothstep(0.06, 0.17, e) * (1.0 - smoothstep(0.30, 0.52, e));
  veil *= smoothstep(-0.2, 0.7, sin(turn * 31.416 + e * 33.0 + 0.6 * sin(turn * 81.68)));
  col = mix(col, streakColor + haloColor * wide * 0.5, clamp(veil, 0.0, 1.0) * streaks * 0.6);

  // brighter than white, so that the tone mapping leaves it glowing
  float disc = smoothstep(0.9992, 0.99962, dot(d, sunDir));
  col = mix(col, sunColor * 3.2, disc);

  float soft = 0.0018;
  float far = ridges * (0.018 + 0.032 * ridge(turn, 1.7));
  float near = ridges * (0.006 + 0.024 * ridge(turn + 0.137, 4.2));
  col = mix(col, mix(ridgeFar, horizon, 0.35), smoothstep(far + soft, far - soft, e));
  col = mix(col, mix(ridgeNear, horizon, smoothstep(0.03, 0.0, e) * 0.55), smoothstep(near + soft, near - soft, e));
  col = mix(col, horizon, smoothstep(0.004, -0.004, e));

  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class OpenSky {
  readonly mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  /** What the sky gives the scene now (filled by `blend`). */
  readonly haze = new THREE.Color();
  readonly light = new THREE.Color();
  readonly fillSky = new THREE.Color();
  readonly fillGround = new THREE.Color();
  readonly cloud = new THREE.Color();
  readonly halo = new THREE.Color();
  readonly sunDir = new THREE.Vector3();
  lightPower = 1;
  fill = 1;
  private looks: Compiled[];
  private flash = 0;
  private day = 0;
  private painted?: { ready: THREE.Vector2; loaded: number; day: { value: number }; textures: THREE.Texture[] };

  /** `azimuth`: where the sun stands, in radians from straight ahead (-z), positive to the right.
   *  `ridges`: the height of the far ranges on the horizon; 0 for a clean horizon. */
  constructor(radius: number, looks: SkyLook[], private azimuth: number, ridges = 1) {
    this.looks = looks.map(compile);
    const colour = () => ({ value: new THREE.Color() });
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: {
        zenith: colour(), mid: colour(), horizon: colour(), sunColor: colour(), haloColor: colour(), ridgeFar: colour(),
        ridgeNear: colour(), streakColor: colour(), sunDir: { value: this.sunDir }, streaks: { value: 0 },
        flash: { value: 0 }, ridges: { value: ridges }, drift: { value: 0 }, alpha: { value: 1 },
      },
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
    this.blend(0);
  }

  /** Blend the town shader into this dome in the output colour space of each shader. */
  inheritTown(source: THREE.ShaderMaterial, toTown: THREE.Matrix3) {
    const material = this.mesh.material;
    const uniforms = Object.fromEntries(Object.entries(source.uniforms).map(([key, uniform]) => [`town_${key}`, uniform]));
    let town = source.fragmentShader.replace(/void\s+main\s*\(/, "void paintTown(");
    for (const key of Object.keys(source.uniforms)) town = town.replace(new RegExp(`\\b${key}\\b`, "g"), `town_${key}`);
    Object.assign(material.uniforms, uniforms, { townMix: { value: 1 }, toTown: { value: toTown } });
    Object.assign(material.defines, source.defines);
    material.vertexShader = `uniform mat3 toTown; varying vec3 vP;
${vertex.replace("vDir = position;", "vDir = position; vP = cameraPosition + toTown * position;")}`;
    material.fragmentShader = `uniform float townMix;
${town}
${fragment.replace("#include <colorspace_fragment>", `#include <colorspace_fragment>
      if (townMix > 0.0) {
        vec4 desert = gl_FragColor;
        paintTown();
        gl_FragColor = mix(desert, gl_FragColor, townMix);
      }`)}`;
    material.needsUpdate = true;
  }

  /** `day`: 0 at the first look, 1 at the last. */
  blend(day: number) {
    this.day = day;
    if (this.painted) this.painted.day.value = day;
    const span = this.looks.length - 1;
    const at = THREE.MathUtils.clamp(day, 0, 1) * span;
    const i = Math.min(Math.max(0, span - 1), Math.floor(at)), t = span ? at - i : 0;
    const a = this.looks[i], b = this.looks[Math.min(span, i + 1)];
    const u = this.mesh.material.uniforms;
    const mix = (key: typeof COLOURS[number], out: THREE.Color) => out.copy(a[key]).lerp(b[key], t);
    mix("zenith", u.zenith.value); mix("mid", u.mid.value); mix("horizon", u.horizon.value);
    mix("sun", u.sunColor.value); mix("halo", u.haloColor.value); mix("ridgeFar", u.ridgeFar.value);
    mix("ridgeNear", u.ridgeNear.value); mix("streak", u.streakColor.value);
    mix("light", this.light); mix("fillSky", this.fillSky); mix("fillGround", this.fillGround); mix("cloud", this.cloud);
    this.haze.copy(u.horizon.value);
    this.halo.copy(u.haloColor.value);
    const num = (key: typeof NUMBERS[number]) => THREE.MathUtils.lerp(a[key], b[key], t);
    u.streaks.value = num("streaks");
    this.lightPower = num("lightPower");
    this.fill = num("fill");
    const up = THREE.MathUtils.degToRad(num("elevation"));
    this.sunDir.set(Math.sin(this.azimuth) * Math.cos(up), Math.sin(up), -Math.cos(this.azimuth) * Math.cos(up));
  }

  /** Opt in when an outdoor run starts. The town and the warm-up never ask for these images. */
  loadPainted(lite: boolean, sea = false) {
    if (this.painted || !globalThis.document?.createElementNS) return;
    const painted = this.painted = { ready: new THREE.Vector2(), loaded: 0, day: { value: this.day }, textures: [] as THREE.Texture[] };
    const material = this.mesh.material;
    const uniforms = material.uniforms;
    Object.assign(uniforms, {
      paintedNoon: { value: null }, paintedSunset: { value: null },
      paintedReady: { value: painted.ready }, paintedDay: painted.day,
    });
    const anchor = "col = mix(col, horizon, smoothstep(0.004, -0.004, e));";
    // The sea uses the sky above the painted silhouettes, blending to its own haze at the waterline.
    const aboveHorizon = sea ? "smoothstep(0.008, 0.10, e)" : "smoothstep(-0.11, -0.025, e)";
    material.fragmentShader = `uniform sampler2D paintedNoon, paintedSunset;
uniform vec2 paintedReady; uniform float paintedDay;
${material.fragmentShader.replace(anchor, `${anchor}
  float evening = smoothstep(0.28, 0.94, paintedDay);
  vec2 amount = paintedReady * vec2(1.0 - evening, evening) * ${aboveHorizon} * (1.0 - smoothstep(0.47, 0.74, e));
  if (amount.x + amount.y > 0.001) {
    float u = turn * 2.0 + 0.31;
    vec2 height = vec2(${sea ? "0.39, 0.44" : "0.23, 0.15"}) + vec2(e * ${sea ? "1.12" : "1.52"});
    vec3 art = vec3(0.0);
    if (amount.x > 0.001) art += amount.x * texture2D(paintedNoon, vec2(u, clamp(height.x, 0.0, 1.0))).rgb;
    if (amount.y > 0.001) art += amount.y * texture2D(paintedSunset, vec2(u, clamp(height.y, 0.0, 1.0))).rgb;
    float strength = amount.x + amount.y;
    art += strength * haloColor * (wide * 0.10 + tight * 0.42) * (1.0 + flash);
    art = mix(art, strength * sunColor * 3.2, disc);
    col = col * (1.0 - strength) + art;
  }`)}`;
    material.needsUpdate = true;

    const loader = new THREE.TextureLoader();
    for (const [i, light] of ["noon", "sunset"].entries()) {
      loader.load(`${import.meta.env.BASE_URL}scenes/road/sky-${light}.webp`, (texture) => {
        if (this.painted !== painted) { texture.dispose(); return; }
        let skyTexture: THREE.Texture = texture;
        if (lite) {
          const image = texture.image as HTMLImageElement;
          const canvas = document.createElement("canvas");
          canvas.width = image.width / 2;
          canvas.height = image.height / 2;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
            skyTexture = new THREE.CanvasTexture(canvas);
            texture.dispose();
          }
        }
        skyTexture.colorSpace = THREE.SRGBColorSpace;
        skyTexture.wrapS = THREE.RepeatWrapping;
        skyTexture.needsUpdate = true;
        uniforms[i === 0 ? "paintedNoon" : "paintedSunset"].value = skyTexture;
        painted.textures.push(skyTexture);
        painted.loaded |= 1 << i;
      }, undefined, () => { /* keep the procedural sky for a missing image */ });
    }
  }

  /** Lay this sky over another one (a town's, drawn before it): 0 shows the other, 1 this one. */
  set cover(alpha: number) {
    const material = this.mesh.material;
    material.uniforms.alpha.value = alpha;
    // Blended while still in the opaque pass, so it never draws over the water or the boat.
    material.blending = alpha < 1 ? THREE.CustomBlending : THREE.NormalBlending;
  }

  /** A moment of joy: the halo flares and settles. */
  pulse(strength = 1) { this.flash = Math.max(this.flash, strength); }

  update(dt: number, centre: THREE.Vector3) {
    this.flash = Math.max(0, this.flash - dt * 1.9);
    const u = this.mesh.material.uniforms;
    u.flash.value = this.flash * this.flash;
    u.drift.value += dt * 0.012;
    const painted = this.painted;
    if (painted?.loaded) {
      if (painted.loaded & 1) painted.ready.x = Math.min(1, painted.ready.x + dt * 2.5);
      if (painted.loaded & 2) painted.ready.y = Math.min(1, painted.ready.y + dt * 2.5);
    }
    this.mesh.position.copy(centre);
  }

  dispose() {
    this.painted?.textures.forEach((texture) => texture.dispose());
    this.painted = undefined;
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
