// Slate Cove. Loose things made before shaded() so even a leaf under a crag gets its share of the shade.
import * as THREE from "three";
import { COVE_DOORS, COVE_TRAILS, RING_GABLE as G, RING_STAIRS as S, RING_STONES, RING_WALLS, STONE_RING as R, ringWallPoint } from "../../world/slateCovePlan";
import { type Kit, type Piece, type RGB, type V3, rng } from "../kit";
import { MORE } from "../more";
import { hex, mul } from "../street";

const Y = 0.1;
const cedar = hex("#ad8156"), grey = hex("#978370"), iron = hex("#494437");

// The first three steps have replacement timber treads. The rail follows the actual rise,
// out at the east stringer, so there's no new step in the game's walking surface.
function stair(k: Kit) {
  const d = (S.foot - S.top) / S.treads, rise = S.rise / S.treads;
  k.at(S.x, Y, S.foot, 0, () => {
    for (let i = 0; i < 3; i++) {
      const h = (i + 1) * rise, z = -i * d;
      k.box("wood", 0, h - .047, z - d / 2 + .033, 3.32, .066, d + .043,
        { tint: mul(cedar, [1.12, .91, 1][i]), bevel: .009 });
      for (const x of [-1.34, 0, 1.34]) for (const a of [.035, .226]) {
        k.lathe("steel", x, h + .019, z - a, [[.014, 0], [.011, .004], [0, .005]], 6, { tint: iron, noCast: true });
      }
    }
    const x = S.half - .135;
    for (let i = 0; i <= 4; i++) {
      const t = 4.5 * i, z = -t * d;
      k.box("wood", x, t * rise - .07, z, .105, 1.092, .105, { bevel: .009, tint: grey });
      k.box("steel", x, t * rise + .20, z, .117, .083, .117, { tint: iron });
      k.box("steel", x + .091, t * rise + .209, z, .09, .065, .065, { tint: iron });
    }
    const at = (t: number): V3 => [x, 1.062 + rise * t, -d * t];
    k.tube("wood", [at(-.68), at(-.65), at(18.65), at(18.68)], t => t === 0 || t === 1 ? .001 : .061, 10,
      { tint: mul(cedar, 1.23), rot: true });
  });
}

// A pair of trestles, salt-grey feet, rubbed seat and round coach bolts.
function* seat(k: Kit) {
  const at = (fn: () => void) => k.at(-117.5, Y, -45.5, -3 * Math.PI / 4, fn);
  at(() => {
    for (const side of [-.68, .68]) {
      for (const z of [-.18, .18]) k.box("wood", side, -.05, z, .097, .416, .1, { tint: grey, bevel: .008 });
      k.box("wood", side, .326, 0, .11, .083, .525, { tint: grey, bevel: .007, skip: "" });
      k.tube("steel", [[side, .34, -.19], [side, .412, -.273], [side, .91, -.377]], .041, 6, { tint: iron });
    }
    k.box("wood", 0, .218, -.18, 1.31, .092, .064, { tint: mul(grey, .72), skip: "" });
  });
  yield;
  at(() => {
    for (let i = 0; i < 4; i++) {
      const z = .183 - i * .122;
      k.box("wood", 0, .406, z, 1.83, .052, .111, { tint: mul(cedar, .98 + i * .073), bevel: .007, skip: "" });
      for (const x of [-.68, .68]) k.lathe("steel", x, .458, z, [[.013, 0], [.01, .005], [0, .006]], 6, { tint: iron, noCast: true });
    }
  });
  yield;
  at(() => {
    for (let i = 0; i < 3; i++) {
      const z = -.252 - i * .029, y = .538 + i * .136;
      k.box("wood", 0, y, z, 1.82, .12, .041, { tint: mul(cedar, 1.14 - i * .11), bevel: .008, skip: "" });
      for (const x of [-.68, .68]) k.tube("steel", [[x,y+.06,z+.02], [x,y+.06,z+.026], [x,y+.06,z+.029]],
        t => t === 1 ? .001 : .014, 7, { tint: iron, noCast: true });
    }
  });
}

MORE.coveNotice = { surf: "plain", bump: 0, env: .15, more: { key: "coveNotice" } };

function notice(k: Kit) {
  k.at(-118.55, Y, -50.08, 1.04, () => {
    k.box("wood", 0, -.052, 0, .105, 1.31, .102, { tint: grey, bevel: .009 });
    k.box("wood", 0, .83, .072, .98, .397, .057, { tint: grey, bevel: .012, skip: "" });
    k.rect("coveNotice", [-.47, .848, .102], [.94, 0, 0], [0, .36, 0], { pic: [0, 0, 1, 1], noCast: true });
  });
}

// Printed here, since the town's sign sheet is already finished when the cove is fetched.
export function* paintCove(mats: (name: string) => THREE.Material) {
  if (typeof document === "undefined") return;
  yield* sheet(mats);
  yield;
  const c = document.createElement("canvas");
  c.width = 752; c.height = 288;
  const g = c.getContext("2d")!, r = rng(527);
  yield;
  g.fillStyle = "#183d36"; g.fillRect(0, 0, 752, 288);
  g.fillStyle = g.strokeStyle = "#fff1cd"; g.lineWidth = 5;
  g.beginPath(); g.roundRect(15, 15, 722, 258, 22); g.stroke();
  g.font = "bold 84px Georgia, serif"; g.textAlign = "center";
  g.fillText("Please do not", 376, 120, 647);
  g.fillText("climb the stones", 376, 219, 665);
  for (const x of [36, 716]) {
    g.fillStyle = "#131f1b"; g.beginPath(); g.arc(x, 146, 10, 0, 6.29); g.fill();
    g.fillStyle = "#a7977b"; g.beginPath(); g.arc(x, 142, 8, 0, 6.29); g.fill();
  }
  g.fillStyle = "#dfd6b523";
  for (let i = 0; i < 460; i++) g.fillRect(r()*752, r()*288, 1+r()*16, r()*2);
  const m = mats("coveNotice") as THREE.MeshStandardMaterial, map = new THREE.CanvasTexture(c);
  map.anisotropy = 4;
  m.map = map;
  m.addEventListener("dispose", () => map.dispose());
  yield;
}

// Distance to the walked line and distance to the edge of the tread. The last bend is the
// continuation inside the gate drawn by coveKit. Keep the whole approach to either cave clear.
const walks = COVE_TRAILS.map((line, i) => i !== 2 ? line : [...line, [-123.4,-48.2], [-126,-48.9], [S.x,S.foot]]);
function path(x: number, z: number, edge = false) {
  let nearest = Infinity;
  for (let i = 0; i < walks.length; i++) {
    const walk = walks[i];
    for (let j = 1; j < walk.length; j++) {
      const px = x - walk[j-1][0], pz = z - walk[j-1][1];
      const u = walk[j][0] - walk[j-1][0], v = walk[j][1] - walk[j-1][1];
      const f = Math.max(0, Math.min(1, (px*u+pz*v)/(u*u+v*v)));
      const d = Math.sqrt((px-u*f)**2 + (pz-v*f)**2);
      nearest = Math.min(nearest, edge ? d - (i === 2 ? .77 : 1.04) : d);
    }
  }
  return nearest;
}

function clear(x: number, z: number, reach: number) {
  if (path(x, z) < 1.3 + reach) return false;
  for (const door of Object.values(COVE_DOORS)) if (Math.hypot(x - door.x, z - door.z) < 2.4 + reach) return false;
  return Math.hypot(x - R.x, z - R.z) > R.radius + reach;
}

// The same two surfaces continue across the seams in the trail. The two unused texture
// coordinates carry the wear and shelter at each vertex. The texture itself is in metres.
MORE.coveTurf = {
  surf: "grass", special: "ground", env: .12, bump: .54,
  more: {
    key: "coveTurf",
    head: "varying vec2 vBed; uniform sampler2D uShingle;",
    edit(sh, look) {
      sh.uniforms.uShingle = { value: look.surfaces.soil.map };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vBed;")
        .replace("#include <uv_vertex>", `#include <uv_vertex>
          vBed = uv;
          vMapUv = position.xz / ${look.surfaces.grass.s.toFixed(2)};
          vNormalMapUv = vMapUv;`);
    },
    alb: `{
      vec2 p = vW.xz;
      float patchy = mn(p*.87+4.)*.52 + mn(p*2.7)*.30 + mn(p*6.9)*.18;
      float tuft = mn(p*9.1) * .55 + mn(p*22.) * .45;
      float grain = mn(p*57.);
      float dry = smoothstep(.40,.72,patchy + .24*(tuft-.5) - .21*vBed.y);
      vec3 grass = alb * mix(vec3(.55,.78,.62),vec3(1.59,1.14,1.18),dry);
      float moss = smoothstep(.50,.75,.49*vBed.y+.64*(1.-patchy)+.33*(tuft-.5));
      grass = mix(grass,vec3(.084,.119,.025)*(.44+.68*tuft+.69*grain),moss*.87);
      float rim = (patchy-.5)*.81 + (tuft-.5)*.65 + (grain-.5)*.24 + (gH-.47)*.18;
      float dust = 1.-smoothstep(-.28,.30,vBed.x + rim);
      vec3 grit = texture2D(uShingle,p/1.5).rgb;
      vec3 earth = grit * grit * mix(vec3(.53,.48,.36),vec3(1.46,1.44,1.31),smoothstep(.41,1.,dust)*(.72+.47*tuft));
      alb = mix(grass, earth, dust) * (.79 + .38 * mac) * (1.-.42*vBed.y);
      gH += .17 * (tuft + grain - 1.) - .28 * dust;
    }`
  }
};

function* turf(k: Kit) {
  let n = 0;
  for (const p of k.pieces) {
    // Only the three long strips of shingle. The short, dark cave floors keep their own surface.
    if (p.mat !== "grass" && !(p.mat === "soil" && (p.wide ?? 0) > 3)) continue;
    p.mat = "coveTurf";
    p.o.tint = [1,1,1];
    for (let i = 0; i < p.pos.length / 3; i++) {
      const x = p.pos[i*3], z = p.pos[i*3+2], d = Math.hypot(x-R.x, z-R.z);
      let wear = Math.min(path(x,z,true), Math.hypot((x-S.x)*.58,z-S.foot) - 1.17,
        Math.hypot(x+117.83,z+45.89) - .79);
      for (const s of RING_STONES) wear = Math.min(wear, Math.hypot(x-s.x,z-s.z) - .35 - s.w*.54);
      const wall = Math.min(Math.abs(d-R.radius), Math.hypot(Math.abs(x-S.x)-S.half-.18,
        Math.max(0,z-S.foot,S.back-z)));
      p.uv[i*2] = wear;
      p.uv[i*2+1] = Math.max(0, 1 - wall*.83);
      if (++n % 300 === 0) yield;
    }
  }
}

// Encrusting lichens. Use the same rock program so the patches follow the tilt and all
// the small fractures without a second skin above the stone, even up close.
function lichen() {
  const slate = MORE.slaterock.more!;
  if (slate.key === "slaterock-lichen") return;
  slate.key = "slaterock-lichen";
  slate.alb += `{
    float north = -inverseTransformDirection(normalize(vNormal),viewMatrix).z;
    if (north > .12 && distance(vW.xz,vec2(-126.22,-50.23)) < 8.3) {
      float crust = rn(vW*5.2)*.49 + rn(vW*13.7)*.29 + rn(vW*38.1)*.15 + rn(vW*97.)*.07;
      float island = smoothstep(.14,.66,north)*smoothstep(.55,.62,crust);
      float rust = smoothstep(.53,.69,rn(vW*2.38+27.)+.18*(crust-.5));
      vec3 fleck = mix(vec3(.27,.327,.20),vec3(.54,.194,.033),rust);
      float rim = 1.-smoothstep(.60,.637,crust);
      alb = mix(alb,fleck*(.53+.51*rim+.67*rn(vW*74.)),island*.94);
      rH += .0031*island;
    }
  }`;
}

// Thin, split flakes of blue slate, in small fans on the outside of the wall and on the verges.
function* flakes(k: Kit, phone: boolean) {
  const r = rng(4543);
  for (let j = 0; j < (phone ? 78 : 148); j++) {
    const a = 6.28*r(), dist = 7.59+r()*1.42;
    const cx = j%2 ? R.x + dist*Math.cos(a) : -139+25*r(), cz = j%2 ? R.z + dist*Math.sin(a) : -67+23*r();
    for (let i = 0; i < 4; i++) {
      const x = cx + r()*.67, z = cz + r()*.67, w = (.07+r()*.18)*(i ? .59 : 1), d = w*(.45+r()*.35);
      if (!clear(x,z,w) || z > -43.33 || x > -112.7) continue;
      k.at(x,Y-.023,z,a+r()*1.4, () => {
        const h = .033 + w*.09, b = .011*r();
        const top: V3[] = [[-w*.56,h,d*.08], [-w*.31,h,d*.56], [w*.45,h+b,d*.39],
          [w*.56,h+b,-d*.29], [-w*.11,h,-d*.54]];
        const bottom = top.map(([u,,v]):V3 => [u*1.04,0,v*1.12]);
        const t = .54 + r()*.76, tint: RGB = [t*.94,t,t*1.03];
        k.grid("slatecut", [[...bottom,bottom[0]], [...top,top[0]]], { tint, noCast: true });
        k.grid("slatecut", [[top[1],top[2]],[top[4],top[3]]], { tint, noCast: true });
        k.grid("slatecut", [[top[0],top[1]],[top[4],top[4]]], { tint, noCast: true });
      });
    }
    if (j % 9 === 8) yield;
  }
}

// A little sheet of our own. Each cell is one spray, with the stalk at bottom centre.
// Bend and cross the sprays in space, rather than turning them to face the camera.
const SEDGE = 0, STRAW = 1, SEED = 2, CLOVER = 3;
const BAY = 4, ROSE = 5, CRIMSON = 6, SCARLET = 7, ROD = 8, ASTER = 9, LILAC = 10, FERN = 11, VINE = 12;
MORE.coveLeaf = {
  surf: "plain", two: true, rough: 1.24, env: .14, bump: 0,
  more: {
    key: "coveLeaf",
    // At a distance many blades fall into one texel. Divide the colour by the area
    // they actually occupy so that transparent black doesn't creep in from the margin.
    alb: `float leafCover = gTx.a;
      vec3 leaf = gTx.rgb / max(.24,leafCover);
      alb = leaf * leaf * .97;
      gTx.a = .84;`,
    edit(sh) {
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <alphatest_fragment>", "diffuseColor.a = leafCover;\n#include <alphatest_fragment>")
        // Both sides of a clump catch light from overhead.
        .replace("#include <normal_fragment_maps>", `
          vec3 skyward = mat3(viewMatrix)*vec3(0.,1.,0.);
          normal = normalize(normal + skyward*(.82-.62*dot(normal,skyward)));`);
    }
  }
};

function* sheet(mats: (name: string) => THREE.Material) {
  const page = document.createElement("canvas");
  page.width = page.height = 1024;
  const g = page.getContext("2d", { willReadFrequently:true })!;
  yield;
  for (let id = 0; id < 14; id++) {
    g.save();
    g.translate(128 + id%4*256, 251 + (id>>2)*256);
    g.beginPath(); g.rect(-124, -247, 248, 248); g.clip();
    drawSprig(g, id);
    g.restore();
    yield;
  }
  const m = mats("coveLeaf") as THREE.MeshStandardMaterial;
  const map = new THREE.CanvasTexture(page);
  map.premultiplyAlpha = true;
  map.anisotropy = 4;
  m.map = map;
  m.alphaTest = .27; // cut the shadows out too
  m.alphaToCoverage = true;
  m.addEventListener("dispose", () => map.dispose());
}

function drawSprig(g: CanvasRenderingContext2D, id: number) {
  const r = rng(7731 + id*719), pick = (p: string[]) => p[Math.floor(r()*p.length)];
  const line = (x: number,y: number,a: number,b: number,w: number,c: string) => {
    g.strokeStyle = c; g.lineWidth = w;
    g.beginPath(); g.moveTo(x,y); g.lineTo(a,b); g.stroke();
  };
  const oval = (x: number,y: number,w: number,h: number,a: number,c: string) => {
    g.fillStyle = c; g.beginPath(); g.ellipse(x,y,w,h,a,0,Math.PI*2); g.fill();
  };
  if (id <= SEED) {
    const green = ["#4c5622","#777b36","#596326","#a59b48","#c5b166"];
    const dry = ["#91824a","#d1b370","#93893e","#7c7432","#c59c5e"];
    for (let i = 0; i < (id === SEED ? 19 : 54); i++) {
      const x = (r()-.5)*119, dx = x*.67 + (r()-.4)*56;
      const h = (66+165*r())*(1-Math.abs(x)*.0053), w = (id === SEED ? 1.4 : 1.9)+r()*3;
      const tone = pick(id === SEDGE ? green : dry), tip = x+dx;
      g.beginPath(); g.moveTo(x-w,0);
      g.quadraticCurveTo(x+dx*.2-w,-.84*h,tip,-h);
      g.quadraticCurveTo(x+dx*.2+w,-.78*h,x+w,0); g.fillStyle = tone; g.fill();
      if (id === SEED && i%4 === 1) {
        line(x,0,x+dx*.58,-h,2.4,"#9f904b");
        for (let j = 0; j < 11; j++) oval(x+dx*.58+dx*.019*j,-h-j*3.6,2.6,7,
          (j%2 ? .4 : -.4) + dx*.009,pick(dry));
      }
    }
  } else if (id === CLOVER) {
    for (let i = 0; i < 13; i++) {
      const x = r()*171-86, y = -41-r()*164, a = r()*6.28, w = 9+13*r();
      line(0,0,x,y,2,"#5e6627");
      for (let j = 0; j < 3; j++) {
        const c = Math.cos(a+j*2.094), s = Math.sin(a+j*2.094);
        oval(x+c*w,y+s*w,w,w*.81,a+j*2.094,pick(["#64742b","#89903d","#475726","#647f29"]));
        line(x+c*w*.9-s*w*.42,y+s*w*.9+c*w*.42,x+c*w*.9+s*w*.42,y+s*w*.9-c*w*.42,2,"#c1c677a1");
      }
      if (i===11) for (let j=0; j<22; j++) oval(x+r()*25-12,y-r()*22,3,6,r()-.5,pick(["#ba9971","#d7c8a9","#f6e8cd"]));
    }
  }
  // The pale midrib continues into the petiole. Fold one side of the leaf into shade.
  function leaf(x: number, y: number, a: number, w: number, h: number, color: string) {
    g.save(); g.translate(x,y); g.rotate(a);
    g.fillStyle = color;
    g.beginPath(); g.moveTo(0,0);
    g.bezierCurveTo(-w*.68,-.32*h,-w*.74,-.62*h,0,-h);
    g.bezierCurveTo(w*.6,-.61*h,w*.71,-.28*h,0,0); g.fill();
    g.fillStyle = "#1820173d"; g.beginPath(); g.moveTo(0,0);
    g.bezierCurveTo(w*.6,-.61*h,w*.71,-.28*h,0,-h); g.fill();
    line(0,0,0,-h*.87,1.35,"#fff9aa6b"); g.restore();
  }
  if (id >= BAY && id <= SCARLET) {
    const rose = id === ROSE, berry = id === BAY;
    const red = ["#862b24","#ac3524","#b64b2b","#a42020","#e35d25","#812a24"];
    const green = ["#606728","#737634","#939249","#485321","#5b6b32","#788637"];
    // Loose canes, paired leaflets on Rosa rugosa. The waxy bayberry fruit sits down the stem.
    for (let j = -1; j <= 1; j++) {
      const dx = 45*j + r()*28-14, dy = -192 + Math.abs(j)*56 + r()*20;
      line(0,0,dx,dy,4.6,rose ? "#6e4428" : "#593729");
      const n = berry ? 9 : 6;
      for (let i=1; i<=n; i++) {
        const x = dx*i/n, y = dy*i/n;
        for (const s of [-1,1]) {
          const a = s*(.63+.92*r());
          if (rose) {
            line(x,y,x+Math.sin(a)*58,y-Math.cos(a)*58,2,"#75803a");
            for (let q = 1; q <= 5; q++) {
              const d = 13+q*8;
              leaf(x+Math.sin(a)*d,y-Math.cos(a)*d,a+(q === 5 ? 0 : q%2 ? 1 : -1),18,28,pick(green));
            }
          } else {
            const l = 28+r()*37;
            leaf(x,y,a,l*(berry ? .395 : .49),l,berry ? pick(green) : pick(red));
          }
        }
        if (berry && i%4 === 1) for (let q=0; q<6; q++)
          oval(x+16*r()-8,y+18*r()-9,4,4,0,pick(["#959486","#b3af95","#747766"]));
      }
      if (rose && j !== 1) for (let i=0; i<(j ? 1 : 2); i++) {
        const x = dx + (i ? 14 : -18), y = dy - (i ? 18 : 28);
        line(dx,dy,x,y,3,"#514f22");
        oval(x,y,10,9,.17,i ? "#a81e13" : "#bd3518");
        oval(x-2,y-2,7,6,.17,"#d44921"); oval(x-4,y-4,2,1.5,0,"#f89d66");
        for (let q=-1;q<2;q++) line(x,y-8,x+6*q,y-15+Math.abs(q)*3,3,"#452c1b");
      }
    }
  } else if (id === ROD || id === ASTER || id === LILAC) {
    for (let i = -1; i <= 1; i++) {
      const x = i*43+r()*28-14, y = -184+r()*38+Math.abs(i)*22;
      line(0,0,x,y,3.8,"#575621");
      for (let q=1; q<=9; q++) {
        leaf(x*q/11,y*q/11,(q%2 ? 1 : -1)*(.78+.46*r()),12+4*r(),66-3*q,pick(["#7c872a","#445421","#65702b"]));
      }
      if (id === ROD) {
        for (let j=0; j<8; j++) {
          const x1 = x*(1-j*.049), y1 = y+j*7.7, s = j%2 ? 1 : -1;
          const dx = (24+j*6)*s;
          line(x1,y1,x1+dx,y1-28,2.4,"#9d8126");
          for (let n=0; n<24; n++) {
            const t=r();
            oval(x1+dx*t+r()*12-6,y1-28*t-12*r(),2+r()*2,3.4,0,
              pick(["#ffc937","#d99711","#efad16","#ffdc4f","#fce07b"]));
          }
        }
      } else {
        for (let j=0; j<4; j++) {
          const a = x + r()*68-34, b=y+(j%2 ? -25 : 8)+r()*23, w = 7+r()*5;
          line(x*.8,y*.8,a,b,2.5,"#798037");
          for (let n=0; n<17; n++) {
            const t=n*2.4;
            oval(a+Math.sin(t)*w,b-Math.cos(t)*w*.77,2.8,w*.69,t,
              id===ASTER ? pick(["#aca3e5","#9f82d6","#c197eb"]) : pick(["#ebdaee","#d5c6e7","#fff4df"]));
          }
          oval(a,b,w*.61,w*.49,0,"#a35011"); oval(a,b-1,w*.5,w*.38,0,"#f8bc29");
        }
      }
    }
  } else if (id === FERN) {
    line(0,0,0,-231,4,"#acac53");
    for (let j=0; j<22; j++) {
      const h = 20+j*9.5, len = Math.sin(.99+j*.093)*(104-h*.18);
      for (const s of [-1,1]) {
        const x = s*len, y = -h-23;
        line(0,-h,x,y,2,"#739334");
        for (let q = 1; q <= 13; q++) {
          const f = q/13;
          oval(x*f,-h-23*f,3.8,12-7*f,s*(q%2 ? .72 : -.36), pick(["#65842b","#89a439","#55741d","#98a745"]));
        }
      }
    }
  } else if (id >= VINE) {
    const tones = id === VINE ? ["#95342b","#c0381b","#932226","#c94b22"] : ["#79622a","#ad5026","#894322","#a03123"];
    line(0,0,0,-94,4,"#743723");
    for (let i=-2; i<=2; i++) {
      const a=i*.818+r()*.13-.065, h=144-22*Math.abs(i);
      line(0,-94,Math.sin(a)*34,-94-Math.cos(a)*34,2.75,"#ae3723");
      leaf(Math.sin(a)*29,-94-Math.cos(a)*29,a,h*.43,h-28,pick(tones));
    }
  }
}

// Add the little grids straight into one Kit piece per patch, in world space.
// Building and discarding a separate set of arrays for every shoot stalled the
// walk in from town. Each patch has at most about 240 vertices.
class Sprigs {
  private patches = new Map<number, Piece>();
  constructor(readonly k: Kit) {}

  fan(id: number, x: number, y: number, z: number, a: number,
    width: number, height: number, lean: number, light: number, curved = false, cast = false) {
    // Only the blueberry crowns on the outer crags need to stay visible from afar.
    const fine = !cast || x > -140;
    const cell = Math.floor(x/4)*100 + Math.floor(z/4);
    const key = 4*cell + Number(cast)*2 + Number(fine);
    let p = this.patches.get(key);
    if (!p || p.pos.length >= 720) {
      p = { mat:"coveLeaf", pos:[], nor:[], uv:[], st:[], idx:[], w:width, h:Math.abs(height),
        o:{ cols:[], fine, noCast:!cast }, x:0, y:0, pw:0, ph:0 };
      this.k.pieces.push(p);
      this.patches.set(key,p);
    }

    const c = Math.cos(a), s = Math.sin(a), u = id%4*.25+.002, v = .754-(id>>2)*.25;
    const dx = c*width*.5, dz = -s*width*.5;
    const rows = curved ? 2 : 1;
    for (let i=0; i<=rows; i++) {
      const t = i/rows, d = lean*(curved ? (.46*t+.54*t*t) : t);
      const ox = x-s*d, oy = y+height*t, oz = z-c*d;
      // Normal from the chord between neighbouring rows of the bent stem.
      const slope = lean*(curved ? .73+.27*i : 1), len = Math.hypot(slope,height);
      const nx = s*height/len, ny = slope/len, nz = c*height/len;
      const g = light*(.43+.75*t), n = p.pos.length/3;
      p.pos.push(ox-dx,oy,oz-dz, ox+dx,oy,oz+dz);
      p.nor.push(nx,ny,nz, nx,ny,nz);
      p.uv.push(u,v+.244*t, u+.246,v+.244*t);
      p.st.push(0,t, 1,t);
      p.o.cols!.push(g,g,g, g,g,g);
      if (i<rows) p.idx.push(n,n+1,n+2, n+1,n+3,n+2);
    }
  }
}

// Fescue low on the open turf, long and full of seed under the wall. Keep the centre
// of the ring open. On the sheltered side the blades spring out of the masonry's foot.
function* grasses(sprigs: Sprigs, phone: boolean) {
  const r = rng(3377), fringe = rng(916);
  function tuft(x: number, z: number, h: number, seed: boolean) {
    const a = r()*6.28, tint = .68 + .41*r();
    for (let i = 0; i < (phone ? 2 : 3); i++) {
      const id = i === 2 && seed ? SEED : i === 1 && h < .16 && r()<.44 ? CLOVER : r()<.31 ? STRAW : SEDGE;
      const size = id === CLOVER ? .075 : id === SEED ? h*1.72 : h*(.76+r()*.52);
      sprigs.fan(id,x,Y-.019,z,a+2.18*i,h*(1.15+.68*r()),size,h*(.18+.48*r()),tint);
    }
    if (phone && seed) sprigs.fan(SEED,x,Y-.016,z,a+1,h,h*1.62,h*.44,tint);
    // Small shoots spring up around last year's stem. These soften the bare bottoms of the tufts.
    for (let j=0; j<(phone ? 1 : 4); j++) {
      const q = a+2.4*j, d = h*(.33+fringe()*.98), u = x+Math.sin(q)*d, v = z+Math.cos(q)*d;
      if (!clear(u,v,.17)) continue;
      sprigs.fan(fringe()<.76 ? SEDGE : STRAW,u,Y-.016,v,q,.19+fringe()*.104,.063+fringe()*h*.56,.08,tint*1.12);
    }
  }
  for (let i = 0; i < (phone ? 1570 : 3020); i++) {
    const x = -139.75 + r()*27.25, z = -67.7+r()*24.34;
    const h = .073 + .112*r()**2;
    if (clear(x,z,h*1.25) && !(x < -134 && z < -59 || z < -64.84 && Math.abs(x+121)<5)) {
      const near = path(x,z) < 2.12;
      if (near || Math.sin(x*2+z)*.16 + Math.sin(x-z*2.3)*.22 + r() > .38)
        tuft(x,z,h,near && r()<.18);
    }
    if (i%16 === 15) yield;
  }
  for (const arc of RING_WALLS) {
    const n = Math.ceil((arc.to-arc.from)*arc.radius*(phone ? 6 : 13));
    for (let i = 0; i < n; i++) {
      const a = arc.from+(i+r())/n*(arc.to-arc.from), q = ringWallPoint(arc,a);
      const h = (.14+.27*r())*(.78+.22*Math.sin(13*a)), d = .27 + r()*.53;
      const x = q.x+Math.cos(a)*d, z = q.z+Math.sin(a)*d;
      if (path(x,z) > 1.3+h*1.2 && z < -43.22) tuft(x,z,h,r()<.54);
      if (i%10 === 9) yield;
    }
  }
}

// The headland is coarser on phones. Find the actual top of the triangle under a root
// or a pair of feet on either mesh. Only test faces in the same piece as the point.
export function* ledges(k: Kit, at: [number, number][], wall = false) {
  const heights = at.map(() => Y);
  let work = 0, scanned = 0;
  for (const p of k.pieces) {
    if (++scanned%1024===0) yield;
    if (p.mat !== (wall ? "slatecut" : "slaterock") || p.o.noCast) continue;
    const q = p.pos;
    let x0=Infinity, x1=-Infinity, z0=Infinity, z1=-Infinity;
    for (let i=0; i<q.length; i+=3) {
      x0 = Math.min(x0,q[i]); x1 = Math.max(x1,q[i]);
      z0 = Math.min(z0,q[i+2]); z1 = Math.max(z1,q[i+2]);
    }
    work += q.length;
    for (let j=0; j<at.length; j++) {
      const [x,z] = at[j];
      if (x<x0 || x>x1 || z<z0 || z>z1) continue;
      for (let i=0; i<p.idx.length; i+=3) {
        const a=p.idx[i]*3, b=p.idx[i+1]*3, c=p.idx[i+2]*3;
        const u=q[b]-q[a], v=q[b+2]-q[a+2], s=q[c]-q[a], t=q[c+2]-q[a+2], det=u*t-v*s;
        if (Math.abs(det)<1e-8) continue;
        const l=((x-q[a])*t-(z-q[a+2])*s)/det, m=((z-q[a+2])*u-(x-q[a])*v)/det;
        if (l>=0 && m>=0 && l+m<=1) heights[j]=Math.max(heights[j],q[a+1]*(1-l-m)+q[b+1]*l+q[c+1]*m);
      }
      work += p.idx.length;
      if (work>6000) { work=0; yield; }
    }
    if (work>6000) { work=0; yield; }
  }
  return heights;
}

// Where the flowers come above the blades. The first clumps are also visited by bees.
export const asters = [[-117.95,-50.72,.59], [-113.51,-56.59,.66], [-123.9,-58.63,.57], [-130.75,-57.94,.53]];

function* border(sprigs: Sprigs, phone: boolean) {
  const k = sprigs.k;
  const r = rng(3911);
  // Upright flower stems in drifts, not beds. Keep the low points of the wall visible.
  for (const [cx,cz,h] of [...asters, [-118.86,-53.3,.57], [-114.18,-62.12,.69],
    [-116.86,-64.7,.65], [-125.43,-64.54,.48], [-128.57,-58.67,.66], [-134.78,-56.6,.68],
    [-137,-52,.49], [-135.51,-48.18,.54], [-131.61,-44.64,.51], [-119.83,-44.36,.62],
    [-115.1,-44.63,.44], [-113.1,-50.12,.76], [-113.27,-53.1,.56], [-117.85,-56.14,.47]]) {
    for (let j=0; j<(phone ? 15 : 30); j++) {
      const a = j*2.39996, d = j===0 ? 0 : r()**.65, x = cx+Math.cos(a)*d*.89, z = cz+Math.sin(a)*d*.66;
      const size = h*(1.09-.29*d)*(.67+.54*r()), w = size*(.41+.34*r());
      if (!clear(x,z,Math.max(w*.65,.31))) continue;
      // The boulders on the town side reach well inside the edge. Stems rooted behind
      // those boulders showed just their flowers sticking out of the faces.
      if (x > -113.54 && (z > -56.52 || z < -61.54)) continue;
      const id = !j ? ASTER : x-cx+r()*.67>.45 ? ROD : r()<.67 ? ASTER : LILAC;
      sprigs.fan(id,x,Y-.027,z,r()*6.28,w,j ? size : h,size*(.023+.32*d),.88+r()*.46,!phone);
      if (j%2 === 0) sprigs.fan(SEDGE,x,Y-.021,z,a,.37,size*.63,.12,.94);
    }
    yield;
  }

  // Polypody fronds arch out of the damp cracks on the two sides of each entrance.
  for (const door of Object.values(COVE_DOORS)) for (const s of [-1,1]) {
    const rot = door.dx ? Math.PI/2 : 0;
    for (let j=0; j<6; j++) {
      const u = s*(3.12+j*.255), d = -.17 + .51*r();
      const x = door.x + u*door.dz + d*door.dx, z = door.z - u*door.dx + d*door.dz;
      const h = .32+.31*r();
      for (let i=0; i<(phone ? 7 : 12); i++) {
        const a = 2.4*i+rot, rad = Math.sqrt(r());
        sprigs.fan(FERN,x,Y-.028,z,a,.12+r()*.13,h*(1.1-.63*rad),rad*h,.83+.51*r(),true);
      }
      yield;
    }
  }

  // Bayberry and rose along the low roadside stones and on the two shoulders of the entrance.
  // Several crowns of different ages share one rootstock.
  function bush(x: number, y: number, z: number, h: number, plant: number) {
    const n = phone ? 14 : 31;
    for (let i=0; i<n; i++) {
      const a=i*2.39996+r()*.63, d=Math.sqrt(r()), lean=h*d*.53;
      const u = x-Math.sin(a)*lean*.52, v = z-Math.cos(a)*lean*.52;
      const sprig = plant===ROSE && i%4===0 ? BAY : plant;
      sprigs.fan(sprig,u,y-h*.09,v,a,h*(.42+.28*r()),h*(.91+.42*r()-.58*d*d),lean,.77+.43*r(),!phone,true);
    }
  }
  for (const [x,z,h] of [[-114.4,-43.74,.81],[-116.3,-43.59,.66],[-118.55,-43.49,.77],
    [-120.4,-43.67,1.05],[-122.12,-43.6,.87],[-124.1,-43.52,.68],[-128.2,-43.56,.86],
    [-130.1,-43.58,1.15],[-133.5,-43.92,.86],[-134.94,-43.5,.75],[-137.82,-43.86,1.06],
    [-113.12,-45.22,.95],[-112.65,-47.19,.73],[-112.6,-51.84,.93],[-112.74,-54.5,1.04],
    [-112.93,-56.26,.84],[-112.92,-61.97,.94],[-112.57,-63.32,.68],[-113.08,-65.91,.73]]) {
    for (let j=0; j<3; j++) {
      const u=x+(j-1)*.48, v=z+.25*r(), size=h*(.68+.46*r());
      if (clear(u,v,size*.82)) bush(u,Y,v,size,j===1 || r()<.42 ? ROSE : BAY);
    }
    yield;
  }
  // Fire-red blueberry in the shelves of exposed slate, including the low outcrops.
  const ledge: [number,number][] = [[-138,-57.7],[-136.5,-60],[-136.7,-65.9],[-139.8,-58.9],
    [-138.6,-59.13],[-139.87,-55.2],[-140.3,-50.83],[-143.8,-54.2],[-144.66,-59.98],
    [-144.8,-66],[-146.79,-69.62],[-147.9,-61.45],[-148.57,-57.3],[-154.1,-58.8],
    [-135.47,-65.97],[-125.06,-66.43],[-124.34,-65.6],[-118.14,-65.8],[-117.62,-66.51]];
  const roots = yield* ledges(k,ledge);
  const neighbours = ledge.flatMap(([x,z],i) =>
    [-1,1].map((s): [number,number] => [x+s*.43, z+Math.cos(i)*s*.38]));
  const bases = yield* ledges(k,neighbours);
  for (let i=0; i<ledge.length; i++) {
    const [x,z] = ledge[i], size = .66+r()*.47;
    if (!clear(x,z,size*.88)) continue;
    bush(x,roots[i]-.07,z,size,i%3 ? CRIMSON : SCARLET);
    for (const j of [i*2,i*2+1]) {
      const [a,b]=neighbours[j];
      if (clear(a,b,.72) && Math.abs(roots[i]-bases[j])<.56)
        bush(a,bases[j]-.052,b,size*(.39+r()*.33),j%3 ? SCARLET : CRIMSON);
    }
    yield;
  }
}

// Virginia creeper clings to the east return and fans over the upper blocks on both
// faces. It starts to turn at the tips. Leave the slot in the arch completely open.
function* creeper(sprigs: Sprigs, phone: boolean) {
  const k = sprigs.k;
  const r = rng(8086);
  function runner(x: number, y: number, z: number, rot: number, route: [number,number][], width: number) {
    k.at(x,y,z,rot, () => {
      const cane = route.map(([a,b]): V3 => [a,b,.052+.021*r()]);
      k.tube("wood",cane,t => .023-.018*t,phone ? 4 : 6,{tint:hex("#603725"),noCast:true});
      for (let j=1; j<cane.length; j++) {
        const [u,v] = cane[j-1], dx=cane[j][0]-u, dy=cane[j][1]-v;
        const n = Math.ceil(Math.hypot(dx,dy)/(phone ? .071 : .044));
        for (let i=0; i<n; i++) {
          const t = (i+r())/n, side = i%2 ? 1 : -1;
          const size = (.22+.19*r())*(phone ? 1.12 : 1);
          const a = u+t*dx+side*r()*width, b = v+t*dy+.06*r();
          const leaf = b>3.1 && r()<.86 ? VINE : VINE+1;
          const root = k.place([a,b,.062+r()*.117]);
          sprigs.fan(leaf, ...root.p,root.rot+side*r()*.45,
            size, -size, -.07*r(), .87+.32*r(), !phone, true);
        }
      }
    });
  }
  const front = G.z+G.d/2, east = G.x+G.w/2;
  runner(east,Y,G.z,Math.PI/2,[[.02,0],[-.18,.92],[.13,1.52],[.08,2.38],[-.17,3.54],[.02,4.24],[-.18,5.51]],.23);
  yield;
  runner(east,Y,G.z,Math.PI/2,[[.08,2.38],[.28,3.03],[.15,3.88],[.33,4.87],[.2,5.48]],.13);
  yield;
  runner(G.x,Y,front,0,[[2.04,3.85],[1.68,4.28],[1.78,4.98],[1.43,5.26],[1.24,5.63]],.23);
  runner(G.x,Y,front,0,[[1.65,4.31],[1.22,4.57],[1.01,5.15],[.67,5.39]],.14);
  runner(G.x,Y,front,0,[[2.08,4.66],[1.89,5.29],[2.12,5.57]],.13);
  runner(G.x,Y,front,0,[[1.7,4.29],[1.16,4.21],[.91,3.98],[.77,3.76]],.088);
  yield;
  runner(G.x,Y,G.z-G.d/2,Math.PI,[[-2.06,1.66],[-1.42,2.1],[-1.52,3.12],[-.73,3.64],[-.87,4.18],[-1.4,5.3]],.3);
  yield;
  runner(G.x,Y,G.z-G.d/2,Math.PI,[[-.76,3.68],[-.03,4.12],[.78,3.99],[1.21,4.37],[1.49,4.98]],.18);
  yield;
  // A second runner picks its way up the exposed face of the stair wall.
  runner(S.x+S.half+.395,Y,-55.65,Math.PI/2,[[.75,.12],[.69,.55],[.35,.93],[.41,1.56],[.83,1.94],[.68,2.4],[1.12,2.96]],.21);
  runner(S.x+S.half+.395,Y,-55.65,Math.PI/2,[[.46,1.5],[.09,1.84],[-.51,2.06],[-.89,2.59]],.14);
  yield;
}

export function* coveGreen(k: Kit, phone: boolean) {
  lichen();
  yield* turf(k);
  yield* flakes(k, phone);
  const sprigs = new Sprigs(k);
  yield* grasses(sprigs, phone);
  yield* border(sprigs, phone);
  yield* creeper(sprigs, phone);
  stair(k);
  yield;
  yield* seat(k);
  yield;
  notice(k);
  yield;
}
