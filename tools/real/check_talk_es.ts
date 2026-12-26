// Puerto Colibrí: project heads and chest at the marked approaches and test the camera rays.
// npx esbuild tools/real/check_talk_es.ts --platform=node --format=esm --bundle --define:import.meta.env={} | node --input-type=module - [room,town,gruta]
// DETAIL=1 prints centre, crown, chin, chest, learner (pixels) and face height (%). Estimates at rest, conservative rays.
import fs from "node:fs";
import { gunzipSync } from "node:zlib";
import { Vector3 as V, PerspectiveCamera } from "three";
import { EMPTY_CONV, useStore } from "../../src/state/store";
import { TalkCam, type Clear } from "../../src/game/real/talkcam";
import { talkShot } from "../../src/game/real/play";
import { between, Block } from "../../src/game/real/rooms/block";
import { PLANS, buildRoom, roomGround, type Plan } from "../../src/game/real/rooms/room";
import { ROOMS } from "../../src/game/real/rooms/index";
import { guestsOf } from "../../src/game/real/rooms/guests";
import { OUTDOOR_NPCS } from "../../src/game/world/layout";
import { THEME } from "../../src/editions/es/game/world/theme";
import { QUEST_PEOPLE_SPOTS } from "../../src/editions/es/content/townQuests";
import { POOL_SPOTS, POOL_CIRCLE } from "../../src/game/world/pool";
import { TONAS_SEAT, LOTERIA_APPROACH } from "../../src/game/loteria/location";
import { townsfolk } from "../../src/game/real/town/people";
import { townGround } from "../../src/game/real/town/solid";
import { buildTown } from "../../src/game/real/town/build";
import { View } from "../../src/game/real/view";
import { ALUXES, TREES, floorY, inside, roofY } from "../../src/game/cave/plan";
import rock from "../../src/game/real/grotto/solid.json";

const sizes = [[360,740],[390,844],[430,932],[844,390],[768,1024],[1024,768],[1280,720],[1440,900],[1920,1080],[2560,1080]];
const only = process.argv[2]?.split(","), want = (id: string) => !only || only.includes(id);
// First frame after rotating a phone in the café. The old pixel offsets no longer mean the same thing.
{
  const film = new TalkCam(), off = [0,0];
  const portrait = {x0:10,x1:380,y0:10,y1:217.88}, landscape = {x0:10,x1:158.8,y0:10,y1:380};
  film.offset(off,390,844,portrait,10);
  film.offset(off,844,390,landscape,1/30);
  if(Math.abs(off[0]-337.6)>0.01 || Math.abs(off[1])>0.01) throw Error("Portrait offset on a sideways phone");
  film.offset(off,390,844,portrait,1/30);
  if(Math.abs(off[0])>0.01 || Math.abs(off[1]-308.06)>0.01) throw Error("Landscape offset on an upright phone");
}
type Actor = Plan["npcs"][number];
const stats = new Map<string, string[]>(), { setConv } = useStore.getState();
let actors = 0, shots = 0;
function height(a: Actor) {
  const file = "public/real/cast/"+a.npc+".bin";
  if (a.npc === "alux_kin") return 0.68;
  if (a.npc === "alux_nikte") return 1.22;
  if (a.sit) return (a.seat ?? 0.48) + 0.72;
  if (!fs.existsSync(file)) return 1.57;
  const b = gunzipSync(fs.readFileSync(file));
  return JSON.parse(b.subarray(4,4+b.readUInt32LE(0)).toString()).joints[5][1]+0.075;
}
function test(place: string, a: Actor, clear: Clear, floor: (x:number,z:number)=>number, stand?: number[], chair?: number[]) {
  actors++;
  const {npc,x,z,rot} = a, d = a.sit ? 1.9 : 1.3, cave = place === "gruta";
  const [ax,az] = chair ?? stand ?? [a.ax ?? x + d*Math.sin(rot), a.az ?? z + d*Math.cos(rot)];
  const him = new V(x, floor(x,z)+height(a),z);
  for (const [body,eye] of [["man",1.69],["woman",1.58]] as const) {
    const me = new V(ax,floor(ax,az)+(chair ? chair[3]+eye-0.95 : eye),az);
    const across = new V().subVectors(him,me).setY(0).normalize().cross(new V(0,1,0));
    for (const [w,h] of sizes) {
      // The short side of the panel on a phone, the left edge of the scene card and top of the transcript on a computer.
      const phone = w<=900, side = w>h && phone, cam = new PerspectiveCamera(), film = new TalkCam();
      film.near = place !== "town" || npc === "vinnie"; film.sits = !!chair;
      setConv({...EMPTY_CONV,active:true,run:1,introOpen:true});
      for (const phase of ["scene","line","close","answer","pass"]) {
        const intro=phase==="scene", cut=phone||intro, margin=cut?10:0;
        const W=side?w*0.2:!phone&&intro?w-Math.min(500,0.42*w)-14:w;
        const H=phone&&!side?h*0.27:h, bottom=cut?H:h-Math.min(480,h*0.47);
        const boxW=W-2*margin, boxH=cut?H-2*margin:Math.min(h,bottom*1.25), aspect=boxW/boxH;
        const say=phase==="pass"?"Aquí tiene su ticket.":"¿Qué desea?";
        const line=phase==="line"?1:phase==="close"?2:phase==="pass"?3:null;
        setConv({introOpen:intro, phase:phase==="answer"?"you":"npc",speaking:line,
          transcript:line?[{who:"npc",id:line,sentence:{en:say,say,nat:"",units:[]}}]:[],
          mic:phase==="answer"?{status:"listening",heard:"Un café"}:{status:"off",heard:""}});
        // Let each change settle. Keep the answer and exchange active until the cut.
        const step=(dt:number)=>film.shot(cam,me,him,{talking:+!!line},dt,aspect,clear);
        if(!intro) step(2.4);
        if(!step(0.06)) { talkShot(cam,me,him,false,4,aspect); film.remember(cam); }
        const {kind}=film, mine=kind==="mine"||kind==="mineClose", face=mine?me:him;
        const factor=["over","old"].includes(kind)?0.74:1;
        film.frame(cam,boxH/h,cave?factor:undefined);
        if(phase==="line"){
          const held=new PerspectiveCamera(); film.hold(held);
          if(Math.abs(cam.fov-held.fov)>1e-5) throw Error("Zoom on close at "+npc+" "+w);
        }
        cam.setViewOffset(w,h,(w-W)/2,(h-(cut?H:boxH))/2,w,h); cam.updateMatrixWorld(true);
        const point=(v:V,y=0,r=0)=>{const q=v.clone().addScaledVector(across,r);q.y+=y;q.project(cam);return [(1+q.x)*w/2,(1-q.y)*h/2]};
        const [cx,cy]=point(face), top=point(face,0.12)[1], chin=point(face,-0.13)[1], chest=point(face,-0.32), learner=point(me), size=(chin-top)/bottom;
        const flags:string[]=[];
        if(top<0||chin>bottom||cx-(chin-top)*0.36<0||cx+(chin-top)*0.36>W) flags.push("edge");
        if(size<0.1||size>0.5) flags.push(size<0.1?"small":"large");
        if(!mine && me.clone().applyMatrix4(cam.matrixWorldInverse).z < -0.1 && Math.abs(learner[0]-W/2)<W*0.15 && between(face,cam.position,me.x,me.z,me.y+0.12)) flags.push("back");
        for(const [part,y,r] of [["eye",0,0],["mouth",-0.08,0],["left",-0.23,-0.18],["right",-0.23,0.18]] as const){
          const q=face.clone().addScaledVector(across,r);q.y+=y;
          if(!clear(q,cam.position))flags.push(part);
        }
        const id=[npc,body,w,phase,kind].join("/");
        for(const f of flags){const key=phase+" "+f;if(!stats.has(key)) stats.set(key,[]);stats.get(key)!.push(id)}
        if(process.env.DETAIL)console.log(id,[cx,cy,top,chin,...chest,...learner,100*size].map(Math.round).join(","),flags.join(","));
        shots++;
      }
    }
  }
}
for(const [id,p] of Object.entries(PLANS)){
  if(!want(id)||!p.npcs.length) continue;
  const spec=await ROOMS[id](), r=buildRoom(spec), g=roomGround(p,r.h,r.solids,r.tall,undefined,r.wide);
  const block=new Block(p.w,p.d), guests=spec.people??guestsOf(id,p);
  for(const _ of block.fill(r.k.pieces,p.npcs)) {}
  for(const a of p.npcs) test(id,a,(f,e)=>g.open!(f,e)>=0.99&&block.clear(f,e)
    && !guests.some(b=>between(f,e,b.x,b.z,b.lie?0.6:b.seat!==undefined?1.42:1.85))
    && !p.npcs.some(b=>Math.hypot(a.x-b.x,a.z-b.z)>0.45&&between(f,e,b.x,b.z,1.85)),
    ()=>0,spec.stands?.[a.npc],spec.chairs?.[a.npc]);
}
if(want("town")){
  const view=new View(Object.values(buildTown())), g=townGround(()=>[],()=>[],()=>view), crowd=townsfolk(false,()=>{});
  const list=[...QUEST_PEOPLE_SPOTS,...OUTDOOR_NPCS.filter(a=>["rosa","lucy","mrs_lee","vinnie","sophie","mark","frank","maggie"].includes(a.npc)),
    ...THEME.outdoorNpcs,...POOL_SPOTS,{npc:"tona",...TONAS_SEAT,sit:true,ax:LOTERIA_APPROACH.x,az:LOTERIA_APPROACH.z}];
  for(const a of list) test("town",a,(f,e)=>g.free(f,e)>0.99&&view.free(f,e)>0.99&&!view.posts.some(([x,z,r,y])=>between(f,e,x,z,y))
    && !crowd.some(b=>Math.hypot(a.x-b.x,a.z-b.z)>0.45&&Math.hypot(f.x-b.x,f.z-b.z)>0.45&&between(f,e,b.x,b.z,b.seat!==undefined?1.42:1.85)),
    (x,z)=>g.height(x,z,0),POOL_SPOTS.includes(a as typeof POOL_SPOTS[number])?[POOL_CIRCLE.learner.x,POOL_CIRCLE.learner.z]:undefined);
}
if(want("gruta")) for(const a of ALUXES) test("gruta",a,(f,e)=>{
  for(let i=1;i<=16;i++){
    const {x,y,z}=f.clone().lerp(e,i/16);
    if(inside(x,z)<0.45||y>roofY(x,z)-0.6||y<0.12||TREES.some(t=>Math.hypot(t.x-x,t.z-z)<t.r+0.25)||rock.some(([cx,cz,r])=>Math.hypot(cx-x,cz-z)<r*0.85+0.12))return false;
  }
  return true;
},floorY);
console.log(actors,"speakers",shots,"pictures");
for(const [key,list] of stats) console.log(key,list.length,[...new Set(list.map(s=>s.split("/")[0]))].join(" "),list[0]);
