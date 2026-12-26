// The Corner Pocket, Maple Harbor. The game places the balls and cues on this exact table.
// The camera for a shot looks past the three lamps over the far half of the felt.
import { FELT } from "@/game/real/games/felt";
import { paintCabinetArt } from "@/game/arcade/art";
import { CABINETS, CABINET_Z, type Cabinet } from "@/game/arcade/cabinets";
import { HALF_LENGTH, HALF_WIDTH, POCKETS } from "@/game/billiards/physics";
import { FELT_Y } from "@/game/billiards/table";
import type { Spot } from "@/game/real/folk";
import { MORE } from "@/game/real/materials";
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { candle } from "@/game/real/rooms/eat";
import { banquette, BRASS, framed, glass, IRON, napkins, ruralChair, socket, stool, WHITE } from "@/game/real/rooms/furniture";
import { fit, inner, SERIF, plaque } from "@/game/real/rooms/letters";
import { ceiling, entrance, fan, floor, wall, type WallLook } from "@/game/real/rooms/parts";
import { hex, mul, type Draw, type Hole, type RGB, type RoomSet, type RoomSpec } from "@/game/real/rooms/set";
import { bin, broom, cardReader, cloth, crates as sodas, extinguisher, fuseBox, handCard, register, rubberMat, tipJar, wallFan } from "@/game/real/rooms/details";
import { round, soft, turned } from "@/game/real/rooms/shapes";
import { HARBOR, sash } from "../maple/in-parts";
import { ale, bottles, cooler, pretzels, raisedBar, sconce, taps, trim } from "../maple/r-pool-hall";
import { garage, lettering, photo, road, rules, scores } from "../maple/r-pool-hall-art";

const TEAL=hex("#243b32"),WOOD=hex("#67432e"),DARK=hex("#482d20"),CLARET=hex("#503027"),CORAL=hex("#a33525"),OCHRE=hex("#dba03c"),CREAM=hex("#f1e6cf"),BLACK=hex("#22201e"),GREEN=hex("#13603b");
type P2 = [number, number];
const H2 = Math.PI / 2;
const DART: Draw = (g, w) => { const c = w / 2; g.fillStyle = "#26221f"; g.fillRect(0, 0, w, w); const N = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]; for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + (i - 0.5) * 0.31416, b = a + 0.31416; for (const [r, q] of [[0.375, i % 2 ? "#2c7a52" : "#b7352c"], [0.352, i % 2 ? "#efe2c2" : "#1f1c1a"], [0.236, i % 2 ? "#2c7a52" : "#b7352c"], [0.214, i % 2 ? "#efe2c2" : "#1f1c1a"]] as [number, string][]) { g.fillStyle = q; g.beginPath(); g.moveTo(c, c); g.arc(c, c, r * w, a, b); g.fill(); } g.strokeStyle = "rgba(200,200,200,.7)"; g.lineWidth = w * 0.002; g.beginPath(); g.moveTo(c + Math.cos(a) * w * 0.035, c + Math.sin(a) * w * 0.035); g.lineTo(c + Math.cos(a) * w * 0.378, c + Math.sin(a) * w * 0.378); g.stroke(); g.fillStyle = "#e9e2d2"; g.font = `700 ${w * 0.052}px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(N[i]), c + Math.cos(a + 0.157) * w * 0.43, c + Math.sin(a + 0.157) * w * 0.43); } for (const [r, q] of [[0.036, "#2c7a52"], [0.016, "#b7352c"]] as [number, string][]) { g.fillStyle = q; g.beginPath(); g.arc(c, c, r * w, 0, 7); g.fill(); } };
const print = (id: Cabinet): Draw => (g, w, h) => { if (id==="road") return road(g,w,h); const [a, b] = [90, 207]; g.save(); g.scale(w / (b - a), h / 134); g.translate(-a, -1); paintCabinetArt(g, id); g.restore(); };
const marquee = (id: Cabinet): Draw => (g, w, h) => { const road = id === "road", q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, road ? "#ffe9a1" : "#d6ffe5"); q.addColorStop(1, road ? "#f6ac62" : "#82d9be"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = road ? "#a74535" : "#267879"; g.lineWidth = h * 0.03; g.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86); g.fillStyle = road ? "#692f27" : "#124744"; g.textAlign = "center"; g.textBaseline = "middle"; const L = road ? ["Desert", "Road"] : [CABINETS[id].title]; L.forEach((t, i) => fit(g, t, w / 2, h * (road ? 0.31 + i * 0.4 : 0.53), w * 0.72, h * (road ? 0.42 : 0.62), "Georgia, serif", "italic bold")); for (const x of [0.075, 0.925]) { g.save(); g.translate(w * x, h / 2); g.rotate(Math.PI / 4); g.fillRect(-h * 0.07, -h * 0.07, h * 0.14, h * 0.14); g.restore(); } };

export const billiards: RoomSpec = {
  id: "pool-hall", face: "s", h: 5.35, size: 1536, day: 3.4, polish: 0.48, views: { front: 24, left: 14, right: 14 },
  *build(R) {
    const inn = entrance(R, { w: 2.2, h: 2.6, frame: DARK, leaf: TEAL, mat: hex("#564731") }), front: Hole[] = [{ x: 1.15, y: 0.85, w: 2.1, h: 2.5 }, { x: 7.75, y: 0.85, w: 2.1, h: 2.5 }], left: Hole[] = [{ x: 2.7, y: 1.5, w: 1.5, h: 2.0 }, { x: 5.8, y: 1.5, w: 1.5, h: 2.0 }], right: Hole[] = [{ x: 2.2, y: 3.55, w: 1.9, h: 1.0 }, { x: 6.5, y: 3.55, w: 1.9, h: 1.0 }],
      L:WallLook = { mat:"plaster",tint:TEAL,lm:14,sockets:false,dado:{h:1.32,tint:hex("#503522"),mat:"oak",lm:14,rail:WOOD},skirt:{h:.14,tint:DARK,mat:"oak"},crown:WOOD };
    yield; wall(R,"back",[],L); yield; wall(R,"front",[inn,...front],L); yield; wall(R,"left",left,L); yield; wall(R,"right",right,L);
    yield; for(const [side,holes] of [["front",front],["left",left],["right",right]] as const) {
      for(const q of holes) sash(R,side,q,{pairs:side==="left"?1:2,lights:side==="right"?2:6,sill:.09,casing:HARBOR.cream,tint:HARBOR.putty});
    }
    yield; trim(R);
    yield; floor(R,"floorboards",{tint:hex("#835e43"),rot:true});
    yield; ceiling(R, { mat: "boards", tint: hex("#5c3516"), lm: 10, beams: { gap: 1.1, w: 0.14, h: 0.2, tint: hex("#4a240f") } });
    yield; yield* used(R);
    yield; yield* table(R); yield; yield* bar(R); yield; yield* cueWall(R); yield; yield* lounge(R); yield; yield* jukebox(R); yield; yield* machines(R); yield; yield* corner(R);
    yield; fan(R, 2.7, -1.9, { drop: 1.0, blades: WOOD });
  },
  people: folk(),
};

/** At the bar, and the traces of a hundred games. */
function* used(R:RoomSet): Generator<void, void> {
  const {k}=R,T=1.08;
  yield; rubberMat(k, -2.9, -4.78, 3.2, 0.26); yield; register(R, -4.52, T, -3.98, Math.PI - 0.1, { tint: [0.088, 0.08, 0.06], lines: ["Bar", "3 × Amber ale|18", "1 × Cider|5", "2 × Pretzels|6"] }); yield; tipJar(R, -3.32, T, -4.36, "Jukebox fund"); yield; cloth(k, -2.7, T, -4.32, 0.5, hex("#b9c2b0")); yield; cardReader(k, -2.05, T, -4.3, 0.2);
  yield; cooler(R); R.solids.push([2.15,-5,2.95,-4.3]);
  yield; sodas(k,1.72,-4.74,.05,TEAL,2,{full:true,glass:[.1,.02,.01]}); R.solids.push([1.45,-5,1.98,-4.5]);
  yield; R.wall("front",()=>{
    framed(k,5.5,3.54,1.87,1.184,R.pic(1.87,1.184,scores,490),DARK,{f:.05});
    k.box("oak",5.5,2.865,.05,1.971,.033,.097,{tint:DARK,lm:4,bevel:.005,skip:"n"});
    for(const [i,x] of [4.97,5.18].entries()) k.box("lacquer",x,2.898,.063,.065,.016,.018,{tint:i?CORAL:WHITE,lm:1});
  });
  yield; R.wall("left",()=>{
    photo(R,7.92,2.42,.51,.388,2); photo(R,8.57,2.654,.422,.318,1); photo(R,8.59,2.108,.446,.338,10);
    wallFan(k,5,3.55,{tint:hex("#574739")});
  });
  yield; R.wall("right",()=>{
    const r=rng(23);
    for(let i=0;i<42;i++){
      const a=r()*6.28,d=.48+r()*r()*.32,x=5.02+Math.cos(a)*d,y=2.05+Math.sin(a)*d*.89;
      if(y<1.38) continue;
      k.box("rubber",x,y,.001,.005,.006,.003,{tint:BLACK,lm:.3,noCast:true});
    }
    framed(k,4.211,2.37,.415,.216,R.pic(.415,.216,plaque("Keep drinks\noff the felt","#163029","#f6d897",{font:SERIF,size:.39,sub:.27}),970),BRASS,{f:.017,mat:"brass"});
    handCard(R,7.63,2.4,.004,"Tina's lessons\nSaturdays",{w:.25,h:.28,hang:true});
    handCard(R,7.353,2.34,.004,"Lost cue?\nAsk at the bar",{w:.213,h:.18,hang:true});
    handCard(R,7.9,2.49,.004,"Wanted\nDoubles partner",{w:.22,h:.166,hang:true});
    fuseBox(k,.4,1.75,{tint:hex("#5e5c4c")});
    k.tube("brushed",[[.4,2.17,.029],[.4,R.h,.029]],.016,9,{tint:hex("#807b6b"),lm:3});
    for(const y of [2.28,3.376,4.489])k.box("steel",.4,y,.024,.069,.021,.048,{tint:hex("#625d52"),lm:2,bevel:.004,skip:"n"});
    extinguisher(R,6.62,{y:.51});
  });
  yield; R.wall("front", () => { broom(k, 0.62, { pan: true }); }); yield; bin(R, 5.15, 0.9, -Math.PI / 2, "swing", hex("#4a4238")); R.solids.push([4.9, 0.65, 5.45, 1.15]);
  // Rings left by glasses on the tables and the bar.
  yield; for (const [x, z, y] of [[-4.55, -1.6, 0.7462], [-4.3, -1.9, 0.7462], [-4.35, 1.62, 0.7462], [-4.52, 1.95, 0.7462], [-3.35, -3.9, T + 0.0005], [-2.42, -3.84, T + 0.0005]]) k.grid("lacquer", [0.0, 0.0022].map((d) => Array.from({ length: 23 }, (_, i): V3 => { const a = (i / 22) * 5.2 + x; return [x + Math.cos(a) * (0.034 + d), y, z + Math.sin(a) * (0.034 + d)]; })), { tint: hex("#8a7356"), lm: 0.6, noCast: true, pc: true });
}

/** The table's cloth: wool, brushed towards the far end, darker where the nap lies the other way; paler tracks where the balls run and at the spot of the triangle, a little chalk. */
MORE.felt = { surf: "plain", special: "in", rough: 1.7, env: 0.14, more: { key: "felt:", edit: (sh) => { sh.uniforms.uFelt = FELT; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uFelt;"); }, alb: `{ vec2 p = vW.xz; float n = mn(p * vec2(9., 2.6) + 3.) * .55 + mn(p * vec2(26., 7.)) * .3 + mn(p * 71.) * .15, big = mn(p * 1.7 + 11.) * .6 + mn(p * 4.1) * .4, fz = mn(p * 420.) * .5 + mn(p * vec2(900., 300.)) * .5; alb *= mix(1., 1.80, uFelt) * (.70 + .34 * n + .26 * (big - .5) + .14 * (fz - .5)); alb += uFelt * vec3(.016, .019, .016) / max(vColor.rgb, vec3(.012)); float ck = smoothstep(.62, .9, mn(p * 13. + 7.)) * smoothstep(-.95,-.5,-length((p - vec2(0., .62)) * vec2(1.6, 1.5))); alb += vec3(.05, .09, .10) * ck; alb *= 1. - .16 * smoothstep(.36, .52, abs(p.x)); /* (seen flat, the fluff on the cloth catches the light: paler and warmer, its threads show) */ vec3 ev = cameraPosition - vW; float ed = length(ev), fl = 1. - abs(ev.y) / ed, tw = mn(p * vec2(1500., 260.)) * .5 + mn(p * vec2(260., 1500.)) * .5; alb *= mix(vec3(1.), vec3(1.55, 1.16, 1.02) * (1. + .55 * fl * fl), smoothstep(.25, .75, fl)); /* (nearly level with it, as at the shot, wool shows a pale bloom: measured on the photograph) */ alb = alb * mix(1., 1.1, uFelt * smoothstep(.45, .80, fl)) + uFelt * vec3(.040, .046, .036) * smoothstep(.45, .85, fl) / max(vColor.rgb, vec3(.012)); alb *= 1. + (tw - .5) * .75 * smoothstep(-3.2,-.8,-ed); }` } };
/** The playing surface, six pockets, turned legs and overhead lamp. */
function* table(R: RoomSet): Generator<void, void> {
  const k = R.k, Y = FELT_Y, A = HALF_WIDTH, B = HALF_LENGTH, OX = A + 0.115, OZ = B + 0.115, r = 0.066, C = { tint: hex("#175239"), lm: 26 }, arc = (cx: number, cz: number, rad: number, a0: number, a1: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rad, cz + Math.sin(a) * rad]; }), H = Math.PI / 2;
  yield; const felt: P2[] = [...arc(A, B, r, H * 3, H * 2, 12), ...arc(-A, B, r, H * 4, H * 3, 12), ...arc(-A, 0, r, H, -H, 18), ...arc(-A, -B, r, H, 0, 12), ...arc(A, -B, r, H * 2, H, 12), ...arc(A, 0, r, H * 3, H, 18)]; k.poly("felt", [0, Y, 0], [1, 0, 0], [0, 0, -1], felt, [], { ...C, noCast: true });
  yield; for (const s of [-1, 1]) { k.box("felt", 0, Y - 0.02, s * (B + 0.012), A * 2 - 0.13, 0.0195, 0.026, { ...C, lm: 3, noCast: true }); for (const t of [-1, 1]) k.box("felt", s * (A + 0.012), Y - 0.02, (t * B) / 2, 0.026, 0.0195, B - 0.135, { ...C, lm: 3, noCast: true }); }
  // cushions: from the nose up and back to the rail; at each pocket the nose turns outwards in a small curve and runs on as the pocket's jaw
  yield; const sec: P2[] = [[0.012, 0], [0.002, 0.018], [0, 0.026], [0.003, 0.036], [0.018, 0.0425], [0.042, 0.0445]], cushion = (cx: number, cz: number, ox: number, oz: number, half: number, e0: number, e1: number, a0: number, a1: number) => { const rx = -oz, rz = ox, W = (l: number, o: number, h: number): V3 => [cx + ox * o + rx * l, Y + h, cz + oz * o + rz * l]; k.grid("felt", sec.map(([o, h]) => [W(-(half - e0 - 0.016), o, h), W(half - e1 - 0.016, o, h)]), { ...C, lm: 14 });
    for (const s of [-1, 1]) { const e = s < 0 ? e0 : e1, turn = s < 0 ? a0 : a1, l0 = half - e - 0.016, r1 = 0.02, path: [number, number, number][] = []; for (let i = 0; i <= 5; i++) { const a = (turn * i) / 5; path.push([l0 + Math.sin(a) * r1, (1 - Math.cos(a)) * r1, a]); } const [pl, po] = path[5], run = Math.max(0.004, (0.052 - po) / Math.sin(turn)); for (const q of [0.5, 1]) path.push([pl + Math.cos(turn) * run * q, po + Math.sin(turn) * run * q, turn]);
      // (what lies behind the nose turns with it, thinner the further it goes, so that it stays under the rail)
      const rows = sec.map(([o, h]) => path.map(([l, u, a], i): V3 => { const t = Math.min(1, i / 5), d = o * (1 - 0.72 * t); return W(s * (l - Math.sin(a) * d), u + Math.cos(a) * d, h); })); rows.push(path.map(([l, u, a], i): V3 => { const t = Math.min(1, i / 5), d = 0.042 * (1 - 0.72 * t); return W(s * (l - Math.sin(a) * d), Math.max(0.047, u + Math.cos(a) * d + 0.002), 0.0449); })); k.grid("felt", rows, { ...C, lm: 12, flip: s < 0 }); } };
  // (the corners' jaws open at 38 degrees, the side pockets' at 60, their mouths 11.7 and 12.3 cm wide)
  yield; for (const s of [-1, 1]) { cushion(0, s * B, 0, s, A, 0.083, 0.083, 0.68, 0.68); for (const t of [-1, 1]) { const side = t * s > 0, a = 0.062, b = 0.083; cushion(s * A, (t * B) / 2, s, 0, B / 2, side ? a : b, side ? b : a, side ? 1.05 : 0.68, side ? 0.68 : 1.05); } }
  // the rail: one ring of wood, its inner edge running round the pockets
  yield; const q = 0.07, d = Math.sqrt(q * q - 0.0016), t = Math.atan2(d, 0.04), ring: P2[] = [...arc(A, 0, q, -t, t, 6), ...arc(A, B, q, -t, H + t, 12), ...arc(-A, B, q, H - t, Math.PI + t, 12), ...arc(-A, 0, q, Math.PI - t, Math.PI + t, 6), ...arc(-A, -B, q, Math.PI - t, Math.PI * 1.5 + t, 12), ...arc(A, -B, q, -H - t, t, 12)];
  // (its corners are round, and so is the edge all along: a hand slides over it)
  yield; const W = { tint: hex("#64381c"), lm: 14 }, IN = 0.022, X = OX - IN, Z = OZ - IN, turn = (x: number, z: number, c: number, n = 7): P2[] => [...arc(x - c, -z + c, c, -H, 0, n), ...arc(x - c, z - c, c, 0, H, n), ...arc(-x + c, z - c, c, H, H * 2, n), ...arc(-x + c, -z + c, c, H * 2, H * 3, n)]; k.poly("oak", [0, Y + 0.0455, 0], [1, 0, 0], [0, 0, -1], turn(X, Z, 0.036), [ring], { ...W, rot: true });
  yield; /* (a band round the table through these [how far in, height], from below upwards; each long side and each corner a piece of its own) */ const band = (rows: P2[], tint: RGB, mat = "oak") => { const n = 7, L = rows.map(([i, y]) => turn(OX - i, OZ - i, 0.058 - i, n).map(([x, z]): V3 => [x, y, -z])); for (let c = 0; c < 4; c++) { const a = c * (n + 1); k.grid(mat, L.map((l) => l.slice(a, a + n + 1)), { tint, lm: 9, ...(mat === "oak" ? { rot: false } : {}) }); k.grid(mat, L.map((l) => [l[a + n], l[(a + n + 1) % l.length]]), { tint, lm: 9, ...(mat === "oak" ? { rot: false } : {}) }); } };
  yield; band([[0.02, Y - 0.062], [0.007, Y - 0.056], [0, Y - 0.046], [0, Y + 0.0235], [IN * 0.076, Y + 0.0319], [IN * 0.293, Y + 0.0391], [IN * 0.617, Y + 0.0438], [IN, Y + 0.0455]], W.tint); band([[0.02, Y - 0.075], [0.02, Y - 0.062]], [0.75, 0.56, 0.32], "brass"); band([[0.035, Y - 0.25], [0.02, Y - 0.075]], hex("#4d301c")); k.rect("oak", [-OX + 0.035, Y - 0.25, -OZ + 0.035], [OX * 2 - 0.07, 0, 0], [0, 0, OZ * 2 - 0.07], { tint: DARK, lm: 3 });
  yield; for (const c of Object.values(POCKETS)) { k.lathe("leather", c.x, Y - 0.13, c.z, [[0, 0], [0.055, 0.004], [r + 0.002, 0.05], [r + 0.003, 0.13]], 30, { tint: [0.028, 0.023, 0.02], lm: 5, flip: true, noCast: true }); const m = c.z === 0 ? 1 : 0, dir = Math.atan2(m ? 0 : Math.sign(c.z), Math.sign(c.x)), w = m ? t : H / 2 + t; k.tube("leather", arc(c.x, c.z, q - 0.001, dir - w, dir + w, 12).map(([x, z]): V3 => [x, Y + 0.0465, z]), 0.0065, 7, { tint: [0.09, 0.06, 0.045], lm: 3 }); { const A2 = arc(c.x, c.z, q + 0.0005, dir - w - 0.05, dir + w + 0.05, 12); k.grid("leather", [Y - 0.03, Y + 0.046].map((h): V3[] => A2.map(([x, z]): V3 => [x, h, z])), { tint: [0.026, 0.021, 0.018], lm: 3, noCast: true }); } }
  yield; for (const s of [-1, 1]) { for (const i of [1, 2, 3]) { const x = (-A + (A * 2 * i) / 4) * 1; k.at(x, Y + 0.0459, s * (OZ - 0.036), Math.PI / 4, () => k.rect("lacquer", [-0.006, 0, 0.006], [0.012, 0, 0], [0, 0, -0.012], { tint: CREAM, lm: 0.4, noCast: true })); } for (const i of [1, 2, 3, 5, 6, 7]) k.at(s * (OX - 0.036), Y + 0.0459, -B + (B * 2 * i) / 8, Math.PI / 4, () => k.rect("lacquer", [-0.006, 0, 0.006], [0.012, 0, 0], [0, 0, -0.012], { tint: CREAM, lm: 0.4, noCast: true })); }
  yield; for (const s of [-1, 1]) for (const e of [-1, 1]) { k.box("oak", s * 0.43, Y - 0.32, e * 0.73, 0.17, 0.075, 0.17, { tint: W.tint, lm: 5, bevel: 0.01, skip: "" }); k.lathe("oak", s * 0.43, 0.02, e * 0.73, [[0.045, 0], [0.062, 0.02], [0.05, 0.05], [0.038, 0.09], [0.05, 0.17], [0.075, 0.3], [0.08, 0.38], [0.055, 0.44], [0.07, 0.47], [0.075, 0.5]], 20, { tint: W.tint, lm: 9 }); k.lathe("brass", s * 0.43, 0, e * 0.73, [[0.05, 0], [0.056, 0.008], [0.05, 0.03]], 16, { tint: [0.75, 0.56, 0.32], lm: 3 }); }
  yield; for (const [x, z, c] of [[OX - 0.03, 0.42, hex("#4f9ec4")], [-OX + 0.03, -0.3, hex("#4f9ec4")]] as [number, number, RGB][]) { k.box("lacquer", x, Y + 0.046, z, 0.022, 0.018, 0.022, { tint: c, lm: 2, bevel: 0.002 }); k.rect("lacquer", [x - 0.008, Y + 0.0642, z + 0.008], [0.016, 0, 0], [0, 0, -0.016], { tint: mul(c, 1.25), lm: 1, noCast: true }); }
  // Three green shades hang from the brass bar.
  yield; const G: RGB = [0.8, 0.6, 0.34], LZ = -0.82, y = 1.98; for (const s of [-1, 1]) { k.tube("brass", [[s * 0.42, y + 0.3, LZ], [s * 0.42, R.h - 0.005, LZ]], 0.008, 8, { tint: G, lm: 1 }); k.lathe("brass", s * 0.42, R.h - 0.03, LZ, [[0.012, 0], [0.05, 0.022], [0.05, 0.03]], 14, { tint: G, lm: 1 }); } k.tube("brass", [[-0.72, y + 0.3, LZ], [0.72, y + 0.3, LZ]], 0.016, 10, { tint: G, lm: 3 }); for (const s of [-1, 1]) soft(k, "brass", s * 0.735, y + 0.275, LZ, 0.05, 0.05, 0.05, { tint: G, lm: 1, e: 1, seg: 12, rows: 8 });
  yield; for (const x of [-0.5, 0, 0.5]) { k.tube("brass", [[x, y + 0.16, LZ], [x, y + 0.29, LZ]], 0.012, 8, { tint: G, lm: 1 }); const P: P2[] = [[0.205, 0], [0.208, 0.01], [0.16, 0.08], [0.07, 0.15], [0.032, 0.165], [0.03, 0.185]]; k.lathe("gloss", x, y, LZ, P, 30, { tint: GREEN, lm: 8 }); k.lathe("lacquer", x, y, LZ, P.slice(0, 5).reverse().map(([p, h]) => [p - 0.005, h - 0.003]), 30, { tint: [0.96, 0.93, 0.84], lm: 7 }); soft(k, "glow", x, y + 0.045, LZ, 0.075, 0.085, 0.075, { tint: [7, 5.4, 3.4], lm: 0.4, e: 1, seg: 12, rows: 8, noCast: true }); R.lamp([x, y + 0.02, LZ], 21, [1, 0.86, 0.66]); }
}
/** The bar in the back left corner (x -4.96 to -1.14, z -4.62 to -3.68), its stools and its wall of bottles. */
function* bar(R: RoomSet): Generator<void, void> {
  const k = R.k, x = -3.05, z = -4.15, T = 1.08; k.box("oak", x, 0.12, z, 3.74, T - 0.18, 0.86, { tint:DARK,lm: 13, skip: "tb" }); k.box("oak", x, 0, z, 3.7, 0.12, 0.8, { tint: DARK, lm: 3 }); for (let i = 0; i < 4; i++) k.box("oak", x - 1.85 + i * 1.2333, 0.1, z + 0.435, 0.09, T - 0.16, 0.03, { tint: WOOD, lm: 4, bevel: 0.006 }); k.box("oak", x, T - 0.06, z + 0.01, 3.82, 0.06, 0.94, { tint: WOOD, lm: 20, bevel: 0.014, skip: "" }); k.tube("brass", [[x - 1.86, 0.2, z + 0.56], [x + 1.86, 0.2, z + 0.56]], 0.018, 9, { tint: [0.8, 0.6, 0.34], lm: 4 }); for (let i = 0; i < 4; i++) k.tube("brass", [[x - 1.7 + i * 1.133, 0.2, z + 0.56], [x - 1.7 + i * 1.133, 0.2, z + 0.42]], 0.012, 7, { tint: [0.8, 0.6, 0.34], lm: 1 });
  yield; for (const s of [-4.25, -3.05, -1.85]) stool(k, s, -3.05, 0.74, WOOD, { seat: "leather", seatTint: CLARET, r: 0.18 });
  yield; raisedBar(k,x,z);
  yield; ale(R,-3.18,T,-3.86);ale(R,-1.72,T,-3.88,-.68);
  yield; glass(k,-2.86,T,-3.84,.032,.11,hex("#d9a441")); yield; glass(k,-1.98,T,-3.83,.028,.084,hex("#e9cc94"));
  yield; pretzels(k,-2.5,T,-3.88); yield; pretzels(k,-4.05,T,-3.88,12);
  yield; taps(R,-3.82,T,-4.305);
  // the radio (a small wooden set with a cloth front)
  yield; k.at(-1.42, T, -4.32, -0.25, () => { k.box("oak", 0, 0, 0, 0.36, 0.21, 0.15, { tint: hex("#8a4f2b"), lm: 6, bevel: 0.022, skip: "" }); k.rect("weave", [-0.155, 0.04, 0.0755], [0.17, 0, 0], [0, 0.145, 0], { tint: [0.8, 0.68, 0.46], lm: 3 }); k.rect("lacquer", [0.03, 0.115, 0.0755], [0.125, 0, 0], [0, 0.065, 0], { tint: CREAM, lm: 2 }); k.rect("lacquer", [0.075, 0.118, 0.0762], [0.003, 0, 0], [0, 0.06, 0], { tint: CORAL, lm: 0.3, noCast: true }); for (const X of [0.055, 0.13]) turned(k, "brass", [X, 0.07, 0.075], [X, 0.07, 0.093], [[0.018, 0], [0.018, 0.9], [0.01, 1]], 14, { tint: BRASS, lm: 1 }); });
  // The mirror and three shelves behind the bar.
  yield; R.wall("back", () => { const a = 0.62, b = 4.32, m = (a + b) / 2, D = 0.24; k.box("oak", m, 1.2, D / 2, b - a, 0.07, D + 0.03, { tint: WOOD, lm: 9, bevel: 0.008, skip: "n" }); k.rect("mirror", [a + 0.06, 1.27, 0.012], [b - a - 0.12, 0, 0], [0, 1.5, 0], { tint: [.31, .315, .29], lm: 7 }); for (const X of [a + 0.04, m - 0.62, m + 0.62, b - 0.04]) k.box("oak", X, 1.27, D / 2, 0.07, 1.52, D, { tint: WOOD, lm: 4, bevel: 0.008, skip: "nb" }); for (const y of [1.77, 2.27]) for (const [p, q] of [[a + 0.075, m - 0.655], [m - 0.585, m + 0.585], [m + 0.655, b - 0.075]]) { k.box("oak", (p + q) / 2, y - 0.028, D / 2 - 0.01, q - p, 0.028, D - 0.03, { tint: WOOD, lm: 6, bevel: 0.004, skip: "ne" }); k.box("glow", (p + q) / 2, y - 0.038, D - 0.045, q - p - 0.05, 0.008, 0.012, { tint: [4.2, 3, 1.7], lm: 0.3, skip: "t", noCast: true }); }
    k.box("oak", m, 2.79, D / 2 + 0.03, b - a + 0.1, 0.09, D + 0.06, { tint: WOOD, lm: 7, bevel: 0.014, skip: "n" }); k.box("oak", m, 2.88, D / 2 + 0.05, b - a + 0.18, 0.04, D + 0.1, { tint: WOOD, lm: 7, bevel: 0.01, skip: "n" }); k.box("glow", m, 2.778, D - 0.03, b - a - 0.2, 0.008, 0.012, { tint: [4.2, 3, 1.7], lm: 0.3, skip: "t", noCast: true }); for (const y of [1.75, 2.23, 2.75]) for (const X of [a + 0.6, m, b - 0.6]) R.lamp([X, y - 0.03, D + 0.02], 2.2, [1, 0.8, 0.55], 0.25);
    bottles(R,a,b);
    lettering(R,m,3.61,4.19);
    for(const X of [m-.95,m+.95]) sconce(R,X,true);
    lettering(R,8.28,3.62,3.81,true);
    photo(R,6.753,2.255,1.034,.787,7);
    photo(R,9.548,2.255,1.031,.787,8);
    // The old board above the chiller. The one in play is beside the cues.
    k.box("oak",8.15,1.753,.033,.838,1.016,.066,{tint:DARK,rot:true,lm:7,bevel:.011,skip:"n"});
    for(const s of [-1,1]){
      k.box("oak",8.15+.391*s,1.77,.075,.035,.98,.027,{tint:WOOD,lm:4,bevel:.005,skip:"n",rot:true});
      k.box("oak",8.15,2.243+s*.47,.075,.746,.035,.027,{tint:WOOD,lm:4,bevel:.005,skip:"n"});
    }
    k.at(8.15,2.26,.066,0,()=>{
      turned(k,"lacquer",[0,0,0],[0,0,.1],[[.345,0],[.345,1.015]],40,{tint:BLACK,lm:3});
      const pic=inner(R.pic(.7,.7,DART,520,"darts"));
      k.rect("pic",[-.243,-.243,.1015],[.486,0,0],[0,.486,0],{pic:[pic[0]+(pic[2]-pic[0])*.153,pic[1]+(pic[3]-pic[1])*.153,pic[2]-(pic[2]-pic[0])*.153,pic[3]-(pic[3]-pic[1])*.153],lm:9,noCast:true});
      dartRing(k,0,0,pic);
    },.82);
    for (const X of [6.75, 8.15, 9.55]) { k.tube("brass", [[X, 2.93, 0.0], [X, 2.99, 0.12], [X, 2.95, 0.25]], 0.007, 6, { tint: [0.8, 0.6, 0.34], lm: 0.6 }); k.tube("brass", [[X - 0.13, 2.94, 0.255], [X + 0.13, 2.94, 0.255]], 0.02, 9, { tint: [0.8, 0.6, 0.34], lm: 1 }); R.lamp([X, 2.9, 0.29], 3.4, [1, 0.88, 0.7], 0.1); } });
}
/** The right wall: the cues in their rack, the slate for points, the dartboard. */
function* cueWall(R: RoomSet): Generator<void, void> {
  const k = R.k; R.wall("right", () => { const x = 3.17, cue = (X: number, y0: number, s: number) => { k.tube("pic", [[X, y0, 0.1], [X, y0 + 0.46, 0.098]], 0.0145, 8, {
      pic:R.pic(.092,.46,(g,w,h)=>{
        g.fillStyle=["#a86638","#47706a","#903a2e"][s%3];g.fillRect(0,0,w,h);
        g.fillStyle="#e3c18b";
        for(const y of [.028,.049,.76,.796,.94])g.fillRect(0,y*h,w,h*.017);
        g.fillStyle="#252620";g.fillRect(0,h*.975,w,h*.025);
        for(let j=0;j<8;j++){
          g.fillStyle=j%2?"#eee0ba":"#292a21";g.beginPath();g.moveTo(j*w/8,h*.754);
          g.lineTo((j+.5)*w/8,h*.505);g.lineTo((j+1)*w/8,h*.754);g.fill();
        }
      },740,"inlay"+s%3),lm:2
    }); k.tube("oak", [[X, y0 + 0.46, 0.098], [X, y0 + 1.42, 0.094]], (t) => 0.0135 - t * 0.0072, 8, { tint: hex("#dcb883"), lm: 2 }); k.tube("lacquer", [[X, y0 + 1.42, 0.094], [X, y0 + 1.446, 0.094]], 0.0066, 7, { tint: CREAM, lm: 0.4 }); }; k.box("oak", x, 1.42, 0.019, 1.24, 1.57, 0.038, { tint: DARK, rot:true, lm: 8, bevel: 0.008, skip: "n" }); k.box("oak", x, 1.44, 0.09, 1.2, 0.05, 0.13, { tint: WOOD, lm: 5, bevel: 0.008, skip: "n" }); k.box("oak", x, 2.62, 0.058, 1.2, 0.04, 0.052, { tint: WOOD, lm: 4, bevel: 0.008, skip: "n" }); for (let i = 0; i < 8; i++) { if (i === 5) continue; cue(x - 0.49 + i * 0.14, 1.49, i); k.tube("brass", [[x - 0.51 + i * 0.14, 2.64, 0.084], [x - 0.506 + i * 0.14, 2.64, 0.111], [x - 0.474 + i * 0.14, 2.64, 0.111], [x - 0.47 + i * 0.14, 2.64, 0.084]], 0.004, 5, { tint: BRASS, lm: 0.4 }); }
    // the triangle on its peg
    { const y = 1.78, s = 0.165, P: V3[] = [[4.25 - s, y, 0.045], [4.25, y + s * 1.72, 0.045], [4.25 + s, y, 0.045]]; for (let i = 0; i < 3; i++) k.tube("oak", [P[i], P[(i + 1) % 3]], 0.0125, 8, { tint: hex("#8a4f2b"), lm: 2 }); k.tube("brass", [[4.25, y + s * 1.72 - 0.02, 0], [4.25, y + s * 1.72 - 0.02, 0.07]], 0.006, 6, { tint: BRASS, lm: 0.4 }); }
    // points on two wires, as in every billiard hall: red and ivory beads
    { const y = 3.02; for (const [j, c] of [CORAL, CREAM].entries()) { k.tube("steel", [[1.6, y + j * 0.13, 0.09], [4.7, y + j * 0.13, 0.09]], 0.004, 5, { tint: [0.6, 0.6, 0.6], lm: 1 }); for (let i = 0; i < 25; i++) soft(k, "gloss", 1.68 + i * 0.052 + (i > [8, 13][j] ? 1.58 : 0), y - 0.02 + j * 0.13, 0.09, 0.045, 0.04, 0.04, { tint: i % 5 === 4 ? OCHRE : c, lm: 0.7, e: 1, seg: 8, rows: 6, pc: i % 2 === 1 }); } for (const X of [1.58, 4.72]) k.box("oak", X, y - 0.09, 0.055, 0.05, 0.31, 0.11, { tint: WOOD, lm: 2, bevel: 0.008, skip: "n" }); }
    const dx = 5.02, dy = 2.05; k.box("oak", dx, dy - 0.43, 0.03, 0.86, 0.86, 0.06, { tint: DARK, rot:true, lm: 6, bevel: 0.01, skip: "n" }); turned(k, "lacquer", [dx, dy, 0.06], [dx, dy, 0.1], [[0.345, 0], [0.345, 1.0375]], 40, { tint: BLACK, lm: 2 }); { const pic = inner(R.pic(0.7, 0.7, DART, 520, "darts")); k.rect("pic", [dx - 0.243, dy - 0.243, 0.1015], [0.486, 0, 0], [0, 0.486, 0], { pic: [pic[0] + (pic[2] - pic[0]) * 0.153, pic[1] + (pic[3] - pic[1]) * 0.153, pic[2] - (pic[2] - pic[0]) * 0.153, pic[3] - (pic[3] - pic[1]) * 0.153], lm: 9, noCast: true }); dartRing(k, dx, dy, pic); } for (const [X, Y, c] of [[0.05, 0.11, CORAL], [-0.13, 0.02, TEAL], [0.02, -0.07, OCHRE]] as [number, number, RGB][]) { const p: V3 = [dx + X, dy + Y, 0.102], e: V3 = [dx + X + 0.01, dy + Y + 0.03, 0.225]; k.tube("steel", [p, [p[0] + 0.004, p[1] + 0.011, 0.145]], 0.0022, 5, { tint: [0.7, 0.7, 0.7], lm: 0.3 }); k.tube("brass", [[p[0] + 0.004, p[1] + 0.011, 0.145], [p[0] + 0.0075, p[1] + 0.021, 0.187]], 0.0042, 6, { tint: BRASS, lm: 0.4 }); k.tube("lacquer", [[p[0] + 0.0075, p[1] + 0.021, 0.187], e], 0.002, 5, { tint: BLACK, lm: 0.3 }); for (const s of [0, 1]) { const u: V3 = s ? [0.017, 0, 0] : [0, 0.017, 0]; for (const f of [false, true]) k.grid("lacquer", [[[e[0] - u[0], e[1] - u[1], e[2] - 0.02], [e[0] + u[0], e[1] + u[1], e[2] - 0.02]], [[e[0] - u[0], e[1] - u[1], e[2] + 0.012], [e[0] + u[0], e[1] + u[1], e[2] + 0.012]]], { tint: c, lm: 0.4, flip: f, noCast: true }); } }
    for(const X of [x,dx]) sconce(R,X);
    framed(k,1.53,2.152,1.643,1.24,R.pic(1.643,1.24,rules,560),DARK,{f:.048});
  });
}
/** The outer ring of the dartboard: its picture as a round disc. */
function dartRing(k: Kit, x: number, y: number, p: [number, number, number, number]) { const n = 40; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, c = (t: number): P2 => { const m = Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))); return [(Math.cos(t) * 0.243) / m, (Math.sin(t) * 0.243) / m]; }; const q0 = c(a), q1 = c(b), o0: P2 = [Math.cos(a) * 0.345, Math.sin(a) * 0.345], o1: P2 = [Math.cos(b) * 0.345, Math.sin(b) * 0.345], uv = ([X, Y]: P2): P2 => [p[0] + (p[2] - p[0]) * (0.5 + X / 0.7), p[1] + (p[3] - p[1]) * (0.5 + Y / 0.7)]; k.grid("pic", [[[x + q1[0], y + q1[1], 0.1015], [x + q0[0], y + q0[1], 0.1015]], [[x + o1[0], y + o1[1], 0.1015], [x + o0[0], y + o0[1], 0.1015]]], { lm: 1, noCast: true, tint: [1, 1, 1] }); const P = k.pieces[k.pieces.length - 1], L = [q1, q0, o1, o0].map(uv); P.uv = L.flat(); } }
/** Along the left wall: a bench, three small tables with dominoes and beer, chairs. */
function* lounge(R: RoomSet): Generator<void, void> {
  const k=R.k,r=rng(41);
  yield; R.wall("left",()=>{
    const first=k.pieces.length;
    banquette(k,2.3,7.7,{d:.55,base:DARK,linen:CLARET,back:false});
    for(const p of k.pieces.slice(first)) {
      if(p.mat==="linen")p.mat="leather";
      if(p.mat==="plaster")p.mat="oak";
    }
    // The leather back is sewn in narrow channels. The seat stays on its old frame.
    k.box("oak",5,.468,.033,5.4,.411,.028,{tint:DARK,lm:7,skip:"n"});
    k.box("oak",5,.874,.074,5.408,.036,.103,{tint:WOOD,lm:7,bevel:.007,skip:"n"});
    for(let i=0;i<30;i++){
      soft(k,"leather",2.39+i*.18,.468,.102,.179,.408,.113,{
        tint:mul(CLARET,.94+(i%4)*.03),lm:8,e:.61,ev:.245,seg:16,rows:8,off:[i*.33,.4],
      });
    }
    k.box("oak",5,.246,.558,5.36,.054,.018,{tint:WOOD,lm:5,bevel:.005,skip:"n"});
    for(let i=0;i<60;i++)turned(k,"brass",[2.39+i*.0885,.274,.566],[2.39+i*.0885,.274,.571],
      [[.008,0],[.006,.6],[0,1]],7,{tint:BRASS,lm:.5,pc:i%2===1});
    photo(R,5,2.246,.971,.735,3);
    framed(k,1.15,2.55,1.06,.818,R.pic(1.06,.818,garage,480),DARK,{mount:.046,f:.035});
    for (const [x, y] of [[5.0, 2.78], [1.15, 3.28]]) { k.tube("brass", [[x, y, 0], [x, y + 0.06, 0.1], [x, y + 0.02, 0.2]], 0.006, 6, { tint: BRASS, lm: 0.5 }); k.tube("brass", [[x - 0.1, y + 0.01, 0.205], [x + 0.1, y + 0.01, 0.205]], 0.017, 8, { tint: BRASS, lm: 0.8 }); R.lamp([x, y - 0.03, 0.24], 3, [1, 0.88, 0.7], 0.1); } socket(k, 1.9, 1.5, "switch"); }); R.solids.push([-5.5, -2.7, -4.9, 2.7]);
  yield; for (const z of [-1.75, 0, 1.75]) { round(k, "oak", -4.42, 0.715, z, 0.33, 0.03, { tint: WOOD, lm: 18, seg: 36 }); k.lathe("steel", -4.42, 0, z, [[0.2, 0], [0.2, 0.012], [0.04, 0.03], [0.022, 0.07], [0.022, 0.67], [0.09, 0.7], [0.09, 0.715]], 20, { tint: IRON, lm: 5 }); R.solids.push([-4.72, z - 0.3, -4.12, z + 0.3]); ruralChair(k, -3.72, z, -H2, z === 0 ? DARK : WOOD); R.solids.push([-3.94, z - 0.22, -3.5, z + 0.22]); }
  // dominoes: a line that turns, and the players' own standing up
  yield; { const T = 0.746, cz = 0, L: [number, number, number][] = []; let x = -4.62, z = cz - 0.12; for (let i = 0; i < 6; i++) { L.push([x, z, 0]); x += 0.052; } x -= 0.02; for (let i = 0; i < 4; i++) { z += 0.052; L.push([x, z, Math.PI / 2]); } for (const [X, Z, t] of L) k.at(X, T, Z, t, () => { k.box("gloss", 0, 0, 0, 0.049, 0.009, 0.0245, { tint: CREAM, lm: 0.8, bevel: 0.002 }); k.rect("lacquer", [-0.0006, 0.0092, 0.011], [0.0012, 0, 0], [0, 0, -0.022], { tint: BLACK, lm: 0.1, noCast: true }); for (const s of [-1, 1]) for (let j = 0; j < 1 + Math.floor(r() * 4); j++) k.rect("lacquer", [s * 0.0125 + ((j % 2) - 0.5) * 0.009 - 0.0016, 0.0092, (Math.floor(j / 2) - 0.5) * 0.009 + 0.0016], [0.0032, 0, 0], [0, 0, -0.0032], { tint: BLACK, lm: 0.1, noCast: true, pc: true }); }); for (const [X, s] of [[-4.66, 1], [-4.17, -1]]) for (let i = 0; i < 5; i++) k.at(X + s * 0.0, T, cz - 0.06 + i * 0.028, s > 0 ? Math.PI / 2 : -Math.PI / 2, () => k.box("gloss", 0, 0, 0, 0.0245, 0.049, 0.009, { tint: CREAM, lm: 0.6, bevel: 0.002 })); ale(R, -4.36, T, 0.22,1.12); ale(R, -4.5, T, -0.25,1.83); }
  yield; for (const z of [-1.75, 1.75]) { candle(k, -4.42, 0.746, z + 0.02, OCHRE, 1); glass(k, -4.55, 0.746, z - 0.14, 0.032, 0.11, hex("#d9a441")); ale(R, -4.28, 0.746, z + 0.16,1.14); napkins(k, -4.5, 0.746, z + 0.18, 0.4); }
}
/** The jukebox in the front left corner: a wooden body with a round top, arches of coloured light, a grille. */
function* jukebox(R: RoomSet): Generator<void, void> {
  const k = R.k; k.at(-5.12, 0, 3.85, Math.PI / 2, () => { const w = 0.45, y0 = 1.0, arch = (r: number, y: number, z: number, n = 24): V3[] => [[-r, 0.12, z], ...Array.from({ length: n + 1 }, (_, i): V3 => { const a = Math.PI - (i / n) * Math.PI; return [Math.cos(a) * r, y + Math.sin(a) * r, z]; }), [r, 0.12, z]], face = (r: number, z: number, mat: string, tint: RGB, y1 = 0.12, o = {}) => { const P = arch(r, y0, 0).map(([a, b]): P2 => [a, Math.max(y1, b)]); k.poly(mat, [0, 0, z], [1, 0, 0], [0, 1, 0], P, [], { tint, lm: 9, ...o }); };
    const F = arch(w, y0, 0.26), K = arch(w, y0, -0.3); k.grid("oak", [K, F], { tint: hex("#7c4526"), lm: 7, flip: true }); face(w, 0.26, "oak", hex("#7c4526")); k.box("oak", 0, 0, -0.02, 0.96, 0.12, 0.6, { tint: DARK, lm: 5, bevel: 0.012 });
    for (const [r, c] of [[0.405, [4.6, 1.3, 0.5]], [0.355, [4.4, 3.0, 0.7]], [0.305, [0.7, 3.2, 2.4]]] as [number, RGB][]) k.tube("glow", arch(r, y0, 0.274).map(([a, b, c2]): V3 => [a, Math.max(0.62, b), c2]).filter((p, i, L) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 0.004), 0.013, 8, { tint: c, lm: 0.4, noCast: true }); for (const r of [0.43, 0.38, 0.33, 0.28]) k.tube("chrome", arch(r, y0, 0.268).map(([a, b, c]): V3 => [a, Math.max(0.6, b), c]).filter((p, i, L) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 0.004), 0.006, 6, { tint: [0.85, 0.85, 0.84], lm: 0.8 });
    { const P = arch(0.265, y0, 0).map(([a, b]): P2 => [a, Math.max(0.72, b)]); k.poly("glow", [0, 0, 0.268], [1, 0, 0], [0, 1, 0], P, [], { tint: [0.62, 0.36, 0.13], lm: 0.6, noCast: true }); } turned(k, "gloss", [0, 1.02, 0.269], [0, 1.02, 0.276], [[0.17, 0], [0.17, 0.8], [0.0, 1]], 34, { tint: BLACK, lm: 3 }); turned(k, "lacquer", [0, 1.02, 0.2765], [0, 1.02, 0.279], [[0.06, 0], [0.06, 0.8], [0, 1]], 24, { tint: CORAL, lm: 1 }); k.box("chrome", 0, 0.575, 0.27, 0.78, 0.11, 0.03, { tint: [0.85, 0.85, 0.84], lm: 3, bevel: 0.008, skip: "n" }); for (let i = 0; i < 12; i++) k.box("lacquer", -0.33 + i * 0.06, 0.605, 0.288, 0.04, 0.045, 0.012, { tint: [CREAM, CORAL, CREAM, TEAL][i % 4], lm: 0.4, bevel: 0.003 }); k.box("weave", 0, 0.17, 0.262, 0.74, 0.37, 0.01, { tint: [0.8, 0.62, 0.36], lm: 5, skip: "n" }); for (let i = 0; i < 9; i++) k.box("chrome", -0.34 + i * 0.085, 0.16, 0.274, 0.01, 0.39, 0.012, { tint: [0.85, 0.85, 0.84], lm: 0.8, skip: "n" }); R.lamp([0, 1.1, 0.5], 5, [1, 0.62, 0.34], 0.35); }); R.solids.push([-5.5, 3.35, -4.8, 4.35]);
}
/** The two machines by the door, where the game has them; the learner stands a metre before them. */
function* machines(R: RoomSet): Generator<void, void> {
  const k = R.k; for (const [w, d, y, c] of [[2.4, 1.95, 0.004, DARK], [2.26, 1.81, 0.0055, WOOD], [2.2, 1.75, 0.007, TEAL]] as [number, number, number, RGB][]) k.box("wool", 3.7, 0.001, CABINET_Z + 0.35, w, y + 0.006, d, { tint: c, lm: 8, skip: "b" });
  yield; /* (once the game's own are there these are put away: games/arcade.ts) */ k.with({ part: "arcade" }, () => { for (const id of ["road", "billiards"] as Cabinet[]) { const C = CABINETS[id], road = id === "road", wood = road ? hex("#a8672f") : hex("#93452f"), en = road ? hex("#7d4623") : hex("#1f5f5a"), glow: RGB = road ? [1, 0.66, 0.34] : [0.45, 0.95, 0.74]; k.at(C.x, 0.012, CABINET_Z, C.yaw, () => {
    const prof: P2[] = [[-0.37, 0.05], [0.33, 0.05], [0.33, 0.9], [0.415, 0.965], [0.415, 1.05], [0.35, 1.13], [0.07, 1.98], [0.33, 2.08], [0.29, 2.42], [-0.37, 2.42]], W = 0.38; for (const s of [-1, 1]) { k.poly("oak", [s * W, 0, 0], [0, 0, -s], [0, 1, 0], prof.map(([a, b]): P2 => [-s * a, b]), [], { tint: wood, lm: 9, rot: true }); k.poly("oak", [s * (W - 0.022), 0, 0], [0, 0, s], [0, 1, 0], prof.map(([a, b]): P2 => [s * a, b]), [], { tint: mul(wood, 0.8), lm: 3 }); k.grid("lacquer", [...prof, prof[0]].map(([a, b]): V3[] => [[s * W - (s > 0 ? 0.022 : 0), b, a], [s * W + (s > 0 ? 0 : 0.022), b, a]]), { tint: BLACK, lm: 1.5 }); }
    const f = W - 0.022; k.rect("lacquer", [-f, 0.05, 0.315], [f * 2, 0, 0], [0, 0.88, 0], { tint: en, lm: 8 }); k.rect("oak", [f, 0.05, -0.36], [-f * 2, 0, 0], [0, 2.36, 0], { tint: mul(wood, 0.92), lm: 7, rot: true }); k.rect("oak", [-f, 2.41, 0.28], [f * 2, 0, 0], [0, 0, -0.64], { tint: wood, lm: 4 }); for (let i = 0; i < 6; i++) k.box("lacquer", 0, 1.86 + i * 0.045, -0.364, 0.4, 0.016, 0.008, { tint: BLACK, lm: 0.5, skip: "s" }); k.box("rubber", 0, 0, -0.02, f * 2, 0.06, 0.6, { tint: [0.03, 0.03, 0.03], lm: 1 });
    // the deck with what one steers with
    k.rect("lacquer", [-f, 0.955, 0.4], [f * 2, 0, 0], [0, 0.08, 0], { tint: en, lm: 3 }); k.grid("lacquer", [[[-f, 1.035, 0.4], [f, 1.035, 0.4]], [[-f, 1.1, 0.33], [f, 1.1, 0.33]], [[-f, 1.12, 0.31], [f, 1.12, 0.31]]], { tint: mul(en, 1.15), lm: 5 }); k.rect("lacquer", [-f, 0.93, 0.315], [f * 2, 0, 0], [0, 0.03, 0.085], { tint: BLACK, lm: 2 }); if (road) { const c: V3 = [0, 1.15, 0.41], n = 26, Q = Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * Math.PI * 2; return [c[0] + Math.cos(a) * 0.125, c[1] + Math.sin(a) * 0.112, c[2] - Math.sin(a) * 0.055]; }); k.tube("rubber", Q, 0.0145, 9, { tint: [0.05, 0.05, 0.05], lm: 3 }); for (const a of [0.2, Math.PI - 0.2, -H2]) k.tube("chrome", [c, [c[0] + Math.cos(a) * 0.12, c[1] + Math.sin(a) * 0.107, c[2] - Math.sin(a) * 0.053]], 0.0075, 6, { tint: [0.8, 0.8, 0.8], lm: 0.6 }); k.tube("steel", [[0, 1.07, 0.35], c], 0.02, 8, { tint: IRON, lm: 1 }); soft(k, "lacquer", 0, 1.13, 0.413, 0.055, 0.045, 0.03, { tint: CORAL, lm: 1, e: 1, seg: 12, rows: 6 }); } else { for (const [x, c] of [[-0.12, CREAM], [0.12, CORAL], [0.2, OCHRE]] as [number, RGB][]) turned(k, "gloss", [x, 1.064, 0.368], [x, 1.092, 0.382], [[0.026, 0], [0.026, 0.6], [0.02, 1], [0, 1.01]], 16, { tint: c, lm: 1 }); k.tube("chrome", [[-0.22, 1.065, 0.365], [-0.215, 1.16, 0.37]], 0.006, 7, { tint: [0.8, 0.8, 0.8], lm: 0.5 }); soft(k, "gloss", -0.215, 1.15, 0.37, 0.042, 0.042, 0.042, { tint: CORAL, lm: 1, e: 1, seg: 12, rows: 8 }); }
    // the screen (the glass leans back), the grille over it, the lit name
    k.rect("rubber", [-f, 1.12, 0.31], [f * 2, 0, 0], [0, 0.86, -0.285], { tint: [0.03, 0.03, 0.03], lm: 4 }); k.rect("pic-lit", [-0.315, 1.17, 0.297], [0.63, 0, 0], [0, 0.755, -0.25], { pic: inner(R.pic(0.63, 0.795, print(id), 480)), tint: [0.8, 0.78, 0.74], lm: 0.5, noCast: true }); k.rect("lacquer", [-f, 1.98, 0.03], [f * 2, 0, 0], [0, 0.085, 0.275], { tint: BLACK, lm: 2, flip: false }); for (let i = 0; i < 6; i++) k.rect("steel", [-0.3 + i * 0.105, 2.0, 0.088], [0.07, 0, 0], [0, 0.05, 0.16], { tint: [0.3, 0.3, 0.3], lm: 0.4, noCast: true }); k.rect("pic-lit", [-f, 2.085, 0.322], [f * 2, 0, 0], [0, 0.32, -0.036], { pic: inner(R.pic(f * 2, 0.322, marquee(id), 460)), tint: [1.5, 1.46, 1.36], lm: 0.5, noCast: true }); k.box("brushed", 0, 2.4, 0.282, f * 2, 0.016, 0.02, { tint: [0.7, 0.7, 0.7], lm: 1, skip: "" }); k.box("brushed", 0, 2.068, 0.318, f * 2, 0.016, 0.02, { tint: [0.7, 0.7, 0.7], lm: 1, skip: "" });
    // the door for the coins
    k.box("steel", 0.1, 0.42, 0.318, 0.26, 0.34, 0.014, { tint: [0.24, 0.24, 0.25], lm: 3, bevel: 0.004, skip: "n" }); for (const x of [0.04, 0.16]) { k.box("chrome", x, 0.6, 0.326, 0.06, 0.09, 0.012, { tint: [0.7, 0.7, 0.7], lm: 0.6, bevel: 0.003, skip: "n" }); k.rect("glow", [x - 0.012, 0.625, 0.3325], [0.024, 0, 0], [0, 0.04, 0], { tint: [2.8, 0.5, 0.25], lm: 0.2, noCast: true }); k.box("lacquer", x, 0.47, 0.326, 0.05, 0.06, 0.008, { tint: [0.03, 0.03, 0.03], lm: 0.4, skip: "n" }); } k.rect("lacquer", [-f + 0.03, 0.2, 0.3155], [f * 2 - 0.06, 0, 0], [0, 0.05, 0], { tint: road ? OCHRE : CREAM, lm: 1, noCast: true }); k.rect("lacquer", [-f + 0.03, 0.27, 0.3155], [f * 2 - 0.06, 0, 0], [0, 0.02, 0], { tint: CORAL, lm: 1, noCast: true });
    R.lamp([0, 1.55, 0.62], 4, glow, 0.3); }); } });
}
/** The back right corner: a barrel to stand at, two high stools. */
function* corner(R: RoomSet): Generator<void, void> {
  const k = R.k, x = 4.25, z = -3.7; k.lathe("oak", x, 0, z, [[0.25, 0], [0.27, 0.02], [0.32, 0.3], [0.33, 0.48], [0.31, 0.7], [0.265, 0.95], [0.25, 0.96]], 26, { tint: hex("#774e30"), lm: 11, rot: true }); for (const [y, r] of [[0.1, 0.289], [0.3, 0.323], [0.66, 0.318], [0.86, 0.286]]) k.lathe("steel", x, y, z, [[r + 0.001, 0], [r + 0.004, 0.0], [r + 0.004, 0.035], [r, 0.036]], 26, { tint: IRON, lm: 1.5 }); yield; round(k, "oak", x, 0.96, z, 0.4, 0.04, { tint: WOOD, lm: 16, seg: 40 }); R.solids.push([x - 0.36, z - 0.36, x + 0.36, z + 0.36]); for (const [a, b] of [[3.5, -3.95], [4.55, -2.95]]) { stool(k, a, b, 0.74, WOOD, { seat: "leather", seatTint: CLARET, r: 0.18 }); R.solids.push([a - 0.2, b - 0.2, a + 0.2, b + 0.2]); }
  yield; ale(R, x - 0.2, 1.0, z - 0.04,-.73); yield; ale(R, x + 0.08, 1.0, z + 0.2,-1.46); yield; glass(k, x + 0.16, 1.0, z - 0.12, 0.024, 0.06, hex("#e9dcc0")); yield; candle(k, x - 0.02, 1.0, z - 0.02, CORAL);
  yield; pretzels(k,x-.02,1,z-.24,24);
  yield; sodas(k,.62,-4.62,.06,WOOD,1,{full:true,glass:[.1,.03,.01]});
}
/** Who is here tonight. */
function folk(): Spot[] {
  const g = (who: string, x: number, z: number, rot: number, move: string, o: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, t: Math.abs(x * 2.7 + z * 1.9), ...o });
  return [g("chema", -3.05, -2.98, Math.PI, "sitTalk", { busy: { do: "talk" }, seat: 0.7, wear: { top: "#efe6d2", bottom: "#4a3a30" } }), g("ana", -1.85, -2.98, Math.PI - 0.35, "sit", { busy: { do: "drink", thing: "glass" }, seat: 0.7, wear: { top: "#c8553d", bottom: "#35506e" } }), g("mark", -0.55, -3.08, -1.48, "hip", { busy: { do: "drink", thing: "glass", tint: "#d9a43a" }, wear: { top: "#f1ead8", bottom: "#2f3a40" } }),
    g("beto", -5.0, 0, H2, "sit", { busy: { do: "drink" }, seat: 0.42, wear: { top: "#3f7f83", bottom: "#4a3a30" } }), g("rene", -3.78, 0, -H2, "sitTalk", { busy: { do: "talk" }, seat: 0.42, wear: { top: "#e6b04a", bottom: "#2f4656" } }), g("sophie", -5.0, 1.75, H2, "sitTalk", { busy: { do: "talk" }, seat: 0.42, wear: { top: "#f2ead8", bottom: "#7a3a4a" } }), g("gael", -3.78, 1.75, -H2, "sit", { busy: { do: "round" }, seat: 0.42, wear: { top: "#4a6d94", bottom: "#3a3530" } }),
    g("maggie", 3.5, -3.9, 1.35, "sit", { busy: { do: "drink", thing: "glass", tint: "#e0b04a" }, seat: 0.7, wear: { top: "#7d9a6a", bottom: "#efe4d2" } }), g("luis", 4.55, -3.0, Math.PI + 0.35, "sitTalk", { busy: { do: "talk" }, seat: 0.7, wear: { top: "#e9e2cf", bottom: "#35506e" } }), g("ines", 3.35, 0.05, H2, "wait", { busy: { do: "cue" }, wear: { top: "#d98a9a", bottom: "#2f4656" } })];
}
