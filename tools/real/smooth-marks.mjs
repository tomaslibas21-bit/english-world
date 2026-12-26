// A cross-check if Chrome dropped the beginning of Tracing. Find the picture marks again in the V8 CPU profile.
// node tools/real/smooth-marks.mjs PROFILE.json [SAVE.json flight=... hall=... etc., indices starting with click 0]
import fs from "node:fs";
import { samples } from "./smooth-times.mjs";

const data = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), { profile: p, main } = data;
const nodes = new Map(p.nodes.map(n => [n.id,n]));
const node = id => nodes.get(id), name = id => node(id).callFrame.functionName;
const root = p.nodes.find(n => n.callFrame.functionName === "(root)");
const pic = root.children.find(k => name(k) === "picture");
const mark = node(pic).children.find(k => name(k) === "mark");
const skip = new Set([pic, ...node(pic).children, ...root.children.filter(i => name(i).startsWith("("))]);
const order = samples(p), times = [], marks = [], more = [];
let newCall = true, count = 0;
for (const { id, t } of order) {
  if (!skip.has(id)) newCall = true;
  if (id === mark) {
    count++;
    if (newCall) times.push(t);
    else more.push([t - times.at(-1),times.length,t]);
    newCall = false;
  } else if (name(id) === "mark" && !node(id).callFrame.url) marks.push(t);
}
const expected = count - node(mark).hitCount;
console.log("forced picture samples", expected, "separate calls", times.length);
console.log("other marks", marks.length, marks[0], marks.at(-1));
if (main.length) {
  const match = main.filter(m => m[0].startsWith("smooth:")).slice(1,-1);
  let i = 0;
  const error = match.map(m => {
    while (i+1 < times.length && Math.abs(times[i+1]-m[2]) < Math.abs(times[i]-m[2])) i++;
    return Math.abs(times[i] - m[2]);
  }).sort((a,b) => a-b);
  console.log("trace", match.length, "nearest mark error, µs, p50 p95 max", ...[0.5,0.95,1].map(q => error[Math.floor((error.length-1)*q)]));
}
const out = process.argv[3];
if (out) {
  const parts = new Map(process.argv.slice(4).map(s => { const [part,i] = s.split("="); return [+i,part]; }));
  if (marks[0] >= times[0] || marks.at(-1) <= times.at(-1)) throw Error("Need click and end");
  const list = [["smooth:start:0",0,marks[0]]];
  let part = "start", no = 0;
  times.forEach((t,i) => {
    if (parts.has(i+1)) { part = parts.get(i+1); no = 0; }
    list.push(["smooth:" + part + ":" + ++no,0,t]);
  });
  list.push(["smooth:end:0",0,marks.at(-1)]);
  fs.writeFileSync(out, JSON.stringify({ ...data, main: list, recovered: true }));
  fs.writeFileSync(out + ".times", list.map((m,i) => [i,(m[2]-p.startTime)/1e6,m[0]].join(" ")).join("\n"));
  console.log("longest groups", more.sort((x,y) => y[0]-x[0]).slice(0,5));
}
