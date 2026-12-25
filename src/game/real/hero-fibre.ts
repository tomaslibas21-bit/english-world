// Four independent populations of hairs. Red is pigment variation, green is
// coverage and blue is a cuticle tilt seed. A single tapered path per hair keeps
// the small tier's construction cheap. No image to fetch or decode.
import * as THREE from "three";
import { random } from "./person";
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
  float threshold = ${short ? ".43" : ".32"} + .18*tip;
  float opacity = smoothstep(threshold-density,threshold+density,amount);
  opacity *= smoothstep(.001,.030,vMapUv.y - .018*fibre.b);
  ${long ? `
  // Broad locks start inside the parted hair. Let only the single strands
  // cross the skin of the forehead. Their density falls off over 10–18 mm.
  float y = vB.y-1.58914, z = vB.z-.04345;
  // The wide fibres follow the sweep behind the helix. The remaining
  // singles cross it and the temple without a solid dark edge.
  float helix = 1.-smoothstep(.76,1.04,length((vec2(z,y)-vec2(-.008,-.022))/vec2(.019,.032)));
  opacity *= 1.-helix*smoothstep(.058,.071,abs(vB.x));
  float angle = atan(abs(vB.x),z);
  float line = .065 - .020*smoothstep(.2,.87,angle)
                    - .040*smoothstep(.79,1.22,angle);
  float high = smoothstep(-.067,-.036,y) * smoothstep(-.014,.016,z);
  float starts = smoothstep(-.007,.014,y-line + (fibre.b-.5)*.021);
  opacity *= mix(1.,starts,high);
  ` : ""}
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

// A small fall on the other shoulder shares the motion of the existing front
// guides. Sample their displacement at the matching point on their own side,
// so head rotation cannot lever this fall out across the opposite arm.
export function shoulderFall(chest: THREE.Matrix4, guides: number[], steps: number, eye: number) {
  // All shoulder guides are past the body palette. The same code also
  // runs on the body and clothing in the shared depth pass.
  const front = guides.map(i => `guide == ${i}`).join(" || ") || "false";
  return {
    key: ":shoulder:" + front,
    uniforms: { uBlouse: { value: chest } },
    vert: "uniform mat4 uBlouse;",
    posed: `      {
        int guide = int((skinIndex.x-1.)/${steps}.);
        if (position.x>.015 && skinIndex.x>.5 && (${front})) {
          float down = ${eye.toFixed(5)} - position.y;
          float mixBody = smoothstep(.032,.184,down);
          vec4 across = vec4(-position.x,position.yz,1.);
          mat4 frame = bindMatrixInverse * (getBoneMatrix(0.)*(1.-mixBody)+uBlouse*mixBody);
          vec3 travel = ((skinMatrix-frame)*across).xyz;
          transformed = (frame*vec4(position,1.)).xyz
             + travel*mix(.21,.43,smoothstep(.15,.32,down));
        }
      }`,
  };
}
