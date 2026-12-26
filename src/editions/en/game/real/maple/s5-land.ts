// The same gardener lays out the beds in both towns. Keep the places, tree wells,
// gaps and random choices. Group them by what grows here before making any shapes.
import type { Planted } from "@/game/real/plants";
import type { Tier } from "@/game/real/materials";
import type { Place, Sort } from "@/game/real/green/sorts";
import { SPRIG } from "@/game/real/green/leaves";
import { BUSHES, bush, clump, spray, type Bush } from "@/game/real/green/shrubs";
import { CLIMBERS } from "@/game/real/town/lists";
import { prune } from "../green/trees";
import { pond } from "./s5-pond";
import { wells } from "./s5-walks";
import { borders, copse } from "./s5-borders";
import { verges } from "./s8-verge";
import { treeAt } from "./planting";
import { sprigs } from "./twigs";

type Garden = Map<string, Sort>;
const young = /^([a-zA-Z]+)\d$/;
const woodland = /^(palm|mango|laurel|flame|ceiba|almond|plumeria|guayacan)\d$/;
const grove = ["oak-green","maple-turning","oak-turning","pine-green","maple-green","birch-turning","maple-autumn"];
export function canopy(x:number,z:number) {
  // Cool gullies, then stands of gold and rust up on the ridges.
  const h=Math.abs(Math.sin(x*31.7+z*13.8)*197.32)%1;
  const cool=Math.cos(x*.041+z*.02)+Math.sin(z*.073-x*.017);
  return h<.26+cool*.12 ? "pine-green" : grove[Math.floor(h*71)%grove.length];
}

function hedges(pc:boolean, groups:Garden) {
  const box:Bush={...BUSHES.green,w:.63,h:.81,n:133,clip:.78,dark:.74};
  const rhody:Bush={...BUSHES.dark,w:.77,h:1.04,n:122,dark:.81,up:.12,wild:.15};
  const white:Bush={...box,w:.44,h:.47,clip:.22,n:72,size:.26,
    flower:{pic:sprigs.aster,c:[.95,.87,.7],n:21,size:.178}};
  for(const [name,b] of Object.entries({box,rhody,white,grass:null})) {
    const make=(fine:boolean,share:number)=>({leaf:b?bush(b,62,share,fine):clump("reed",17,fine)});
    const near=()=>make(pc,pc?1:1.96),far=()=>make(false,pc?2.45:4.7);
    groups.set(name,{lods:[near,far],reach:pc?[13,33]:[6,17],places:[],picture:near,shade:1});
  }
  for(const [name,c] of Object.entries({claret:[.32,.031,.018],copper:[.47,.113,.025],
    ochre:[.55,.305,.069],daisy:[.7,.64,.59]})) {
    const flower=name==="daisy";
    const make=(fine:boolean,share:number)=>({leaf:spray(71+name.length,{
      pic:flower?sprigs.aster:sprigs.sugar,leaf:SPRIG.vine,bloom:flower?.51:.78,
      n:flower?22:34,size:flower?.219:.255,r:flower?.25:.31,c:[c[0],c[1],c[2]]
    },share,fine)});
    const near=()=>make(pc,pc?1:1.8),far=()=>make(false,pc?1.8:3.6);
    groups.set(name,{lods:[near,far],reach:pc?[13,33]:[6,17],places:[],picture:near,shade:1,cast:!flower});
  }
}

// Old plant names are the keys to the rows of the shared planting plan.
const border:Record<string,string>={
  hibiscusRed:"harbor-hydrangea",hibiscusPink:"harbor-hydrangea",hibiscusGold:"rhody",
  dark:"rhody",green:"box",croton:"box",crown:"harbor-rust",grape:"box",plantain:"rhody",
  heliconia:"grass",monstera:"harbor-fern",cica:"harbor-fern",fern:"harbor-fern",palmlet:"harbor-hydrangea",
  ixora:"harbor-aster",ixoraGold:"harbor-mum",lantana:"white",reed:"grass",sword:"grass",aloe:"harbor-fern",agave:"grass",
};
const climber:Record<string,string>={bougainvillea:"claret","bougain-gold":"copper","bougain-pale":"ochre"};
const westBed=(x:number,z:number)=>x>=77.2 && x<79.2 && z< -18 && z> -46;
function shrub(x:number,z:number,k:string) {
  if(westBed(x,z)) return "";
  // The station beds already have hydrangeas. Keep seed heads out of the flowers behind the scooter and cruiser.
  if(border[k]==="grass" && z> -18.9 && z< -17.5 && (Math.abs(x-65.2)<1 || Math.abs(x-50.8)<1)) return "";
  if(z< -66) return "grass";
  if(z>=43 && z<50 && x<116) return "";
  if(z>60 && z<73 && x<120 && !k.startsWith("bougain")) return "rhody";
  return border[k] ?? "";
}

function park(groups:Garden) {
  const put=(name:string,x:number,z:number,s:number,y=.14)=>{
    groups.get(name)!.places.push({p:[x,y,z],yaw:x+z*37,s});
  };
  for(const z of [-20.24,-22.61,-26.7,-28.76,-35.42,-38.7,-42.08,-44.2]) put("white",77.53,z,.86);
  for(const z of [-18.81,-22.1,-24.19,-27.86,-35.79,-39,-41.37,-44.92]) put("rhody",78.62,z,.91);
  for(const z of [-20.69,-23.73,-25.13,-27.42,-36.92,-37.32,-39.8,-42.82]) put("harbor-fern",77.72,z,.78);
}

/** What was planted for the other town becomes this one's (bit by bit). */
export function* inAutumn(land:Planted,tier:Tier):Generator<void,Planted> {
  const pc=tier==="pc",groups:Garden=new Map();
  const old:Planted["kinds"]=[];
  for(const [k,q] of land.kinds) {
    if(k.includes("-") && (k.startsWith("harbor-") || /^(pine|maple|oak|birch)-/.test(k))
      || k.startsWith("cut") || k==="canes") groups.set(k,q);
    else old.push([k,q]);
  }
  yield; hedges(pc,groups); yield;
  const add=(name:string,q:Place)=>groups.get(name)?.places.push(q);
  for(const [k,o] of old) {
    const row=k.replace(/\d+$/,"");
    for(const q of o.places) {
      const [x,,z]=q.p;
      if(woodland.test(k)) {
        if(!treeAt(x,z)) add(canopy(x,z),{...q,paint:0,near:Math.min(q.near??1,.58)});
      } else if(row in climber) {
        // The old walls behind the cottages have gone. Only keep live trellises.
        if(!CLIMBERS.some(([u,,v])=>Math.hypot(u-x,v-z)<2.3)) continue;
        add(climber[row],q);
      } else if(row.startsWith("boxes")) add("daisy",q);
      else if(young.test(k)) {
        // Short, wind-bent grass in the sand below the harbour wall.
        if(z< -66 && typeof q.s!=="number") {
          q.s[1]*=.64;
          q.lean=[.23+.065*Math.sin(x),.09];
        }
        add(shrub(x,z,row),q);
      }
    }
  }
  yield; park(groups);
  borders(groups,pc); yield;
  copse(groups,pc); yield;
  verges(groups,pc,land.beds); yield;
  pond(groups,pc);
  for(const [name,q] of groups) {
    if(!q.big) continue;
    yield; prune(q,name,pc);
    for(const place of q.places) {
      const [x,,z]=place.p;
      if(!treeAt(x,z)) continue;
      // The trees by the old light were limbed up to see the sea from the walk.
      if(x===82.4 && z===-39.4) { place.s=[1.29,1.82,1.29]; place.lean=[.097,.029]; }
      if(x===83.3 && z===-36.4) { place.s=[1.07,1.56,1.06]; place.lean=[.058,.026]; }
      if(x===92.1 && z===-61.8) { place.s=[.71,.82,.71]; place.lean=[.142,.042]; }
      // Cut back the side that faces the petrol station roof.
      if(x===107.8 && z===1) { place.s=[.93,.99,.47]; place.lean=[.016,-.105]; place.yaw=0; }
      if(z===-67.2) { place.lean=[0,0]; place.yaw=0; place.p[1]=.018; }
      if(z===-2.3 || z===43.5 || x===130.6 || z===-61.8) {
        if(typeof place.s!=="number") place.s[2]=Math.min(place.s[2],.79);
      }
      if(x>129 && x<133 && z>6 && z<12) place.p[1]=.704;
    }
  }
  for(const p of land.far) p[5]=woodland.test(p[5])?canopy(p[0],p[2]):p[5]==="dark0"?"rhody":"box";
  land.kinds=[...groups];
  land.beds=land.beds.filter(([x,z,,,,rim])=>treeAt(x,z) || (!rim || z<43 || z>50) && !(x===126.6 && z===4.68));
  // Keep the iron frames inside the walks and pool deck, clear of the
  // fence and with enough earth for each trunk to flare.
  for(const [x,z,a,b,turn] of wells) {
    const i=land.beds.findIndex(t=>t[0]===x && t[1]===z && t[5]===.022);
    if(i>=0) land.beds[i]=[x,z,a,b,turn,.015];
  }
  land.leafy=land.leafy.filter(q=>!westBed(q.x,q.z) && !(q.z>=43 && q.z<50 && q.x<116)
    && !(q.c[0]===.82 && q.c[1]===.05 && q.c[2]===.34));
  for(const q of land.leafy) {
    // Leave no invisible trunk in the beach grass.
    if(q.z< -66) {
      q.core=0;
      q.h*=.64;
      q.r=Math.min(q.r,q.h*.75);
    }
    q.c=q.h>.7?[.185,.14,.054]:[.24,.16,.069];
  }
  // Let monarchs settle on the new flowers. Keep the old woody centres
  // wherever there were shrubs and leave the soft plants walkable.
  const brush=new Map(land.leafy.map(p=>[p.x+","+p.z,p]));
  for(const [k,h,w] of [["harbor-aster",.39,.26],["harbor-mum",.41,.29],
    ["harbor-rust",.41,.29],["white",.46,.36],["harbor-hydrangea",.84,.4]] as const) {
    for(const {p:[x,y,z],s} of groups.get(k)?.places??[]) {
      if(x< -112 || x>182 || z>95) continue;
      const q=brush.get(x+","+z),sy=typeof s==="number"?s:s[1];
      const flower={x,y,z,h:h*sy,r:w*(typeof s==="number"?s:s[0]),core:q?.core??0,c:[.54,.29,.135] as [number,number,number]};
      if(q) Object.assign(q,flower);
      else land.leafy.push(flower);
    }
  }
  return land;
}
