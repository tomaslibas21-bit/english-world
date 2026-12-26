// Match the Profiler clock to picture marks from Tracing (both monotonic microseconds). Ordinary costs and every long picture.
// node tools/real/smooth-list.mjs OUT.json [--detail] [--top] [--of=flight] [--build=BUILD] [--routes]
import fs from "node:fs";
import { samples } from "./smooth-times.mjs";
const { profile: p, main } = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const only = process.argv.find(s => s.startsWith("--of="))?.slice(5);
const marks = main.filter(m => m[0].startsWith("smooth:")), nodes = new Map(), parent = new Map();
for (const n of p.nodes) { nodes.set(n.id, n.callFrame); for (const k of n.children ?? []) parent.set(k, n.id); }
if (marks.length < 2) throw Error("No picture marks");
// V8 calls Skeleton.update just "update". Identify it in the named build, including
// the matrix multiplications it calls. Other transforms go to the matrix column.
const build = process.argv.find(s => s.startsWith("--build="))?.slice(8);
const skeleton = new Set();
if (build) for (const file of fs.readdirSync(build + "/assets").filter(s => s.endsWith(".js"))) {
  const code = fs.readFileSync(build + "/assets/" + file, "utf8");
  const start = code.indexOf("var Skeleton = class Skeleton {");
  if (start < 0) continue;
  const line = code.slice(0,code.indexOf("\n\tupdate() {",start)).split("\n").length;
  for (const [id,f] of nodes) if (f.functionName === "update" && f.url.endsWith("/" + file) && f.lineNumber === line) skeleton.add(id);
}
const names = new Map();
function name(id) {
  if (names.has(id)) return names.get(id);
  const stack = [];
  for (let k = id; k; k = parent.get(k)) stack.push(skeleton.has(k) ? "Skeleton.update" : nodes.get(k).functionName);
  const f = stack[0], has = re => stack.some(x => re.test(x));
  const group = f === "(idle)" ? "idle" : f === "(garbage collector)" ? "GC" : f === "(program)" ? "browser"
    : has(/^(buffer(Sub)?Data|tex(Sub)?Image[23]D|texStorage[23]D|generateMipmap|compressedTex.*|uploadTexture|initTexture)$/) ? "upload"
    : has(/^(compile|linkProgram|compileShader|getProgramParameter|getShaderParameter|WebGLProgram|onFirstUse|getActiveAttrib|getActiveUniform|shaderSource|isReady)$/) ? "shader"
    : has(/^(parse|JSON.parse|JSONParse)$/) ? "parse"
    : stack.includes("Skeleton.update") ? "bones"
    : has(/^(updateMatrixWorld|updateMatrix|updateWorldMatrix|compose|multiplyMatrices)$/) ? "matrix"
    : has(/^(pose|stroll|sample|stepped|planted|skeleton|updateSkeleton|computeBoneTexture|skin|skinning|deform|bones)$/) ? "bones"
    : has(/^(choose|behind|hidden|meets|sortHouses|projectObject|intersectsSphere|intersectsObject|intersectsBox|setFromProjectionMatrix)$/) ? "cull"
    : has(/^(setProgram|upload|setValue.*|uniform.*|WebGLUniforms.*|refresh.*Uniforms)$/) ? "uniform"
    : has(/^(paintSigns|paintSheets|measureText|fillText|drawImage|getImageData|putImageData|strokeText)$/) ? "paint"
    : has(/^(bits|atOnce|pictures|townShapes|pack|unpack|packing|shaped|refined|some|making|briefly|makeRoom|prepare|read|decode)$/) ? "build"
    : has(/^(render.*|WebGLRenderer.*|draw.*|setupVertexAttributes|setup)$/) ? "draw"
    : has(/^(runFrame|onAnimationFrame)$/) ? "game" : "other";
  const item = { group, leaf: stack.find(x => x && x !== "(root)") || "anonymous", path: stack.filter(Boolean).slice(0,5).join(" < ") };
  names.set(id, item); return item;
}
const add = (o,k,v) => { o[k] = (o[k] ?? 0) + v; };
const top = o => Object.entries(o).sort((a,b) => b[1] - a[1]);
const frames = new Map(), paths = Object.create(null);
const order = samples(p);
let time = p.startTime, i = 0;
for (let j = 0; j + 1 < marks.length; j++) {
  const [,part,no] = marks[j][0].split(":"), a = marks[j][2], b = marks[j+1][2], groups = {}, leaves = Object.create(null);
  let ms = 0;
  while (time < b && i < order.length) {
    const end = order[i].t, d = (Math.min(b,end) - Math.max(a,time)) / 1000;
    if (d > 0) {
      const { group, leaf, path } = name(order[i].id);
      if (group !== "idle") {
        ms += d; add(groups,group,d); add(leaves,leaf,d);
        if (!only || part === only) add(paths,path,d);
      }
    }
    if (end > b) break;
    time = end; i++;
  }
  if (only && part !== only) continue;
  if (!frames.has(part)) frames.set(part, []);
  frames.get(part).push({ no, ms, groups, leaves });
}
if (process.argv.includes("--routes")) {
  const groups = [...frames.entries()];
  frames.clear();
  for (const [label,match] of [["after start",/^(?!start)/], ["flight",/^flight/], ["on foot",/^run-/], ["in car",/^car-/], ["rooms",/^(sunny-cup|bank|market)$/]]) {
    const pool = groups.filter(([part]) => match.test(part)).flatMap(([,all]) => all);
    if (pool.length) frames.set(label,pool);
  }
}
const columns = "bones matrix cull uniform GC upload shader parse paint build draw game browser other".split(" ");
console.log("| Part | n | p50 | p95 | max | >12 | >28.8 | " + columns.join(" | ") + " |");
console.log("|---".repeat(7 + columns.length) + "|");
for (const [part, all] of frames) {
  const s = all.slice().sort((x,y) => x.ms-y.ms), n = s.length, q = k => s[Math.floor((n-1)*k)].ms.toFixed(1);
  const mid = s.slice(Math.floor(n/4), Math.ceil(n*3/4));
  console.log("| " + [part,n,q(0.5),q(0.95),q(1),s.filter(x => x.ms > 12).length,s.filter(x => x.ms > 28.8).length,
    ...columns.map(k => (mid.reduce((t,x) => t+(x.groups[k] ?? 0),0)/mid.length).toFixed(1))].join(" | ") + " |");
}
if (process.argv.includes("--detail")) for (const [part, all] of frames) {
  const over = all.filter(x => x.ms > 12);
  if (!over.length) continue;
  console.log("\n<details><summary>" + part + " (" + over.length + ")</summary>\n\n```");
  for (const x of over) {
    const reason = top(x.groups).slice(0,2).map(([k,v]) => k + " " + v.toFixed(1)).join(", ");
    const leaves = top(x.leaves).filter(([k]) => !k.startsWith("(")).slice(0,2).map(([k]) => k);
    console.log(x.no, x.ms.toFixed(1), reason, ...leaves);
  }
  console.log("```\n\n</details>");
}
if (process.argv.includes("--top")) for (const [k,v] of top(paths).slice(0,40)) console.log(v.toFixed(1), k);
