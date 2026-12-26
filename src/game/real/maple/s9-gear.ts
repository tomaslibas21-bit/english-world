import * as THREE from "three";
import { Kit, type V3 } from "../kit";
import { materials, type Look } from "../materials";
import { hex, mul } from "../street";
import { groundY } from "../town/ground";
import { trap } from "./s4-boatyard";
import { liveries } from "./s9-moorings";

const oak = hex("#926949"), salt = hex("#f3ebd7"), iron = hex("#414340"), cord = hex("#cebb94");

// All the soft contact shadows in one pass, following the two slopes of
// the sand in town/ground. groundY steps up onto the terrace at the traps.
class Gear extends Kit {
  private points: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];

  contact(x: number, z: number, rx: number, rz: number, strength: number) {
    const n = 10, start = this.points.length / 3;
    const point = (a: number, r: number, alpha: number) => {
      const [u,,v] = this.place([x + rx*r*Math.cos(a), 0, z - rz*r*Math.sin(a)]).p;
      const y = (v + 68.5) * (v < -68.5 ? .05/2.1 : .03/2.2);
      this.points.push(u, y + .003, v);
      this.colors.push(.014, .012, .018, alpha);
    };
    point(0, 0, strength);
    for (const r of [.54, 1]) for (let i=0; i<n; i++) point(i*2*Math.PI/n, r, r===1 ? 0 : strength*.68);
    for (let i=0; i<n; i++) {
      const a = start + 1 + i, b = start + 1 + (i+1)%n;
      this.indices.push(start,a,b, a,a+n,b, b,a+n,b+n);
    }
  }

  shadows() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.points, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.colors, 4));
    g.setIndex(this.indices);
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const shade = new THREE.Mesh(g, m);
    shade.name = "real-contact";
    shade.renderOrder = -1;
    return shade;
  }
}

// The dining terraces start at -68.6. Nest the traps against the slats
// on the sand, out of the way of the tables and the walk to the pier.
function pots(k: Gear, x: number, rows: number) {
  const z = -68.15, base = groundY(x, z) - .009;
  k.at(x, base, z, 0, () => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < rows-j; i++) {
      const u = (i - (rows-j-1)/2)*.97;
      if (!j) k.contact(u,0,.78,.453,.54);
      k.at(u, j*.43, 0, (i-j)*.027, () => trap(k, i+j));
    }
    // A coil of warp with the loose end run through the last trap.
    const u = rows*.485+.31, turns: V3[] = [];
    for (let i = 0; i <= 56; i++) {
      const a = i*Math.PI/7, r = .249 - i*.0009;
      turns.push([u-r*Math.cos(a), .027+i*.0028, r*Math.sin(a)]);
    }
    turns.push([u-.27,.17,.13], [u-.37,.21,.23], [u-.41,.17,.328], [u-.49,.026,.419]);
    k.contact(u,0,.359,.366,.54);
    k.tube("rope", turns, .021, 5, { tint: cord, lm: 2 });
  });
}

function crates(k: Gear) {
  const x = -21.4, z = -68.14;
  k.contact(x,z,.616,.444,.72);
  for (const [i, color] of ["#345c81", "#bf4731", "#447897"].entries()) {
    k.at(x + Math.sin(i*3.9)*.032, groundY(x,z)-.009+i*.306, z, .1 - i*.069, () => {
      const tint = hex(color), slat = { tint, lm: 3, skip: "" };
      k.box("trim", 0, 0, 0, .66,.04,.45, { tint: mul(tint,.55), lm: 2 });
      for (const s of [-1,1]) {
        for (const t of [-1,1]) k.box("trim", s*.326, 0, t*.214, .041,.3,.04, slat);
        for (let j = 0; j < 3; j++) {
          k.box("trim", 0, j*.097+.009, s*.24, .69,.079,.023, slat);
          k.box("trim", s*.344, j*.097+.009, 0, .022,.079,.47, slat);
        }
        k.box("trim", 0, .272, s*.24, .729,.034,.054, slat);
        k.box("trim", s*.344, .272, 0, .04,.034,.452, slat);
        k.box("trim", -.14, .108, s*.253, .224,.075,.005, { tint: salt, lm: 2 });
      }
    });
  }
}

// The rack stands on the stone cap in front of Harbor Kayaks. Six short
// bridles, each looped over its own peg and through the float's stick.
function rack(k: Gear) {
  k.at(-42.6, .53, -66.12, 0, () => {
    for (const s of [-1,1]) {
      k.box("wood", s*1.3, -.012, 0, .115,1.586,.117, { tint: oak, lm: 4, bevel: .009 });
      k.box("steel", s*1.3, 0, 0, .13,.135,.133, { tint: iron, lm: 2 });
      k.box("steel", s*1.3, 0, 0, .22,.022,.18, { tint: iron, lm: 2 });
    }
    k.box("wood", 0, 1.382, .094, 2.9,.127,.097, { tint: oak, lm: 4, skip:"", bevel:.009 });
    const paints = [...liveries.slice(0,4), ["#4a7bb7","#f6ecd9"], liveries[4]];
    paints.forEach(([a,b], i) => {
      const x = -1 + i*.4, y = 1.31 - (i%2)*.117;
      k.tube("steel", [[x,1.45,.136],[x,1.45,.244],[x,1.494,.251]], .016, 6, { tint: iron, lm: 1 });
      k.tube("rope", [[x-.023,y,.217],[x-.025,1.444,.215],[x,1.48,.21],[x+.026,1.444,.215],[x+.023,y,.217]], .012, 5, { tint: cord, lm: 1 });
      k.lathe("wood", x, y-.302, .217, [[.025,0],[.025,.333],[0,.334]], 7, { tint: salt, lm: 2 });
      k.lathe("trim", x, y-.753, .217, [[0,0],[.055,.009],[.123,.207],[.123,.27]], 10, { tint: hex(a), lm: 3 });
      k.lathe("trim", x, y-.483, .217, [[.123,0],[.123,.107]], 10, { tint: hex(b), lm: 3 });
      k.lathe("trim", x, y-.376, .217, [[.123,0],[.11,.046],[.025,.094]], 10, { tint: hex(a), lm: 3 });
    });
  });
}

// An inverted skiff. Each bolster runs from below the sloping sand up
// to the underside of the gunwale at that station. Bow to local +Z.
function skiff(k: Gear) {
  const x = -47.68, z = -69.42, rot = .44, blue = hex("#366481");
  const stations = [
    [-1.7,.462,.056], [-1.43,.566,.023], [-.99,.64,0], [0,.686,.015],
    [.65,.585,.033], [.99,.456,.06], [1.36,.259,.093], [1.71,.034,.125]
  ];
  k.at(x, groundY(x,z), z, rot, () => {
    k.contact(0,-.116,.963,2.211,.56);
    for (const [t,w,rise] of [stations[2], stations[5]]) {
      k.contact(0,t,w*1.63,.233,.68);
      k.box("wood", 0,-.061,t, 2*w+.193,.224+rise,.174, { tint: oak, lm: 3, bevel: .009 });
    }
    const row = (s: number, f: number, h: number, lap = 0): V3[] =>
      stations.map(([t,w,rise]) => [s*(w*f+lap), .163+rise+h, t*(1-h*.093)]);
    const profile = [[1,0],[1,.066],[.964,.193],[.88,.313],[.733,.422],[.519,.504],[.268,.558],[0,.581]];
    for (const s of [-1,1]) {
      const strip = (i: number, d = 0) => row(s, profile[i][0], profile[i][1], d);
      for (let i=1; i<profile.length; i++) {
        const lap = i===1 ? .024 : .012;
        k.grid("trim", [strip(i-1,lap),strip(i)], { tint: i===1 ? salt : mul(blue,.89+i*.023), lm: 4, flip: s>0 });
        k.grid("drift", [strip(i-1),strip(i-1,lap)], { tint: i===1 ? salt : oak, lm: 2, flip: s>0 });
      }
      k.grid("trim", [strip(0),strip(7)], { tint: mul(blue,.41), lm: 2, flip: s<0 });
      for (const end of [0, stations.length-1]) {
        const outline = profile.map((_,i) => strip(i)[end]);
        k.grid("wood", [outline,outline.map(([,y,t]): V3 => [0,y,t])], { tint: oak, lm: 3, flip: (s>0) === (end===0) });
      }
    }
    for (const s of [-1,1]) k.grid("trim", [row(s,0,.574,.035),row(s,0,.639,.035)], { tint: salt, lm: 3, flip:s>0 });
    k.grid("wood", [row(-1,0,.639,.035),row(1,0,.639,.035)], { tint: salt, lm: 3 });
  });
}

// Broad arms, a fan of seven sawn boards and a low sloping seat.
function chair(k: Gear, x: number, z: number, rot: number, paint: string) {
  const c = hex(paint);
  k.at(x,groundY(x,z),z,rot,()=>{
    k.contact(0,0,.683,.623,.5);
    const rail = (u: number, y: number, v: number, w: number, h: number, d: number) =>
      k.box("trim",u,y,v,w,h,d,{ tint:c, lm:3, skip:"" });
    for (const s of [-1,1]) {
      for (const v of [-.268,.273]) k.contact(s*.332,v,.162,.179,.69);
      rail(s*.332,-.036,-.268,.062,.625,.086);
      rail(s*.332,-.036,.273,.062,.625,.086);
      rail(s*.343,.586,.014,.134,.043,.746);
      rail(s*.301,.252,.004,.046,.075,.685);
    }
    for (let i=0; i<7; i++) rail(0,.325,-.26+i*.082,.603,.037,.074);
    rail(0,.274,.32,.72,.066,.059);
    rail(0,.564,.373,.676,.048,.069);
    for (let i=-3; i<=3; i++) {
      const h = 1.104-.018*i*i, w = .037;
      const end = (y: number): V3[] => {
        const u = i*(.08+.014*(y-.324)), v = .25+(y-.324)*.315;
        return [[u-w,y,v],[u+w,y,v],[u+w,y,v+.036],[u-w,y,v+.036]];
      };
      const a = end(.313), b = end(h);
      for (let j=0; j<4; j++) {
        const l = (j+1)%4;
        k.grid("trim", [[a[j],a[l]],[b[j],b[l]]], { tint:mul(c,.97+i*.02), lm:3, flip:true });
      }
      k.grid("trim",[[b[0],b[1]],[b[3],b[2]]],{ tint:c, lm:2, flip:true });
    }
  });
}

function beachSeats(k: Gear) {
  // Clear of the drying net, grass clumps, umbrellas and access steps.
  const pairs: [number,number,string,string][] = [
    [-70,-67.91,"#eab244","#476fa7"], [18,-67.4,"#ce594a","#f6ecd9"],
    [51.52,-68.11,"#318781","#e9ac37"], [88,-68.05,"#f6ecd9","#d15245"]
  ];
  for (const [x,z,a,b] of pairs) {
    chair(k,x-.625,x===18 ? -68.13 : z,.14,a);
    chair(k,x+.625,z+.04,-.16,b);
    const u = x===18 ? x-.14 : x;
    k.contact(u,z-.21,.386,.371,.74);
    k.lathe("wood",u,groundY(u,z-.21)-.029,z-.21,[[.206,0],[.181,.42],[.174,.443],[0,.443]],10,{ tint:oak, lm:3 });
  }
}

function driftwood(k: Gear) {
  for (const [x,z,yaw,l] of [[4,-68.38,.26,2.52],[62,-69.4,-.5,2],[-90,-68.22,.19,2.26]]) {
    k.at(x,groundY(x,z),z,yaw,()=>{
      k.contact(-.04,.05,l*.641,.329,.69);
      const bark = { tint: hex("#c6ae8f"), lm: 3 };
      k.tube("drift", [[-l*.5,.135,.048],[-l*.38,.156,.036],[-.16,.121,0],[.27,.108,0],
        [l*.42,.084,.09],[l*.5,.168,.073]], t=>.197-.107*t, 7, bark);
      k.tube("drift", [[.24,.146,0],[.29,.284,.064],[.54,.399,.18],[.72,.473,.226]], t=>.086-.053*t, 6, bark);
      k.tube("drift", [[-.45,.131,0],[-.54,.153,-.18],[-.816,.113,-.303]], t=>.069-.043*t, 5, bark);
      for (const [u,v,w,r] of [[-l*.5,.135,.048,.195],[l*.5,.168,.073,.089]]) {
        k.tube("wood",[[u,v,w],[u+Math.sign(u)*.007,v,w]],t=>r*(1-t),7,{ tint:oak, lm:1 });
      }
    });
  }
}

export function harborGear(look: Look) {
  const k = new Gear(), phone = look.tier === "phone";
  pots(k,-38.2,3);
  pots(k,-23.4,2);
  rack(k);
  crates(k);
  skiff(k);
  beachSeats(k);
  driftwood(k);
  const group = k.build(materials({ ...look, lightMap: null, open: true }),2048,12,phone,phone);
  group.add(k.shadows());
  group.name = "real-harbor-gear";
  return group;
}
