import * as THREE from "three";
import { Boats, Shapes, type Boat } from "@/game/real/sea/boats";
import { HERE } from "../sea/shore";
import type { RGB, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import type { Tier } from "@/game/real/materials";
import { seaY } from "@/game/real/town/swell";
import { lobsterBuoys } from "./s9-moorings";

// Rides uses the hull's half length and beam (3.9, 1.3). The live bow is
// local +Z, the lines below are drawn stern to stem along +X.
const navy=hex("#1b3653"), white=hex("#eeeae0"), iron=hex("#303535"), red=hex("#942f21");
const glass=hex("#263545"), rope=hex("#c5af89"), oak=hex("#8a6343");
const berths = [
  { id: "lobster-1", x: -43.6, z: -80.5, heading: Math.PI, paint: "#f4f1ea", trim: "#b5382c" },
  { id: "lobster-2", x: 76, z: -92, heading: 2, paint: "#2f6b4f", trim: "#f6ecd9" },
].map(b => ({ ...b, townBoat: { tint: b.paint }, color: hex(b.paint), scale: .8, dx: Math.sin(b.heading), dz: Math.cos(b.heading) }));

// The sample has no rides. In play the sea already gets the moving hulls
// from Fleet, so it mustn't also draw reflections at their home berths.
export function moorings(_t: number) {
  return HERE.shore ? [] : berths;
}

// Sections run from the square stern up to the stem. The rail rises over the cuddy.
function boat(id:number,pc:boolean,far:boolean) {
  const b=new Shapes(false), c=berths[id].color, accent=hex(berths[id].trim);
  const rod=(a:V3,end:V3,r:number,col=iron)=>b.tube([a,end],r,col,.5,far?3:5,0,1);
  const stations=[[-5,1.57,0],[-4.22,1.63,0],[-2.75,1.717,.013],[-1.05,1.72,.05],
    [.7,1.695,.115],[2.16,1.56,.248],[3.32,1.33,.411],[4.45,1.005,.59],[4.83,.664,.674],[5.143,.114,.713]];
  const line=(s:number,h:number,w:number):V3[]=>stations.map(([x,z,v])=>[
    x+v*(h-1)*.41,h+v*(h+.53)*.623,s*z*w
  ]);
  const bands:[number,number,RGB][]=[[-.62,.37,red],[-.244,.814,red],[.083,.912,c],[.826,.986,accent],[.933,1,c],[1.028,1.008,iron],[1.106,1.008,white]];
  for(let i=1;i<bands.length;i++){
    const [a,u,col]=bands[i-1],[h,w]=bands[i];
    for(const s of [-1,1]) b.grid([line(s,a,u),line(s,h,w)],col,.41,s>0);
    for(const j of [0,stations.length-1]){
      const row=(v:number,m:number)=>[line(-1,v,m)[j],line(1,v,m)[j]];
      b.grid([row(a,u),row(h,w)],col,.4,!j);
    }
  }
  for(const s of [-1,1]) b.grid([line(s,.561,.932),line(s,1.106,1.008)],white,.48,s<0);
  b.grid([line(1,.561,.932),line(-1,.561,.932)],hex("#85867f"),.6,true);
  b.grid([line(-1,-.62,.37),line(1,-.62,.37)],red,.6,true);
  const deck=(s:number)=>line(s,1.106,1.008).slice(4);
  b.grid([deck(1),deck(-1)],white,.56,true);
  // A seat and a short tiller aft of the wheelhouse. The learner sits
  // here when taking this boat out (sea/boats.ts, SEATS.lancha).
  b.box(-1.59,.758,.21,.53,.398,.64,white);
  b.box(-1.59,.973,.21,.58,.073,.672,oak);
  rod([-3.48,.57,-.06],[-3.48,1.45,-.06],.043);
  rod([-3.48,1.45,-.06],[-2.93,1.46,-.06],.043,oak);
  b.box(5.015,1.82,0,.226,.083,.176,iron);
  // The pilothouse has a visor, sloping windscreen and white bars between panes.
  b.box(.751,1.068,0,3.55,1.006,2.594,white);
  b.box(2.824,1.422,0,1.21,.198,1.785,white);
  b.box(2.917,1.691,0,1.613,.371,1.867,white);
  b.box(.543,1.583,0,3.13,.098,2.798,accent);
  for(const s of [-1,1]){
    b.box(.49,2.032,s*1.299,2.92,.887,.082,glass,.17);
    for(const x of [-.97,.012,.992,1.95]) b.box(x,2.042,s*1.303,.091,.902,.119,white);
    b.box(-.489,1.748,s*1.334,.615,1.46,.083,white);
    b.box(-.481,2.059,s*1.384,.451,.64,.035,glass);
    b.box(2.944,1.737,s*.944,.648,.173,.035,glass);
    if(!far) for(const x of [-3.96,-1.815]){
      rod([x,1.14,s*1.58],[x,.773,s*1.846],.018,rope);
      b.lathe([x,.291,s*1.841],[[.067,0],[.151,.084],[.148,.483],[.042,.599],[0,.616]],white,.6,7);
    }
  }
  for(const s of [1,-1]){
    const x=s>0?1.948:-.938;
    b.grid([[ [x,1.583,-1.284],[x,1.583,1.284] ],[ [x+.132,2.47,-1.284],[x+.132,2.47,1.284] ]],glass,.2,s<0);
    for(const z of [-1.244,-.414,.414,1.244]) rod([x,1.55,z],[x+.139,2.51,z],.05,white);
  }
  if(!far){
    // A sliding door, the aft coaming and wipers on the forward lights.
    b.box(-1.047,1.088,-.346,.057,1.082,.751,hex("#bec1b9"));
    b.box(-1.089,1.083,-.048,.055,.188,.05,iron);
    b.box(-1.066,1.411,.781,.081,.224,.506,oak);
    b.box(-1.057,.651,0,.135,.087,2.692,white);
    for(const z of [-.822,0,.822]) rod([2.08,2.452,z+.191],[2.015,1.793,z-.179],.012,iron);
    for(const s of [-1,1]) {
      b.box(.936,2.635,s*1.27,.198,.103,.119,s>0?red:hex("#426c4d"));
      b.box(-.289,1.453,s*1.396,.142,.038,.038,iron);
    }
  }
  b.box(.57,2.504,0,3.86,.123,3.089,white);
  b.box(.57,2.58,0,3.828,.037,3.062,id===0?accent:navy);
  rod([.74,2.593,0],[.74,4.676,0],.041,white);
  rod([.74,3.438,-.79],[.74,3.438,.79],.036,white);
  b.box(.738,3.012,0,.506,.144,.729,white);
  b.box(.74,4.657,0,.129,.15,.123,iron);
  const rail=id?-.83:.86;
  rod([-.743,2.6,rail],[-.86,5.51,rail],.021,iron);
  rod([1.62,2.6,-rail],[1.63,4.32,-rail],.017,white);
  // A pot hauler and its stays above the working deck.
  const tip:V3=[-3.68,3.238,-1.89];
  rod([-1.083,.598,-1.104],[-1.08,3.685,-1.105],.059,white);
  rod([-1.08,1.61,-1.105],tip,.051,white);
  rod([-1.08,3.685,-1.105],tip,.019,iron);
  rod(tip,[-3.68,1.166,-1.814],.018,rope);
  rod([-1.08,3.685,-1.105],[1.64,2.62,-1.092],.017,iron);
  for(const [x,y] of [[-4.278,.588],[-3.112,.59],[-4.278,1.122]]) {
    if(far) {
      b.box(x,y+.244,.749,1.095,.507,.785,oak);
      continue;
    }
    for(const z of [.365,1.128]){
      for(const v of [0,.483]) b.box(x,y+v,z,1.095,.055,.064,oak);
      for(let j=0;j<=6;j++) b.box(x-.513+j*.171,y+.241,z,.037,.469,.036,j%3===0?oak:iron);
    }
    for(const t of [-.517,0,.517]) b.box(x+t,y+.479,.749,.042,.054,.78,oak);
  }
  if(pc&&!far) for (const s of [-1,1]){
    const pts=line(s,1.106,1).slice(5).map(([x,y,z]):V3=>[x,y+.458,z]);
    for(const p of pts) rod([p[0],p[1]-.49,p[2]],p,.021,white);
    b.tube(pts,.021,white,.49,5,0,7);
    for(const x of [-.556,1.841]) rod([x,2.593,s*1.36],[x,2.666,s*1.36],.021,white);
    rod([-.556,2.661,s*1.36],[1.841,2.661,s*1.36],.021,white);
  }
  return b.merged(0);
}

// The launch in sea/boats has a 2.80 m bow. Rides stops it at 2.20 m.
// Fair the forward half back to that point, including its name and water
// mask. The bench, tiller and outboard keep their original positions.
const fitted = new WeakSet<THREE.BufferGeometry>(); // the two launches can share one hull
function fitLaunch(boat: Boat) {
  const normal = new THREE.Vector3();
  for (const part of boat.group.children) {
    if (!(part instanceof THREE.Mesh)) continue;
    const geometry: THREE.BufferGeometry = part.geometry;
    if (fitted.has(geometry)) continue;
    const pos = geometry.getAttribute("position"), n = geometry.getAttribute("normal");
    if (!pos.array.length) continue;
    for (let i=0; i<pos.count; i++) {
      const z = pos.getZ(i);
      if (z <= 0) continue;
      const taper = .6 * z / (2.8 * 2.8);
      pos.setZ(i, z * (1 - taper));
      if (n) {
        normal.fromBufferAttribute(n, i);
        normal.z /= 1 - 2*taper;
        normal.normalize();
        n.setXYZ(i, normal.x, normal.y, normal.z);
      }
    }
    fitted.add(geometry);
    pos.needsUpdate = true;
    if (n) n.needsUpdate = true;
  }
  boat.half = 2.2;
}

// Keep Fleet's frame, its wake and the tiller animation. Only the generic
// launch inside it is replaced. The mooring stays behind when the boat goes.
function fitHull(ride: Boat, hull: THREE.LOD) {
  for (const part of ride.group.children) part.visible = false;
  ride.near.length = 0;
  ride.half = 3.9;
  ride.wide = 1.3;
  ride.line = -.48; // put the deck at the launch's foot level
  hull.position.set(0, ride.line, 0);
  hull.rotation.set(0, -Math.PI / 2, 0);
  ride.group.add(hull);
}

export function fleet(tier: Tier, time: { value: number }) {
  const g = new THREE.Group(), pc = tier === "pc";
  // Shapes carries the same roughness and waterline attributes as the
  // launches. Share their finish, including the wet edge and scuffed paint.
  const m = new Boats(tier).mat;
  const boats = berths.map((p, i) => {
    const hull = new THREE.LOD(), close = new THREE.Mesh(boat(i, pc, false), m);
    hull.name = p.id;
    hull.scale.set(.765, .8, .755);
    close.castShadow = close.receiveShadow = true;
    hull.addLevel(close, 0);
    hull.addLevel(new THREE.Mesh(boat(i, pc, true), m), pc ? 65 : 34, .11);
    g.add(hull);
    return hull;
  });

  // One end of the pennant follows the cleat, the other a ball at its
  // own water level. Its middle sags down close to the surface.
  const ball = new Shapes(false), line = new Shapes(false);
  ball.lathe([0,0,0], [[0,-.196],[.226,-.053],[.229,.043],[.167,.167],[.061,.193],[0,.22]], white, .39, 8);
  ball.lathe([0,0,0], [[.234,.035],[.191,.132]], red, .42, 8);
  line.tube([[0,1,0],[.2,.53,0],[.68,.10,0],[1,0,0]], .016, rope, .78, 4, 0, 8);
  const balls = new THREE.InstancedMesh(ball.merged(0), m, boats.length);
  const ropes = new THREE.InstancedMesh(line.merged(0), m, boats.length);
  const buoys = lobsterBuoys(tier);
  g.add(balls, ropes, buoys.group);
  const transform = new THREE.Matrix4(), cleat = new THREE.Vector3();
  const surface = (x: number, z: number) => HERE.shore?.on ? HERE.shore.water.at(x, z).y : seaY(x, z, time.value);
  const update = () => {
    if (HERE.shore) {
      for (const boat of HERE.shore.T.fleet.boats.list) {
        if (boat.model === "motor" && boat.half !== 2.2) fitLaunch(boat);
      }
    }
    buoys.update(time.value, surface);
    ropes.count = 0;
    for (const [i, p] of berths.entries()) {
      const { x, z, dx, dz } = p, hull = boats[i];
      const ride = HERE.shore?.T.fleet.of(p);
      if (ride) {
        if (hull.parent !== ride.group) fitHull(ride, hull);
      } else {
        const at = (d: number, s: number) => surface(x + dx*d - dz*s, z + dz*d + dx*s);
        const fore = at(3, 0), aft = at(-3, 0);
        hull.position.set(x, at(0, 0)*.42 + (fore + aft)*.29, z);
        hull.rotation.set((at(0, -1) - at(0, 1)) / 4, p.heading - Math.PI / 2, (fore - aft) / 6, "YXZ");
      }
      const bx = x + dx*5.45, bz = z + dz*5.45, y = surface(bx, bz);
      balls.setMatrixAt(i, transform.makeScale(.8, .8, .8).setPosition(bx, y, bz));
      if (ride && (Math.hypot(ride.group.position.x-x, ride.group.position.z-z) > .2 ||
          Math.cos(ride.group.rotation.y-p.heading) < .995)) continue;
      hull.localToWorld(cleat.set(5.11, 1.82, 0));
      transform.set(bx-cleat.x, 0, -dz, cleat.x, 0, cleat.y-y-.1, 0, y+.1,
        bz-cleat.z, 0, dx, cleat.z, 0, 0, 0, 1);
      ropes.setMatrixAt(ropes.count++, transform);
    }
    balls.instanceMatrix.needsUpdate = ropes.instanceMatrix.needsUpdate = true;
  };
  update();
  return { group: g, update };
}
