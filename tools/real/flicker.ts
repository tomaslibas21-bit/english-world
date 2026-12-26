// Same-facing triangles that can fight for one depth value. No browser, the same pieces as the light export.
// npx tsx tools/real/flicker.ts [es|en] [town|west|far|ROOM] [--json|--check|--list]  (no arguments: both games)
import { Vector3, Ray } from "three";
import type { Piece, V3 } from "../../src/game/real/kit";

const minArea = 1e-4; // 1 cm²
const step = 1 / (.08 * (2 ** 24 - 1)); // metres at unit depth
type Face = Pick<Piece, "mat" | "o" | "pos" | "idx"> & {bias?: number; write?: boolean; range?: number; time?: number; source?: number};
type Eye = (x: number, z: number) => number | undefined;
type Triangle = [Vector3, Vector3, Vector3];

// Clip the first triangle against the three edge planes of the other, perpendicular to its face.
// Work relative to one vertex when taking the area (the far country lies hundreds of metres away).
export function overlap(a: Triangle, b: Triangle, normal: Vector3) {
  let poly: Vector3[] = a;
  const edge = new Vector3(), v = new Vector3(), u = new Vector3();
  for (let i = 0; i < 3; i++) {
    const at = b[i], clipped: Vector3[] = [];
    edge.subVectors(b[(i + 1) % 3], at).cross(normal);
    let p = poly.at(-1)!, d = v.subVectors(p, at).dot(edge);
    for (const q of poly) {
      const t = v.subVectors(q, at).dot(edge);
      if ((d > 0) !== (t > 0)) clipped.push(p.clone().lerp(q, d / (d - t)));
      if (t <= 0) clipped.push(q);
      p = q; d = t;
    }
    if (clipped.length < 3) return;
    poly = clipped;
  }
  let area = 0;
  const centre = new Vector3();
  for (let i = 2; i < poly.length; i++) {
    const weight = v.subVectors(poly[i-1], poly[0]).cross(u.subVectors(poly[i], poly[0])).dot(normal) / 2;
    centre.addScaledVector(v.copy(poly[0]).add(poly[i-1]).add(poly[i]), weight / 3);
    area += weight;
  }
  if (area > minArea + 1e-12) return { area, centre: centre.divideScalar(area), poly };
}

interface Node {
  start: number; end: number;
  lo: V3; hi: V3;
  left?: Node; right?: Node;
}
const axes = [0, 1, 2];
const vec = (): Triangle => [new Vector3(), new Vector3(), new Vector3()];
const key = (p: Face) => [p.mat, p.o.tint ?? [1, 1, 1], p.o.lift, p.o.pic, p.o.cols, p.o.shade].join("/");
const writes = (p: Face) => p.write ?? !/^(pane|mark$|wire$|spoke$|vessel$)/.test(p.mat);
const bias = (p: Face) => p.bias ?? (p.mat === "mark" ? -3 : p.mat === "pane-years" ? -2 : 0);

export function scan(pieces: Face[], floor: Eye, range: number) {
  // One tree for both overlap and sight lines, across district boundaries. Keep even the
  // triangles smaller than a square centimetre as blockers. The town has over a million.
  const size = pieces.reduce((n, p) => n + p.idx.length/3, 0);
  const piece = new Uint32Array(size), index = new Uint32Array(size), order = new Uint32Array(size);
  const lo = axes.map(() => new Float64Array(size)), hi = axes.map(() => new Float64Array(size));
  const normal = axes.map(() => new Float64Array(size)), big = new Uint8Array(size);
  const A = vec(), B = vec(), n = new Vector3(), e = new Vector3();
  function read(i: number, t: Triangle) {
    const p = pieces[piece[i]], j = index[i];
    for (let k = 0; k < 3; k++) t[k].fromArray(p.pos, p.idx[j + k] * 3);
  }
  let count = 0;
  const keys = pieces.map(key), block = pieces.map(p => writes(p) && !p.o.sway && !/^(leafy|glass|glow)/.test(p.mat));
  pieces.forEach((p, id) => {
    if (p.o.gone) return;
    for (let j = 0; j < p.idx.length; j += 3) {
      const i = count;
      piece[i] = id; index[i] = j; order[i] = i;
      read(i, A);
      n.subVectors(A[1], A[0]).cross(e.subVectors(A[2], A[0]));
      const area = n.length()/2;
      if (!(area > 1e-12)) continue;
      big[i] = +(area > minArea);
      n.normalize();
      for (let k = 0; k < 3; k++) {
        const a = A[0].getComponent(k), b = A[1].getComponent(k), c = A[2].getComponent(k);
        lo[k][i] = Math.min(a,b,c); hi[k][i] = Math.max(a,b,c); normal[k][i] = n.getComponent(k);
      }
      count++;
    }
  });

  function tree(start: number, end: number): Node {
    const t: Node = { start, end, lo: [Infinity,Infinity,Infinity], hi: [-Infinity,-Infinity,-Infinity] };
    let axis = 0;
    for (const k of axes) {
      let a = Infinity, b = -Infinity;
      for (let s = start; s < end; s++) {
        const i = order[s];
        a = Math.min(a, lo[k][i]); b = Math.max(b, hi[k][i]);
      }
      t.lo[k] = a; t.hi[k] = b;
      if (b-a > t.hi[axis]-t.lo[axis]) axis = k;
    }
    if (end-start > 8) {
      const mid = t.lo[axis]+t.hi[axis];
      let m = start;
      for (let s = start; s < end; s++) {
        const i = order[s];
        if (lo[axis][i]+hi[axis][i] < mid) { order[s] = order[m]; order[m++] = i; }
      }
      if (m === start || m === end) m = (start+end) >> 1;
      t.left = tree(start, m); t.right = tree(m, end);
    }
    return t;
  }
  const root = tree(0, count);
  const ray = new Ray(), hit = new Vector3(), tri = vec(), inv = new Vector3();
  function blocked(t: Node, limit: number, a: number, b: number): boolean {
    let enter = 0, exit = limit;
    for (let k = 0; k < 3; k++) {
      const x = ray.origin.getComponent(k), r = inv.getComponent(k);
      const p = (t.lo[k]-x)*r, q = (t.hi[k]-x)*r;
      enter = Math.max(enter, Math.min(p,q)); exit = Math.min(exit, Math.max(p,q));
      if (enter > exit) return false;
    }
    if (t.left) return blocked(t.left, limit, a,b) || blocked(t.right!, limit, a,b);
    for (let s = t.start; s < t.end; s++) {
      const i = order[s];
      if (i === a || i === b || !block[piece[i]]) continue;
      read(i, tri);
      if (ray.intersectTriangle(...tri, false, hit) && hit.distanceToSquared(ray.origin) < limit*limit) return true;
    }
    return false;
  }

  const result: Pair[] = [];
  const rings = [.25,.5,.9,1.5,2.4,4,6,9,13,18,25,33,43,54,59,68,80,92,99];
  // From a walkable position, both faces must be in front of the eye and the nearer one
  // unobstructed. At a grazing angle a normal gap g costs g/cos(angle) along the ray.
  function visible(target: Vector3, gap: number, a: number, b: number) {
    const pa = pieces[piece[a]], pb = pieces[piece[b]];
    const max = Math.min(range, pa.range ?? Infinity, pb.range ?? Infinity, pa.o.fine || pb.o.fine ? 60 : Infinity);
    const min = Math.sqrt(gap / step), azimuth = Math.atan2(n.z, n.x);
    if (min > max) return;
    for (const radius of rings) {
      if (radius > max) break;
      if (radius + 1 < min && radius*radius + (Math.abs(target.y)+3)**2 < min*min) continue;
      for (let j = 0; j < 12; j++) {
        const angle = azimuth + j*Math.PI/6;
        const x = target.x + Math.cos(angle)*radius, z = target.z + Math.sin(angle)*radius, y = floor(x,z);
        if (y === undefined) continue;
        const eye = ray.origin.set(x,y+1.65,z), dir = ray.direction.subVectors(target,eye), d = dir.length();
        if (d > max || d < min) continue;
        dir.normalize();
        const cosine = -dir.dot(n);
        if (cosine <= .001 || gap > step*d*d*cosine) continue;
        inv.set(1/(dir.x || 1e-15), 1/(dir.y || 1e-15), 1/(dir.z || 1e-15));
        if (!blocked(root,d-.00001,a,b)) return { eye: eye.toArray(), d, cosine };
      }
    }
  }
  const eps = step*range*range;
  function compare(a: number, b: number) {
    if (!big[a] || !big[b] || piece[a] === piece[b]) return;
    for (let k = 0; k < 3; k++) if (lo[k][a] > hi[k][b]+eps || lo[k][b] > hi[k][a]+eps) return;
    if (normal[0][a]*normal[0][b]+normal[1][a]*normal[1][b]+normal[2][a]*normal[2][b] < 1-1e-9) return;
    if (keys[piece[a]] === keys[piece[b]]) return;
    n.set(normal[0][a],normal[1][a],normal[2][a]);
    read(a,A); read(b,B);
    const offset = e.subVectors(B[0],A[0]).dot(n), gap = Math.abs(offset);
    if (gap > eps) return;
    const u = pieces[piece[a]], v = pieces[piece[b]];
    if (u.o.sway && v.o.sway && (u.time !== undefined || v.time !== undefined)) return;
    // Blended sheets which leave depth untouched cannot fight each other. Within one
    // geometric step, a relative offset of at least two units still leaves a step clear.
    if (!writes(u) && !writes(v)) return;
    if (Math.abs(bias(u)-bias(v)) >= 2) return;
    const cut = overlap(A,B,n);
    if (!cut) return;
    const target = cut.centre.addScaledVector(n,Math.max(0,offset));
    const sight = visible(target,gap,a,b);
    if (!sight) return;
    const {d,cosine,eye} = sight;
    result.push({score: cut.area*cosine/(d*d), area: cut.area, gap, eye, at: target.toArray(), normal:n.toArray(),
      ids: [u.source ?? piece[a],v.source ?? piece[b]], time: u.time ?? v.time, faces:[index[a]/3,index[b]/3], mats:[pieces[piece[a]].mat,pieces[piece[b]].mat]});
  }
  function pairs(a: Node, b: Node) {
    if (a !== b) for (let k = 0; k < 3; k++) if (a.lo[k] > b.hi[k]+eps || b.lo[k] > a.hi[k]+eps) return;
    if (a === b && a.left) { pairs(a.left,a.left); pairs(a.left,a.right!); pairs(a.right!,a.right!); }
    else if (a.left && a.end-a.start >= b.end-b.start) { pairs(a.left,b); pairs(a.right!,b); }
    else if (b.left) { pairs(a,b.left); pairs(a,b.right!); }
    else for (let i=a.start; i<a.end; i++) for (let j=a===b?i+1:b.start; j<b.end; j++) compare(order[i],order[j]);
  }
  pairs(root,root);
  return result;
}

import type { Mesh } from "three";
import { Kit } from "../../src/game/real/kit";

// The painters only need a canvas to make their texture. Use the actual indexed geometry
// they return (including clocks and folds), without drawing or opening a page.
function sheets(paint: () => (Mesh | null)[]) {
  const noop = () => {};
  const ctx = new Proxy({ measureText: () => ({width:0}), createLinearGradient: () => ({addColorStop:noop}),
    createRadialGradient: () => ({addColorStop:noop}) }, { get: (o,k) => Reflect.get(o,k) ?? noop });
  const doc = globalThis.document, path = globalThis.Path2D;
  try {
    Object.assign(globalThis, {Path2D: class {}, document:{createElement:()=>({getContext:()=>ctx})}});
    const faces: Face[] = [];
    for (const mesh of paint()) if (mesh) {
      const g = mesh.geometry, pos = g.getAttribute("position"), m = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const bias = m.polygonOffset ? m.polygonOffsetUnits : 0;
      for (let i=0; i<g.index!.count; i+=3) {
        const a = g.index!.getX(i), b = g.index!.getX(i+1), c = g.index!.getX(i+2);
        faces.push({ mat: mesh.name, o:{}, pos: [a,b,c].flatMap(j=>[pos.getX(j),pos.getY(j),pos.getZ(j)]),
          idx:[0,1,2], bias, write:m.depthWrite });
      }
    }
    return faces;
  } finally { Object.assign(globalThis,{document:doc, Path2D:path}); }
}
const loose = (k: Kit) => k.loose.map(o=>o.p);

async function west() {
  // Loading the west also imports the debug switch in six.ts, normally supplied by Vite.
  const { register } = await import("node:module");
  register("data:text/javascript," + encodeURIComponent(`
    export async function load(url, ctx, next) {
      const r = await next(url, ctx);
      if (url.endsWith("/real/six.ts")) r.source = "import.meta.env = {DEV:false};\\n" + r.source;
      return r;
    }`));
  const { buildGround } = await import("../../src/game/real/west/ground");
  const { buildCenote } = await import("../../src/game/real/west/cenote");
  const { buildRuins } = await import("../../src/game/real/west/ruins");
  const { putRock, loadRock } = await import("../../src/game/real/west/rock");
  const { BOARDS } = await import("../../src/game/real/west/site");
  const { boards } = await import("../../src/game/real/west/hut");
  const { makeSigns } = await import("../../src/game/real/town/signs");
  const cenote = new Kit(), ruins = new Kit(), rock = new Kit();
  buildGround({cenote,ruins});
  const data = readFileSync("public/real/west-rock.bin");
  putRock(rock,await loadRock("data:application/octet-stream;base64,"+data.toString("base64")),255);
  buildCenote(cenote,rock);
  for (const _ of buildRuins(ruins)) { /* complete */ }
  return [...[cenote,ruins,rock].flatMap(k=>k.pieces.concat(loose(k))),...sheets(()=>[boards("pc"),makeSigns("pc",BOARDS,2048)])];
}

async function far() {
  const { countryShapes } = await import("../../src/game/real/far/shapes");
  const { built, cut, land, roads, jungle, shallows } = countryShapes("pc",false);
  const out: Face[] = [];
  for (const part of [...built,...cut,...land,...roads,...jungle,...shallows]) {
    const attr = (name:string) => part.at.find(q=>q[0]===name);
    const pos = attr("position")![1], c = attr("aC"), layer = attr("aL") ?? attr("aK");
    const groups = new Map<string,number[]>(), x = part.x;
    for (let j=0; j<x.length; j+=3) {
      const i=x[j], col = c ? c[1].slice(i*c[2],i*c[2]+3).join(",") : "";
      const k = [part.name.split("@")[0],layer?.[1][i*layer[2]],col].join("/");
      if (!groups.has(k)) groups.set(k,[]);
      groups.get(k)!.push(i,x[j+1],x[j+2]);
    }
    const p = Array.from(pos);
    for (const [mat,idx] of groups) out.push({mat,pos:p,idx,o:{}});
  }
  return out;
}

import { gust } from "../../src/game/real/wind";
import { MeshBasicMaterial } from "three";
import { touches } from "../../src/game/real/touch";

// touch.ts uses a plane at y + 8 mm. Its instance matrices also encode the softness
// of the patch. Only their two horizontal axes enter the vertex positions.
function shadows(pieces: Piece[], ground: (x: number,z: number)=>number, town = false): Face[] {
  return touches(pieces, ground).filter(t=>!town || t[0]>-112).map(([x,y,z,t,l,w,s]) => {
    const c = Math.cos(t), n = Math.sin(t);
    const pos = [[-1,-1],[-1,1],[1,-1],[1,1]].flatMap(([a,b])=>
      [x+a*(l+s)*c-b*(w+s)*n, y+.008, z+a*(l+s)*n+b*(w+s)*c]);
    return {mat:"real-touch", pos, idx:[0,1,2,2,1,3], o:{}, bias:-3, write:false, range:town?34:undefined};
  });
}

// Read the actual subdivision, directions and quantised weights from Kit.build.
// Evaluate sway.ts at a few points of wind.ts's travelling gust, including the hem lift.
// A sample only competes against fixed geometry, never another pose of the same cloth.
function wind(pieces: Face[]) {
  const mat = new MeshBasicMaterial(), poses: Face[] = [];
  for (const [source, p] of pieces.entries()) {
    if (!p.o.sway || !(p as Piece).wide || p.o.gone) continue;
    const k = new Kit();
    k.pieces.push(p as Piece);
    const geo = (k.build(()=>mat).children[0] as Mesh).geometry;
    const pos = geo.getAttribute("position"), D = geo.getAttribute("aSway");
    const K = geo.getAttribute("aSwing"), C = geo.getAttribute("aCut");
    const idx = Array.from(geo.index!.array);
    for (const time of [0, .7, 2.3, 5, 9.1]) {
      const xyz: number[] = [];
      for (let i=0; i<pos.count; i++) {
        const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i), h=D.getW(i), up=D.getY(i)>.5;
        const a=up ? .8*x+.6*z : -D.getZ(i)*x+D.getX(i)*z, w=up ? .4 : D.getX(i)*.83+D.getZ(i)*.55;
        const s=K.getZ(i)*6.283, t=time, f=.85+.4*(K.getZ(i)*7.3%1), g=gust(x,z,t), sin=Math.sin;
        const swing=sin(t*2.3*f+s-(x*.75+z*.5)*.35)*.55+sin(t*1.37*f+s*1.7)*.3;
        const flap=g*g*h*h*(sin(h*6.3-t*10.3*f+a*5.1+s)*.2+sin(h*9.1-t*14.7+a*8.3+s*3)*.11);
        const fold=sin(h*5.2-t*4.1+a*4.3+s)*.24+sin(h*3.1-t*2.9-a*7.9+s*2)*.17;
        let q=K.getX(i)*(h*Math.sqrt(h)*(w*g*(.35+1.05*g)+swing*(.12+.75*g))+h*fold*(.2+1.2*g)+flap);
        let lift=0;
        if (C.getZ(i)>=.05) {
          q+=(sin(a*15+s*3)*.5+sin(a*27+s*5+h)*.22)*.021*(.25+h);
          lift-=.044*C.getW(i)*sin(C.getX(i)*Math.PI)*(1-.6*C.getY(i));
        }
        if (K.getY(i)>0) lift+=q*q/(2*Math.max(.12,K.getY(i)*3.984*h));
        xyz.push(x+D.getX(i)*q,y+D.getY(i)*q+lift,z+D.getZ(i)*q);
      }
      poses.push({mat:p.mat, o:p.o, idx, pos:xyz, time, source});
    }
    geo.dispose();
  }
  mat.dispose();
  return poses;
}

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

interface Pair {
  time?: number; score: number; area: number; gap: number; eye: V3; at: V3; normal: V3;
  ids: number[]; faces: number[]; mats: string[];
}

type Finding = Pair & {place:string; edition:string};

// A nearby edit can renumber every piece, so identify contacts by their geometry instead.
// Keep separate rows for triangles that produce identical overlaps.
export function fingerprint(h: Finding) {
  const fmt = (v: V3) => v.map(x=>+x.toFixed(5)).join(",");
  return [h.edition, h.place, h.mats.slice().sort().join("/"), fmt(h.at), fmt(h.normal),
    (h.area*1e4).toFixed(3)+"cm²", (h.gap*1e3).toFixed(4)+"mm", h.time].join(" ").trim();
}

export function additions(known: string[], current: string[]) {
  const counts = new Map<string,number>();
  for (const row of known) counts.set(row,(counts.get(row) ?? 0)+1);
  return current.filter(row => {
    const n = counts.get(row) ?? 0;
    if (!n) return true;
    counts.set(row,n-1);
    return false;
  });
}

async function run(edition: string, args: string[]) {
  const { ROOMS } = await import("../../src/game/real/rooms/index");
  const { fill, RoomSet } = await import("../../src/game/real/rooms/set");
  const { default: plans } = await import("../../src/game/real/rooms/plans.json", {with:{type:"json"}});
  const names = args.filter(q=>!q.startsWith("--"));
  const chosen = (id: string) => !names.length || names.includes(id);
  const hits: Finding[] = [];
  function check(place: string, pieces: Face[], floor: Eye, range: number) {
    for (const pose of wind(pieces)) pieces.push(pose);
    const pairs = scan(pieces,floor,range);
    console.error(edition, place==="town" ? ["town","west","far"].filter(chosen).join("+") : place, pieces.reduce((n,p)=>n+p.idx.length/3,0),"triangles",pairs.length,"pairs");
    for (const pair of pairs) hits.push({edition,place,...pair});
  }
  if (chosen("town") || chosen("west") || chosen("far")) {
    const { buildTown, openWest, openFar } = await import("../../src/game/real/town/build");
    const { townWays } = await import("../../src/game/real/town/solid");
    const { CELL } = await import("../../src/game/real/walkable");
    const { NO } = await import("../../src/game/real/town/ways");
    const { isWest, base, floor, treads } = await import("../../src/game/real/west/plan");
    const { default: walls } = await import("../../src/game/real/west/walls.json",{with:{type:"json"}});
    const m = townWays().m, pieces: Face[] = [];
    if (chosen("town")) {
      const k = buildTown();
      openWest(k); openFar(k);
      const { makeSigns } = await import("../../src/game/real/town/signs");
      const { AIRPORT_SIGNS } = await import("../../src/game/real/town/town");
      const { makeDecals } = await import("../../src/game/real/town/decals");
      const { makePatina } = await import("../../src/game/real/town/patina");
      for (const q of Object.values(k)) pieces.push(...q.pieces);
      const { groundY } = await import("../../src/game/real/town/ground");
      const stands = shadows(pieces as Piece[], groundY, true);
      for (const q of Object.values(k)) pieces.push(...loose(q));
      for (const q of sheets(()=>[makeSigns("pc",AIRPORT_SIGNS),makeDecals("pc"),makePatina("pc")])) pieces.push(q);
      pieces.push(...stands);
    }
    const westStart = pieces.length;
    if (chosen("west")) for (const q of await west()) pieces.push(q);
    const farStart = pieces.length;
    if (chosen("far")) for (const q of await far()) pieces.push(q);
    check("town",pieces,(x,z) => {
      if (isWest(x,z)) {
        const y = base(x,z)+(treads(x,z) ?? floor(x,z) ?? 0);
        if (walls.boxes.some(([a,b,c,d,h])=> y <= (h??99)-.05 && x>a-.25 && x<c+.25 && z>b-.25 && z<d+.25)) return;
        if (walls.rounds.some(([a,b,r])=> (x-a)**2+(z-b)**2 < (r+.25)**2)) return;
        return y;
      }
      const col = Math.floor((x-m.x0)/CELL), row = Math.floor((z-m.z0)/CELL), i = row*m.w+col;
      if (col>=0 && col<m.w && row>=0 && row<m.h && m.high[i]!==NO && m.wall[i]>=25) return m.high[i]/100;
    },100);
    for (const h of hits) if (h.ids.some(i=>i>=westStart)) h.place = h.ids.some(i=>i>=farStart) ? "far" : "west";
  }
  for (const id of Object.keys(ROOMS)) if (chosen(id) || chosen("rooms")) {
    const spec = await ROOMS[id](), plan = plans[id as keyof typeof plans], r = new RoomSet(spec,plan.w,plan.d);
    fill(spec,r);
    const boxes = [...plan.boxes,...r.solids] as number[][];
    const { grimeOf } = await import("../../src/game/real/rooms/grime");
    const stands = shadows(r.k.pieces,()=>0);
    if (r.detail) for (const _ of r.detail(false)) { /* computer detail */ }
    check(id, [...r.k.pieces,...loose(r.k),...sheets(()=>[grimeOf(r.k)]),...stands], (x,z) => {
      if (Math.abs(x)<plan.w/2-.2 && Math.abs(z)<plan.d/2-.2 &&
        !boxes.some(([a,b,c,d])=> x>a-.2 && x<c+.2 && z>b-.2 && z<d+.2)) return 0;
    },Math.hypot(plan.w,plan.d,spec.h));
  }
  if (args.includes("--check") || args.includes("--list")) {
    const rows = hits.map(fingerprint).sort();
    if (args.includes("--check")) {
      const known = readFileSync(new URL("./flicker-known.txt", import.meta.url), "utf8").split(/\r?\n/).filter(l=>l && !l.startsWith("#"));
      const added = additions(known, rows);
      console.error(edition, added.length, "new pairs out of", hits.length);
      for (const row of added) console.error("+",row);
      if (added.length) process.exitCode = 1;
    } else for (const row of rows) console.log(row);
    return;
  }
  for (const h of hits.sort((a,b)=>b.score-a.score)) {
    const fmt = (v: V3) => v.map(x=>+x.toFixed(4)).join(",");
    console.log(args.includes("--json") ? JSON.stringify(h) :
      `${edition} ${h.place} ${(h.area*1e4).toFixed(2)} cm² ${(h.gap*1e3).toFixed(4)} mm ${h.mats.join("/")} ${h.ids.join("/")} at ${fmt(h.at)} from ${fmt(h.eye)}${h.time === undefined ? "" : ` at ${h.time} s`}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  if (args[0]==="--edition") await run(args[1],args.slice(2));
  else {
    const editions = args[0]==="es" || args[0]==="en" ? [args.shift()!] : ["es","en"];
    for (const ed of editions) {
      const child = spawnSync(process.execPath, ["--import","tsx","--import","./tools/edition-hook.mjs",process.argv[1],"--edition",ed,...args],
        {env:{...process.env,VITE_EDITION:ed},stdio:"inherit"});
      if (child.status !== 0) process.exitCode = 1;
    }
  }
}
