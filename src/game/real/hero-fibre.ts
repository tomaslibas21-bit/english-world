// Four independent populations of hairs. Red is pigment variation, green is
// coverage and blue is a cuticle tilt seed. A single tapered path per hair keeps
// the small tier's construction cheap. No image to fetch or decode.
import * as THREE from "three";
import { fieldOf, type Field, random } from "./person";
import { sheetOnce } from "./thrift";

export function filaments(phone: boolean, short: boolean, many: number): THREE.Texture {
  const c = document.createElement("canvas"), w = phone ? 128 : 256;
  c.width = 4 * w;
  c.height = phone ? 1024 : 1536;
  const ctx = c.getContext("2d")!, r = random(short ? 129 : 41);
  ctx.fillStyle = "rgb(100,0,127)";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.scale(w, c.height);
  const groups = short ? 8 : phone ? 10 : 13;
  for (let lock = 0; lock < 4; lock++) {
    // Work outwards from under the part. Each sub-clump has an individual
    // tint, twist and length. Stagger the root in a crop and along the temple.
    const clumps = Array.from({ length: groups }, (_, i) => ({
      u: .105 + .79 * (i + .23 + .54 * r()) / groups, phase: r() * 6.28,
      f: 5 + 6 * r(), bend: .01 + .046 * r(), tint: .65 + .57 * r(),
      from: short ? .13 * r() : lock === 3 ? .025 * r() : -.03,
      end: short ? .69 + .33 * r() : .81 + .20 * r(), order: r(),
    })).sort((a, b) => a.order - b.order);
    for (const q of clumps) {
      const n = Math.round((phone ? (short ? 68 : 82) : Math.max(142, many * 2.75)) / groups);
      for (let i = 0; i < n; i++) {
        const base = i < n * .27, spread = r() + r() - 1;
        const u = q.u + spread * (phone ? .073 : .097), phase = r() * 6.283;
        const start = q.from + (short ? .14 : .048) * r(), end = q.end * (.83 + .18 * r());
        const value = q.tint * (base ? .26 : .25 + .60 * r()) * (1 - .33 * spread * spread);
        const seed = r(), tilt = .75 * seed + .25 * q.u;
        ctx.fillStyle = `rgb(${Math.min(255, Math.round(255*value))},255,${Math.round(255*tilt)})`;
        const steps = phone ? 14 : 22, centre: number[] = [];
        const thick = (base ? (phone ? 1.49 : 2.2) : .59 + .63 * r()) / w;
        ctx.beginPath();
        for (let k = 0; k <= steps; k++) {
          const t = k / steps, y = start + t * (end - start);
          const drift = q.bend * Math.sin(q.f * t + q.phase) + .014 * Math.sin(8*t + phase);
          const x = .5 + (u - .5) * (1 - .17*t*t) + drift*(.4 + .6*t);
          const dx = thick * (.62 + .5*Math.sin(2.4*t)) * (1 - t*t*t);
          const ax = lock + Math.min(.996, Math.max(.004, x));
          ctx.lineTo(ax - dx, y);
          centre.push(ax + dx, y);
        }
        for (let k = steps; k >= 0; k--) ctx.lineTo(centre[2*k], centre[2*k+1]);
        ctx.fill();
      }
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.flipY = false;
  map.anisotropy = phone ? 4 : 8;
  return sheetOnce(map);
}

export const fibreColour = (short: boolean, long: boolean, phone: boolean) => `{
  vec4 fibre = texture2D(map,vMapUv,-.58);
  // A second, slightly crossing population keeps pigment flecks visible
  // inside broad locks. Use the same gradient across the repeat boundary.
  vec2 fly = vMapUv*vec2(2.84,.77)+vec2(.007*sin(9.*vMapUv.y),.034);
  vec4 flyHair = textureGrad(map,fract(fly),dFdx(fly)*.62,dFdy(fly)*.62);
  fibre.r += .68*flyHair.g*(flyHair.r-.44);
  // A clump is a few millimetres wide. Fade its colour to the optical
  // average at walking distance, leaving fine striations in close shots.
  float lines = sin(vMapUv.x*192. + .85*sin(vMapUv.y*16.) + 2.3*flyHair.r);
  fibre.r += .095*lines*(1.-smoothstep(.002,.013,fwidth(vMapUv.x)));
  fibre.b = mix(fibre.b,flyHair.b,.26);
  float edge = min(fract(4.*vMapUv.x),1.-fract(4.*vMapUv.x));
  float tip = smoothstep(.69,1.,vMapUv.y);
  float cut = smoothstep(.00,.061,edge);
  float amount = fibre.g * cut * (1.-.45*tip) * (.71+.43*fibre.b);
  float density = max(.13,min(.42,fwidth(amount)));
  // Separate fine groups even on single-sampled render targets. The
  // stable coordinates travel with the lock, including on a moving head.
  ${phone ? `
  float fil = vMapUv.x * 91. + .24*sin(19.*vMapUv.y) + .36*flyHair.b;
  float accent = (pn(vec2(fil*3.,vMapUv.y*5.))-.5)*(1.-smoothstep(.24,1.3,fwidth(fil)));
  fibre.r += accent*.78;
  amount *= .95+.88*accent;
  ` : ""}
  ${phone && short ? `
  // Let the surface below show through the ends. Scatter a little light
  // back from the darker undergrowth between adjacent tufts.
  float outer = 1.-smoothstep(.06,.32,edge+.07*(flyHair.b-.5));
  amount = max(amount, cut*flyHair.g*.57*smoothstep(.06,.22,vMapUv.y));
  amount *= (1.-.49*smoothstep(.51,.96,vMapUv.y))*(.87+.37*flyHair.g);
  fibre.r *= 1.-.34*outer;
  fibre.r += .39*(flyHair.r-.40)+.022;
  ` : ""}
  ${long && phone ? `
  // Fine texture at the surface, more continuous coverage underneath.
  float crown = smoothstep(1.599,1.653,vB.y);
  float inner = 1.-smoothstep(.032,.064,length(vec2(vB.x+.078,vB.y-1.511)));
  inner *= 1.-smoothstep(.019,.065,vB.z);
  amount = max(amount, max(crown,inner)*cut*(.20+.32*flyHair.g)*(1.-tip));
  // Single hairs on a narrow phone strip become smaller than one pixel.
  // Show groups a few hairs wide until they too fall below resolution.
  float span = fwidth(vMapUv.x);
  float sweep = vMapUv.x*24. + .16*sin(24.*vMapUv.y + vMapUv.x*30.);
  // Phase varies along the strand. Use a single broad group in the
  // distance where the phone can no longer resolve the narrow grooves.
  float grooves = sin(6.283*sweep + .74*sin(sweep*2.7+vMapUv.y*12.));
  float split = (.37*grooves + .59*(pn(vec2(sweep*3.,vMapUv.y*6.))-.5))
                * (1.-smoothstep(.017,.041,span));
  float boundary = (1.-max(crown,.7*inner))*(1.-smoothstep(.06,.32,edge+.07*(flyHair.b-.5)));
  fibre.r = (.031+.82*fibre.r + 1.36*split)*(1.-.33*boundary);
  fibre.b = clamp(fibre.b+split*.81,0.,1.);
  amount *= (1.-.67*boundary)*(1.+2.08*split);
  ` : ""}
  float threshold = ${short ? ".43" : phone ? ".265" : ".32"} + ${long && phone ? ".089" : ".18"}*tip;
  float opacity = smoothstep(threshold-density,threshold+density,amount);
  opacity *= smoothstep(.001,.030,vMapUv.y - .018*fibre.b);
  ${long ? `
  // Broad locks start inside the parted hair. Let only the single strands
  // cross the skin of the forehead. Their density falls off over 10–18 mm.
  float y = vB.y-1.58914, z = vB.z-.04345;
  float outer = 1.-smoothstep(.05,.4,edge+.11*(flyHair.b-.5));
  fibre.r *= 1.-.40*outer*smoothstep(-.012,.063,z)*(1.-smoothstep(-.055,.005,y));
  // The wide fibres follow the sweep behind the helix. The remaining
  // singles cross it and the temple without a solid dark edge.
  float helix = 1.-smoothstep(.76,1.04,length((vec2(z,y)-vec2(-.008,-.022))/vec2(.019,.032)));
  float freeEar = mix(1.-smoothstep(-.046,-.016,y),1.,smoothstep(-.086,-.063,vB.x));
  opacity *= 1.-helix*smoothstep(.058,.071,abs(vB.x))*freeEar;
  float angle = atan(abs(vB.x),z);
  float line = .065 - .020*smoothstep(.2,.87,angle)
                    - .040*smoothstep(.79,1.22,angle);
  float high = smoothstep(-.057,-.027,y) * smoothstep(-.014,.016,z);
  float starts = smoothstep(-.007,.014,y-line + (fibre.b-.5)*.021);
  opacity *= mix(1.,starts,high*smoothstep(-.094,-.067,vB.x));
  ` : ""}
  ${long && phone ? `if (vOne < 0.) {
    // At the roots the spacing follows the head, independently of the
    // width of the sparse support mesh. Let fibres arc away from the part.
    vec3 scalp = vB - vec3(.005,1.58914,.04345);
    float across = abs(scalp.x-.011*(1.-smoothstep(.048,.088,scalp.z)));
    float arc = atan(scalp.y,scalp.z)*.109 - .006*sin(across*52.);
#ifdef HAS_FIELD
    if (uFieldSix>.5) {
      // The visible side of the lower layer curves away from the part.
      float sweep = length(vec2(.81*across,scalp.y+.008)) - .015*smoothstep(.0,.038,across);
      arc = mix(arc,sweep,smoothstep(.026,.066,scalp.z));
    }
#endif
    float curl = pn(vec2(arc*199.,across*82.));
    float flow = arc+.0013*curl+.0004*sin(arc*413.+across*130.);
    float band = pn(vec2(flow*356.,across*67.))-.5;
    float hair = (pn(vec2(flow*2380.,across*138.))-.5)
               * (1.-smoothstep(.00035,.0011,fwidth(arc)));
    fibre.r = .35+.31*band+.82*hair;
    fibre.b = .44+.53*hair+.21*(curl-.5);
    opacity = 1.;
#ifdef HAS_FIELD
    if (uFieldSix>.5) {
      float fan = smoothstep(.019,.066,scalp.z);
      float low = smoothstep(.002,.021,scalp.y-.065+4.9*vB.x*vB.x+.014*hair);
      fibre.r = mix(fibre.r,.42+.30*band+.90*hair+.19*(curl-.5),fan);
      opacity = mix(1.,low,fan);
    }
#endif
  }` : ""}
  ${long && phone ? `
#ifdef HAS_FIELD
  if (uFieldSix>.5) {
    // At low tessellation the first two spans of a lock are long.
    // Soften the steps at the part and resolve finer shafts over them.
    float p = vB.x-.005-.011*(1.-smoothstep(.048,.088,z));
    float d = abs(p);
    float comb = length(vec2(.87*d,y+.010))-.015*smoothstep(.0,.043,d);
    float wave = pn(vec2(217.*comb,33.*d))-.5;
    float bristle = pn(vec2(1540.*comb+.94*wave,68.*d))-.5;
    float blend = smoothstep(.039,.066,z)*smoothstep(.032,.067,y);
    float atRoot = 1.-smoothstep(.006,.036,d);
    float fade = 1.-smoothstep(.00045,.0015,fwidth(comb));
    fibre.r = mix(fibre.r,.42+.41*wave+.63*fade*bristle,blend*(.20+.65*atRoot));
    fibre.b = mix(fibre.b,.49+.48*bristle,blend*.71);
  }
#endif` : ""}
  if(opacity < ${phone ? ".47" : ".26"}) discard;
  float clump = smoothstep(.1,.85,fibre.g);
  gOc = vC.a * (.78+.22*clump);
  // Cuticle orientation varies independently of pigment. Let the variations
  // fade into one material response as the texture footprint widens.
  gJit = clamp(.5+(fibre.b-.5)*1.25,0.,1.);
  diffuseColor = vec4(vC.rgb*max(.17,.18+1.72*fibre.r)*(.86+.14*clump),opacity);
}`;

export const fibreNormal = `
  normal = normalize(vNormal) * (dot(vNormal, vViewPosition) < 0. ? -1. : 1.);
  vec3 axis = normalize(vT);
  gT = normalize(axis + (gJit-.5)*.24*cross(axis,normal));
`;

// The outside drawing is already balanced against the bright sky.
// In a room resolve the first few centimetres as a wave. Use rest
// coordinates so that the part stays registered when she tilts her head.
// Both the colour and the self-shadow pass see this same lift.
const rootWave = (phone: boolean) => `
  uniform float uHairField;
  vec3 combOffset(vec3 p) {
    vec3 q = p-vec3(0.,1.58914,.04345);
    float x = q.x;
    float width = 1.-smoothstep(.049,.082,abs(x));
    float face = width*smoothstep(.023,.074,q.z);
    float start = .065-4.9*x*x;
    float fromRoot = q.y-start;
    float open = smoothstep(-.002,.009,fromRoot);
    float split = x-.005-.011*(1.-smoothstep(.048,.088,q.z));
    float full = (1.-smoothstep(.011,.064,abs(split)))*smoothstep(.041,.078,q.z);
    float lift = smoothstep(-.006,.016,fromRoot)*(1.-smoothstep(.022,.058,fromRoot));
    float crest = smoothstep(.001,.022,fromRoot)*(1.-smoothstep(.033,.065,fromRoot));
    float roll = (.72+.28*smoothstep(.003,.022,abs(split))) * (1.-.62*smoothstep(.0,.022,x));
    // Bring both edges of the lower layer together near the part.
    float meet = .0011*split*inversesqrt(.00000038+split*split)
               * (1.-smoothstep(.001,.006,abs(split)));
    vec3 d = vec3((.0125-meet)*full*open, .009*lift*roll, .009*crest*roll);
    d *= face * smoothstep(.031,.046,q.y);
    // The lenses tilt back. Flatten only underneath the rims and let
    // the hair spring up at their sides and behind the frame.
    float lens = smoothstep(.043,.061,q.z)*(1.-smoothstep(.056,.071,abs(x)));
    float press = q.y+d.y+.245*(q.z+d.z)+2.5*x*x-.133;
    d.y -= lens*max(0.,press)*.84;
    ${phone ? `
    // The few long spans behind the lenses can form a pointed loop.
    // Tuck just their tips into the curved surface behind the frame.
    float top = smoothstep(-.023,-.003,q.z)*(1.-smoothstep(.028,.055,q.z));
    float high = q.y + 2.4*x*x - .122;
    d.y -= .94*width*top*max(0.,high)*smoothstep(.103,.119,q.y);` : ""}
    return d;
  }
`;

// Redirect the short down with the same fan. A few have turned back
// along the hairline. The others climb first, then bend out to the side.
export const combFine = `
  vec3 combT = aT.xyz;
  if (uHairField>.5 && aQ.y>.5 && aQ.x>.09) {
    float u = aC.a;
    float t = fract(aQ.x*43.27), b = fract(aQ.x*13.53);
    float x = floor(aQ.y/32768.)/3900.-.064;
    float y = mod(floor(aQ.y/128.),256.)/3900.+1.621;
    float z = mod(aQ.y,128.)/2500.+.092;
    float side = sign(x-.017+.002*(t-.5));
    float len = (.016+.027*t)*(1.-.68*smoothstep(.022,.060,abs(x)));
    vec3 up = vec3(side*(.17+.28*b)+.14*sin(370.*x),1.,.45);
    vec3 outwards = vec3(side*(.45+.32*b),-.36,-.53-.26*b-abs(x)*8.);
    combT = normalize(up+2.*u*outwards);
    vec3 root = vec3(x,y,z);
    transformed = root + len*u*(up+u*outwards)-combOffset(position);
  }
`;

// A small fall on the other shoulder shares the motion of the existing front
// guides. Sample their displacement at the matching point on their own side,
// so head rotation cannot lever this fall out across the opposite arm.
export function shoulderFall(chest: THREE.Matrix4, guides: number[], steps: number, eye: number, field?: Field, phone = false) {
  // All shoulder guides are past the body palette. The same code also
  // runs on the body and clothing in the shared depth pass.
  const front = guides.map(i => `guide == ${i}`).join(" || ") || "false";
  return {
    key: ":shoulder:" + front,
    uniforms: { uBlouse: { value: chest }, uHairField: field ? fieldOf(field).uFieldSix : { value: 0 } },
    vert: "uniform mat4 uBlouse;" + rootWave(phone),
    posed: `      {
        if (uHairField>.5 && skinIndex.x<.5 && position.y>1.62 && position.z>${phone ? ".020" : ".065"}) {
          transformed += mat3(skinMatrix)*combOffset(position);
        }
        int guide = int((skinIndex.x-1.)/${steps}.);
        if (skinIndex.x>.5 && (${front})) {
          float down = ${eye.toFixed(5)} - position.y;
          float mixBody = smoothstep(.031,.164,down);
          mat4 chest = bindMatrixInverse*uBlouse;
          mat4 frame = mixBody*chest + (1.-mixBody)*bindMatrixInverse*getBoneMatrix(0.);
          vec4 across = vec4(-abs(position.x),position.yz,1.);
          vec3 travel = ((skinMatrix-frame)*across).xyz * mat3(chest);
          // The wind can pick up the ends and sweep them sideways. Cloth
          // holds the inner lengths closer. Limit inward travel in chest
          // coordinates, continuously, including when she turns to run.
          float lift = smoothstep(.087,.33,down);
          vec3 limit = mix(vec3(.013,.014,.006),vec3(.066,.080,.012),lift);
          limit.z += .074*smoothstep(-.002,.036,travel.z);
          vec3 q = travel/limit;
          travel *= inversesqrt(1.+q*q);
          if (position.x>0.) travel *= mix(.23,.52,lift);
          transformed = (frame*vec4(position,1.)).xyz + mat3(chest)*travel;
        }
      }`,
  };
}

// Stream pairs of vertices directly into the attribute buffers. A desktop
// head has over 400,000 such vertices. Keeping these as JS lists as well
// as typed arrays held several complete heads in memory during the build.
export class FibreBuffer {
  private p: Float32Array;
  private n: Float32Array;
  private t: Float32Array;
  private c: Float32Array;
  private q: Float32Array;
  private bones: Uint16Array;
  private weights: Float32Array;
  private lines: { first: number; end: number; order: number }[] = [];
  count = 0;

  constructor(capacity: number) {
    this.p = new Float32Array(3*capacity);
    this.n = new Float32Array(3*capacity);
    this.q = new Float32Array(3*capacity);
    this.t = new Float32Array(4*capacity);
    this.c = new Float32Array(4*capacity);
    this.bones = new Uint16Array(4*capacity);
    this.weights = new Float32Array(4*capacity);
  }

  begin(points: number, order: number) {
    const end = this.count + 2*points;
    if (end*3 > this.p.length) {
      // The starting capacities are estimates. Allow different root
      // counts and lengths without truncating the last few hairs.
      const size = Math.max(end, Math.ceil(this.p.length/2));
      const grow = (a: Float32Array, k: number) => {
        const b = new Float32Array(size*k);
        b.set(a);
        return b;
      };
      this.p = grow(this.p,3); this.n = grow(this.n,3); this.q = grow(this.q,3);
      this.t = grow(this.t,4); this.c = grow(this.c,4);
      this.weights = grow(this.weights,4);
      const b = new Uint16Array(size*4);
      b.set(this.bones);
      this.bones = b;
    }
    this.lines.push({ first:this.count, end, order:Math.fround(order) });
  }

  point(pos: THREE.Vector3, normal: THREE.Vector3, tangent: THREE.Vector3,
        width: number, rgb: number[], u: number, thickness: number, shade: number,
        bones: number[], weights: number[]) {
    const { p,n,t,c,q } = this, order = this.lines[this.lines.length-1].order;
    for (let side=-1;side<=1;side+=2) {
      const i = this.count++, a = 3*i, b = 4*i;
      p[a] = pos.x; p[a+1] = pos.y; p[a+2] = pos.z;
      n[a] = normal.x; n[a+1] = normal.y; n[a+2] = normal.z;
      t[b] = tangent.x; t[b+1] = tangent.y; t[b+2] = tangent.z; t[b+3] = side*width;
      c[b] = rgb[0]; c[b+1] = rgb[1]; c[b+2] = rgb[2]; c[b+3] = u;
      q[a] = order; q[a+1] = thickness; q[a+2] = shade;
      for (let j=0;j<4;j++) {
        this.bones[b+j] = bones[j];
        this.weights[b+j] = weights[j];
      }
    }
  }

  geometry(wide: number, fine = false) {
    const g = new THREE.BufferGeometry();
    const attribute = (name: string, a: Float32Array | Uint16Array, k: number) =>
      g.setAttribute(name,new THREE.BufferAttribute(a.subarray(0,k*this.count),k));
    attribute("position",this.p,3);
    attribute("normal",this.n,3);
    attribute("aT",this.t,4);
    attribute("aC",this.c,4);
    attribute("aQ",this.q,3);
    attribute("skinIndex",this.bones,4);
    attribute("skinWeight",this.weights,4);
    // Write the triangles once, in the order lessHair uses with distance.
    const Index = this.count > 65535 ? Uint32Array : Uint16Array;
    const x = new Index(3*this.count-6*this.lines.length);
    let at = 0;
    for (const { first,end } of this.lines.sort((a,b) => a.order-b.order)) {
      for (let i=first+2;i<end;i+=2) {
        x[at++] = i-2; x[at++] = i-1; x[at++] = i;
        x[at++] = i-1; x[at++] = i+1; x[at++] = i;
      }
    }
    g.setIndex(new THREE.BufferAttribute(x,1));
    g.userData.hairs = { n:x.length, wide, fine };
    return g;
  }
}
