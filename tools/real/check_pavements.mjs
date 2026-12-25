// bash tools/real/heavy.sh node tools/real/check_pavements.mjs --fresh
// Without --fresh, use the map on disk. --before looks at HEAD and its map.
// A path to a separate copy of ways.json works too.
// EDITION=en looks at Maple Harbor: its own files take the place of the shared ones.
// Watch the builders at work in memory. This also sees things drawn in a house's own
// coordinates, and both families of bikes and crates. Nothing goes into the game.
import { Vector3 } from "three";
import { build, transformSync } from "esbuild";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { relative } from "node:path";
import { parseAst } from "rolldown/parseAst";
import { createRequire } from "node:module";
import { overlayFile } from "../edition-overlay.mjs";
const option = process.argv[2], before = option === "--before";
const require = createRequire(import.meta.url), maple = process.env.EDITION === "en";
const edition = { name: "edition", setup(b) {
  if (maple) b.onResolve({ filter: /^[.@]/ }, async ({ path, importer, resolveDir, kind, pluginData }) => {
    if (pluginData === "asked") return;
    const r = await b.resolve(path, { importer, resolveDir, kind, pluginData: "asked" }), own = overlayFile(r.path, "en", importer);
    return own ? { path: own } : r;
  });
} };

// Stop the map maker before it writes anything. Check that the landmarks we
// splice at are still there, in case the map maker changes.
async function preview() {
  const src = fs.readFileSync("tools/real/walkmap.ts", "utf8");
  const a = src.indexOf("if (process.argv[1]?.endsWith("), b = src.indexOf("function main() {"), c = src.indexOf("fs.writeFileSync(OUT");
  if (a < 0 || a >= b || b >= c) throw Error("Check the entry and output of walkmap.ts");
  const contents = src.slice(0,a) + src.slice(b,c) + "return JSON.stringify(file); } export default main();";
  const built = await build({stdin:{contents,loader:"ts",resolveDir:process.cwd()+"/tools/real"},
    platform:"node",bundle:true,format:"cjs",write:false,plugins:[edition],define:{"import.meta.url":JSON.stringify(import.meta.url),"import.meta.env.DEV":"false"}});
  const lib = {exports:{}};
  new Function("module","exports","require",built.outputFiles[0].text)(lib,lib.exports,require);
  return lib.exports.default;
}
const map = option === "--fresh" ? await preview() : before ? execFileSync("git", ["show",`HEAD:src/${maple ? "editions/en/" : ""}game/real/town/ways.json`],{encoding:"utf8",stdio:["ignore","pipe","pipe"]}) : option ? fs.readFileSync(option,"utf8") : null;
const names = new Set("bike trike scooter bin drum bench mono stool chair pot aBoard crate crates boxes carton ironPost castLamp guard hydrant cone table tinTable cart letterBox cabinet rack chest jug suitcase parkBench litterBasket mailbox sandwich barrel cafeTable".split(" "));
const result = await build({ stdin: { contents: `
  export {buildTown} from "./src/game/real/town/build";
  export {LOTS,PARKED} from "./src/game/real/town/plan";
  export {townsfolk} from "./src/game/real/town/people";
  export {townGround} from "./src/game/real/town/solid";
  export {Kit} from "./src/game/real/kit";`, resolveDir: process.cwd() },
  platform: "node", bundle: true, write: false, format: "cjs", logLevel: "error", plugins: [edition, {
    name: "pavement", setup(b) {
      if (map) b.onLoad({filter:/town\/ways\.json$/}, () => ({contents:map,loader:"json"}));
      b.onLoad({ filter: /real\/((town|maple)\/[\w-]+|street)\.ts$/ }, ({path}) => {
        let s = before ? execFileSync("git", ["show","HEAD:"+relative(process.cwd(),path)],{encoding:"utf8",stdio:["ignore","pipe","pipe"]}) : fs.readFileSync(path,"utf8");
        // Separate each seat of a terrace table and each loop of a cycle stand.
        if (path.endsWith("west.ts")) s=s.replace(/(const racks = .*?i\+\+\) )(k\.tube\(.*?\));/, '$1watch("rack",k,()=>$2);');
        if (path.endsWith("parts.ts")) s=s.replace("() => { const t = hex(cols[", '() => watch("chair", k, () => { const t = hex(cols[').replace("}));\n    if (parasol)", "})));\n    if (parasol)");

        s = transformSync(s,{loader:"ts"}).code;
        const tree = parseAst(s), marks = [];
        function visit(n) {
          if (n?.type==="CallExpression" && names.has(n.callee.name) && n.arguments.length > 1) {
            const a=n.arguments[0], k=path.endsWith("props.ts") && n.callee.name==="chair" ? "k" : s.slice(a.start,a.end);
            if (/^(k|q|c|K\.\w+|k\(x, z\))$/.test(k)) {
              marks.push([n.start, `watch("${n.callee.name}",${k},()=>`],[n.end,")"]);
            }
          }
          if (n?.type) for(const v of Object.values(n)) if(Array.isArray(v)) v.forEach(visit); else if(v?.type) visit(v);
        }
        visit(tree);
        for (const [i,t] of marks.sort((a,b)=>b[0]-a[0])) s=s.slice(0,i)+t+s.slice(i);
        return {contents:s,loader:"ts"};
      });
    }
  }] });
let carrying=false;
const objects=[], used=new Set();
function watch(name,k,fn) {
  if (!k?.pieces) return fn();
  if (name==="jug" && carrying) return fn();
  const last=carrying;
  if (name==="trike") carrying=true;
  const start=k.pieces.length, out=fn(), ps=k.pieces.slice(start).filter(p=>!used.has(p));
  carrying=last;
  ps.forEach(p=>used.add(p));
  if(ps.length) add(name,ps);
  return out;
}
const lib={exports:{}};
new Function("module","exports","require","watch",result.outputFiles[0].text)(lib,lib.exports,require,watch);
const {buildTown,townsfolk,townGround,Kit}=lib.exports;
const cross=([x,z],[a,b],[c,d])=>(a-x)*(d-z)-(b-z)*(c-x);
function hull(points) {
  const half = a => { const h=[]; for(const p of a) {while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=0) h.pop();h.push(p)} return h.slice(0,-1) };
  points.sort(([x,z],[a,b])=>x-a||z-b);
  return half(points).concat(half(points.reverse()));
}
function add(name,ps) {
  const pts=[];let y=9,top=-9,x=1e3,z=1e3,X=-1e3,Z=-1e3;
  for(const p of ps) for(let j=0;j<p.pos.length;j+=3) {
    const a=p.pos[j],h=p.pos[j+1],b=p.pos[j+2];
    if(h>2.04||h<-.1)continue;
    y=Math.min(y,h);top=Math.max(top,h);
    x=Math.min(x,a);z=Math.min(z,b);X=Math.max(X,a);Z=Math.max(Z,b);pts.push([a,b]);
  }
  if(y>.66||top<.29||pts.length<3)return;
  const u=(x+X)/2,v=(z+Z)/2;
  objects.push({name,x,z,X,Z,u,v,y,top,pts:hull(pts),label:name+"("+u.toFixed(2)+","+v.toFixed(2)+")"});
}
// Other posts, from street signs to timber uprights. Keep all faces of a post together.
const parts=[];
for (const shape of ["box","tube","lathe"]) {
  const f=Kit.prototype[shape];
  Kit.prototype[shape]=function(...args) {
    const i=this.pieces.length,out=f.apply(this,args);
    parts.push(this.pieces.slice(i));
    return out;
  };
}
buildTown();
for(const ps of parts) {
  if(!ps.length||used.has(ps[0]))continue;
  const p=ps.flatMap(q=>q.pos), extent=i=>{const a=p.filter((_,j)=>j%3===i);return [Math.min(...a),Math.max(...a)]};
  const [a,b]=extent(1); if(a>.33||b<.78)continue;
  const [x,X]=extent(0),[z,Z]=extent(2),w=Math.max(X-x,Z-z);
  if(w>.62||w<.025)continue;
  const bin=ps[0].mat==="steel"&&w>.56&&b<1.1;
  const bollard = ps[0].mat==="steel" && b-a>=.68 && w<=.19 && ps[0].pos.length>36;
  if(!bin&&!bollard&&(w>.36||b<1.45)) continue;
  // Include the plan of a pole even if its second end is above a person's head.
  add(bin?"bin":"post",ps.map(q=>({pos:q.pos.map((v,i)=>i%3===1?Math.min(2,v):v)})));
}
// Separate whole outlines on each edge normal. A shared plan only matters
// where the two objects also share a height. Ignore contact on a shelf.
const edges=p=>p.map((a,i)=>[a,p[(i+1)%p.length]]);
const separate=(A,B,gap)=>edges(A).some(([a,b])=>B.every(p=>cross(a,b,p)<=-gap*Math.hypot(a[0]-b[0],a[1]-b[1])));
const apart=(a,b,r)=>a.x>b.X+r||a.X<b.x-r||a.z>b.Z+r||a.Z<b.z-r;
// A jamb and the pilaster beside it belong to the wall of the same house.
const inWall=(o,l)=>Math.abs(Math.max(Math.abs(o.u-l.x)-l.w/2,Math.abs(o.v-l.z)-l.d/2))<.25;
const hits=new Set();
for(const [i,a] of objects.entries()) for(const b of objects.slice(i+1)){
  if(apart(a,b,.61)||a.y>=b.top-.015||b.y>=a.top-.015) continue;
  // Joined fence posts, a shade pole through its table and crates stacked on their rims.
  const d=Math.hypot(a.u-b.u,a.v-b.v);
  if(a.name==="post"&&b.name==="post"&&(d<.16||lib.exports.LOTS.some(l=>inWall(a,l)&&inWall(b,l))))continue;
  if(a.name==="tinTable"&&b.name==="post"&&d<.02)continue;
  if(a.name==="crate"&&b.name==="crate"&&d<.06&&Math.abs(a.y-b.y)>=.235)continue;
  const pair=[a.name,b.name].sort().join("/");
  const gap = pair==="bench/mono" ? .24 : pair==="bike/bin" ? .6 : pair==="post/post" ? 0 : .015;
  if(!separate(a.pts,b.pts,gap)&&!separate(b.pts,a.pts,gap)) hits.add(a.label+" / "+b.label);
}
// Check the segments between samples as well as the samples themselves.
// Keep a little more room for passing the wide trikes.
const paths=new Set(),routes=new Set(),dist=new Map();
const point=([x,z],[a,b],[c,d])=>{
  const dx=c-a,dz=d-b,t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a-dx*t,z-b-dz*t);
};
// The sample takes its walk before the cars arrive. In play they can already be there.
const parked = lib.exports.PARKED.map(([model,x,z,rot])=>({model,x,z,rot}));
for(const cars of [[],parked]) for(const phone of [false,true]) for(const s of townsfolk(phone,townGround(()=>cars).resolve)){
  if(!s.way||routes.has(s.way))continue;
  routes.add(s.way);
  for(const [a,b] of edges(s.way)){
    const line={x:Math.min(a[0],b[0]),X:Math.max(a[0],b[0]),z:Math.min(a[1],b[1]),Z:Math.max(a[1],b[1])};
    for(const o of objects){
      const r=o.name==="trike" ? .65 : .36;
      if(apart(o,line,r)||separate(o.pts,[a,b],r)||separate([a,b],o.pts,r)) continue;
      const d=!separate(o.pts,[a,b],0)&&!separate([a,b],o.pts,0)?0:Math.min(...edges(o.pts).map(([p,q])=>Math.min(point(a,p,q),point(b,p,q),point(p,a,b),point(q,a,b))));
      if(d<r) {
        paths.add(o.label);
        if(!dist.has(o.label)||dist.get(o.label)[0]>d)dist.set(o.label,[d,a,b]);
      }
    }
  }
}
console.log(objects.length,"objects",routes.size,"routes across both tiers with and without parked cars");
console.log([...new Set(objects.map(o=>o.name))].sort().map(n=>n+" "+objects.filter(o=>o.name===n).length).join(", "));
console.log("Objects:",hits.size,...hits);
console.log("Paths:",paths.size);
for(const [id,[d,a,b]] of dist) console.log(id, d.toFixed(3), a.map(x=>+x.toFixed(2)),b.map(x=>+x.toFixed(2)));
// The gap between Tijeras and Hilos was a through way for the player.
const ground = townGround();
let blocked = false;
for (const dir of [-1, 1]) {
  const p = new Vector3(-16.58, .152, dir < 0 ? 5 : -.6);
  for (let i = 0; i < 110; i++) ground.move(p, 0, .06 * dir, .30, .30, .045);
  const passed = dir > 0 ? p.z > 5 : p.z < 0;
  console.log("Salon passage", dir > 0 ? "in" : "out", passed ? "clear" : "blocked", p.x.toFixed(2), p.z.toFixed(2));
  if (!passed) blocked = true;
}
process.exitCode = hits.size || paths.size || blocked ? 1 : 0;
