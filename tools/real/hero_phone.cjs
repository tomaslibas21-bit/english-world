// Rebuild the two optional phone index tables after hero_pack.py.
// Run node tools/real/hero_phone.cjs from the repository root.
// Add --check to verify both shipped packs without changing them.
// SEASON=fall: Maple Harbor's packs in public/real-en, made with that edition's own files.
// No renderer is needed. Use the same preparation of the body and cloth
// as makeHero up to the last garment, including its shape corrections.
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const esbuild = require("esbuild");
const check = process.argv.includes("--check"), fall = process.env.SEASON === "fall";
// Maple Harbor's version of a file of the realistic look, if it has one (as tools/edition-overlay.mjs does for the page).
const overlay = {name:"maple-harbor",setup(b) {
  const src=path.resolve("src"), shared=path.join(src,"game/real")+path.sep, own=path.join(src,"editions/en/game/real");
  b.onResolve({filter:/^(\.|@\/)/},args => {
    const at=args.path.startsWith("@/") ? path.join(src,args.path.slice(2)) : path.resolve(args.resolveDir,args.path);
    const file=[at,at+".ts",at+".tsx",path.join(at,"index.ts")].find(f=>fs.existsSync(f) && fs.statSync(f).isFile());
    if (!file) return;
    const mine=file.startsWith(shared) ? path.join(own,file.slice(shared.length)) : "";
    return mine && mine!==args.importer && fs.existsSync(mine) ? {path:mine} : {path:file};
  });
}};

function reduce(f,t,A,B,alive,share) {
  let n=0;
  for (const u of t) n=Math.max(n,u+1);
  const offset = 20+Math.ceil(alive.length/8);
  const data = Buffer.alloc(offset+4*n);
  data.writeUInt32LE(offset,4);
  data.writeUInt32LE(f.length,8);
  data.writeDoubleLE(share,12);
  const seen = new Uint8Array(n);
  let k=0, size=0;
  // A seam can have different reductions on either side. Index by UV.
  function corner(i,j) {
    const u=t[i], dv=A[j]-f[i], dt=B[j]-u;
    if (Math.abs(dv)>32767 || Math.abs(dt)>32767) throw Error("Oversized phone index");
    const q=offset+u;
    const values=[dv&255,(dv>>8)&255,dt&255,(dt>>8)&255];
    for (let m=0;m<4;m++) {
      if (seen[u] && data[q+m*n]!==values[m]) throw Error("Conflicting UV seam " + u);
      data[q+m*n]=values[m];
    }
    seen[u]=1;
  }
  function triangle(a,b,c) {
    if (alive[k]) {
      data[20+(k>>3)] |= 1<<(k&7);
      corner(a,3*k); corner(b,3*k+1); corner(c,3*k+2);
      size+=4;
    }
    k++;
  }
  for (let i=0;i<f.length;i+=4) {
    triangle(i,i+1,i+2);
    if (f[i+2]!==f[i+3]) triangle(i,i+2,i+3);
  }
  if (k!==alive.length) throw Error("Triangle count mismatch");
  data.writeUInt32LE(size);
  return data;
}

async function build() {
  const THREE = await import("three");
  const root=path.resolve("src/game/real");
  const {outputFiles} = await esbuild.build({
    entryPoints:[path.join(root,"hero.ts")], bundle:true, platform:"node",
    format:"cjs", loader:{".woff2":"empty"}, write:false, external:["three","three/*"], logLevel:"error",
    define:{"import.meta.env.DEV":"false","import.meta.env.PROD":"false"},
    plugins:[{name:"mobile-geometry",setup(b) {
      // Use the real simplifier, even when the input already has tables.
      // Capture the surviving triangles before duplicate corners are removed.
      b.onResolve({filter:/^\.\/hero-thin$/},()=>({path:"capture",namespace:"phone"}));
      b.onLoad({filter:/.*/,namespace:"phone"},()=>({
        resolveDir:root,
        contents:`
          import { thin, phoneFaces as decode } from "./hero-thin.ts";
          export { thin };
          export function phoneFaces(pack,part,p,f,t,share,care) {
            let record;
            const live = thin(p,f,t,share,care,(A,B,alive)=>{ record = [A,B,alive]; });
            const bytes = bakeMobile(part,f,t,...record,share);
            // Exercise the runtime decoder on the new table before publishing it.
            const packed = decode({has:()=>true,bytes:()=>bytes},part,p,f,t,share,()=>{
              throw Error("Unexpected simplifier fallback: " + part);
            });
            for (const key of ["f","t"]) {
              const a=live[key], b=packed[key];
              if (a.length!==b.length || a.some((x,i)=>x!==b[i]))
                throw Error("Invalid phone table: " + part + " " + key);
            }
            if (complete()) throw finished;
            return live;
          }`,
      }));
    }},...(fall ? [overlay] : [])],
  });
  const nop=()=>{}, ctx=new Proxy({},{get:()=>nop});
  global.document={createElement:()=>({getContext:()=>ctx})};
  global.window={devicePixelRatio:1,location:{search:""},addEventListener:nop};
  global.location=window.location;
  global.fetch=async p=>new Response(fs.readFileSync(p));
  THREE.TextureLoader.prototype.load=(_,done)=>done(new THREE.Texture({width:1280,height:960}));
  const renderer={getClearColor:()=>new THREE.Color(), getClearAlpha:()=>1,
    setClearColor:nop,clear:nop,setRenderTarget:nop,getRenderTarget:()=>null,render:nop};
  const mod={exports:{}};
  // Give the bundled game and the loader above the same Three module.
  const load = id => id==="three" ? THREE : require(id);
  let capture, pending;
  const finished = Symbol("Body and wardrobe complete");
  new Function("require","module","exports","bakeMobile","complete","finished",outputFiles[0].text)(
    load,mod,mod.exports,(...args)=>capture(...args),()=>!pending.size,finished);

  for(const who of ["woman","man"]) {
    const base=fall ? "public/real-en/" : "public/real/", file=base+"hero-"+who+".bin";
    const source=zlib.gunzipSync(fs.readFileSync(file)), length=source.readUInt32LE(0);
    const info=JSON.parse(source.subarray(4,length+4));
    let end=source.length-4-length;
    for (const [k,v] of Object.entries(info.arrays)) if (k.endsWith("_mobile")) {
      end=Math.min(end,v[0]);
      delete info.arrays[k];
    }
    const original=source.subarray(4+length,4+length+end);
    const extra=[];
    pending = new Set(["skin", ...Object.keys(info.cloth)]);
    capture=(part,...args)=>{
      if (!pending.delete(part)) throw Error("Unexpected phone shape " + part);
      const data=reduce(...args);
      info.arrays[part+"_mobile"]=[end,data.length,"uint8"];
      extra.push(data);
      end+=data.length;
      return data;
    };
    try {
      await mod.exports.makeHero(renderer,"phone",who,mod.exports.heroFiles(base,who));
    } catch (e) {
      // Stop before fabric textures and the groom would need a GL context.
      if (e!==finished) throw e;
    }
    if (pending.size) throw Error("Missing phone shape " + [...pending]);
    const head=Buffer.from(JSON.stringify(info)), size=Buffer.alloc(4);
    size.writeUInt32LE(head.length);
    const raw=Buffer.concat([size,head,original,...extra]);
    if (check) {
      if (!raw.equals(source)) throw Error("Rebuild phone tables in " + file);
      console.log(who,extra.length,"phone tables match the live meshes");
      continue;
    }
    const out=zlib.gzipSync(raw,{level:9});
    console.log(who,fs.statSync(file).size,"->",out.length);
    fs.writeFileSync(file+".tmp",out);
    fs.renameSync(file+".tmp",file);
  }
}
build().then(()=>process.exit(0), e=>{ console.error(e); process.exit(1); });  // (the bundler would keep the process open)
