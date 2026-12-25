// Stone sills, copper drains and small fittings on the outside of a New England house.
import { SIGNS } from "@/game/real/town/lists";
import type { Kit, PieceOpts, RGB, V3 } from "@/game/real/kit";
import type { Hole } from "@/game/real/street";


type P = [number, number];
const IRON: RGB = [0.045, 0.05, 0.052], ZINC: RGB = [0.5, 0.52, 0.52], DARK: RGB = [0.03, 0.032, 0.034], IVORY: RGB = [0.8, 0.78, 0.72];
const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
const f = (tint: RGB, lm = 1, o: PieceOpts = {}): PieceOpts => ({ tint, lm, fine: true, ...o });
/** A number from 0 to 1 that belongs to a place in the town (and to what it is asked for). */
export function pickAt(k: Kit, x: number, y: number, salt = 0) { const [a, b, c] = k.place([x, y, 0]).p, h = Math.sin(Math.round(a * 4) * 12.9898 + Math.round(b * 4) * 37.719 + Math.round(c * 4) * 78.233 + salt * 41.13) * 43758.5453; return h - Math.floor(h); }

// A window unit sits on the sill. The louvers, side vents and folded guards face the street.
export function acUnit(k:Kit,x:number,y:number,kind?:0|1|2|3,opening=0) {
  const age=pickAt(k,x,y,7), w=kind===1?.71:.63, c=dim(IVORY,.67+age*.26);
  k.box("steel",x,y,.153,w,.372,.43,{tint:c,lm:3,skip:"n"});
  k.box("louver",x,y+.033,.376,w-.062,.298,.017,{tint:[.113,.124,.119],lm:3,skip:"n"});
  k.box("steel",x,y+.372,.155,w+.014,.017,.455,{tint:dim(c,.96),lm:2,skip:"nb"});
  if(opening>w) {
    // The sash comes down on the lid. Pleated inserts close the gaps to the jambs.
    k.box("trim",x,y+.389,-.012,opening,.065,.108,{tint:IVORY,lm:3,skip:"new"});
    for(const s of [-1,1]) {
      const l=(opening-w)/2, a=x+(s<0?-opening:w)/2;
      const folds=(h:number):V3[]=>Array.from({length:15},(_,i)=>[a+l*i/14,y+h,i%2?-.021:-.039]);
      const shade=Array.from({length:15},(_,i)=>i%2?1:.47);
      k.grid("steel",[folds(.018),folds(.355)],{tint:c,lm:2,shade});
      for(const h of [0,.355]) k.box("steel",a+l/2,y+h,-.023,l,h?.034:.024,.062,{...f(c,2),skip:"new"});
    }
  }
  for(const s of [-1,1]) {
    const u=x+s*(w/2+.002);
    k.rect("louver",[u,y+.092,.233+s*.094],[0,0,-s*.188],[0,.191,0],{tint:dim(c,.28),lm:2,fine:true});
    const z=opening?.145:.011;
    k.tube("steel",[[x+s*.21,y-.123,z],[x+s*.21,y-.017,.276],[x+s*.21,y-.017,z]],.018,4,f(ZINC));
  }
  for(const a of [-.163,0,.163]) k.box("steel",x+a,y+.032,.389,.012,.301,.012,f(c,1,{pc:true}));
}

const copper:RGB=[.286,.153,.092];
export function rainPipe(k:Kit,x:number,h:number,c?:RGB,o:{stone?:boolean;standOff?:number}={}) {
  const t=c??dim(copper,.76+.45*pickAt(k,x,h,11)), z=o.standOff??.116;
  k.tube("steel",[[x,.097,z+.169],[x,.135,z+.072],[x,.22,z],[x,h-.26,z],[x,h-.13,.202],[x,h,.202]],.052,8,{tint:t,lm:3});
  k.lathe("steel",x,h-.12,.202,[[.052,0],[.09,.056],[.09,.114],[.098,.114],[.098,.128]],8,{tint:t,lm:2});
  const n=Math.max(1,Math.floor(h/2.8));
  for(let i=0;i<=n;i++) {
    const y=.43+(h-.92)*i/n;
    k.box("steel",x,y,z/2,.098,.034,z,{...f(dim(t,.78)),skip:"n"});
    k.lathe("steel",x,y-.006,z,[[.058,0],[.058,.046]],8,f(dim(t,1.31)));
  }
  if(o.stone) k.box("hammered",x,0,.302,.276,.039,.41,{lm:2});
}

// A round meter behind glass. Both ends of the conduit turn into the wall.
export function serviceMeter(k:Kit,x:number,y:number,top:number) {
  const grey:RGB=[.29,.315,.32];
  k.box("steel",x,y-.182,.082,.296,.386,.164,{tint:grey,lm:3,skip:"n"});
  k.box("steel",x,y+.205,.092,.331,.026,.186,{tint:ZINC,lm:2,skip:"nb"});
  k.tube("steel",[[x,.26,0],[x,.26,.092],[x,y-.175,.092]],.03,7,{tint:grey,lm:2});
  k.tube("steel",[[x,y+.22,.092],[x,top-.08,.092],[x,top,0]],.028,7,{tint:grey,lm:2});
  for(const v of [.46,top-.31]) k.box("steel",x,v,.065,.09,.028,.13,f(ZINC));
  // The face and its seals are recessed a little behind a rolled metal rim.
  const ring=(r:number,z:number):V3[]=>Array.from({length:15},(_,i)=>[x+r*Math.cos(i*Math.PI/7),y+r*Math.sin(i*Math.PI/7),z]);
  k.grid("steel",[ring(.114,.162),ring(.114,.203),ring(.103,.211)],{lm:2,tint:ZINC});
  k.grid("gloss",[ring(.102,.202),ring(.094,.268),ring(.001,.268)],{lm:2,tint:[.46,.51,.5]});
  k.box("steel",x,y-.045,.27,.126,.09,.008,{...f(DARK),skip:"n"});
  const reading=String(12000+Math.floor(pickAt(k,x,y,3)*65300));
  SIGNS.push({...k.place([x,y,.275]),w:.122,h:.086,text:reading,sub:"kWh",bg:"#dddcd1",fg:"#191e21",edge:"#1f2527"});
}

const brass:RGB=[.64,.369,.109];
export function mailSlot(k:Kit,x:number,y:number,z:number) {
  k.box("lampBrass",x,y,z+.008,.343,.103,.016,{tint:brass,lm:2,skip:"n"});
  k.box("steel",x,y+.017,z+.018,.301,.065,.005,{tint:DARK,lm:1,skip:"n"});
  k.box("lampBrass",x,y+.026,z+.024,.29,.055,.01,{tint:dim(brass,.79),lm:2,skip:"n"});
  k.tube("lampBrass",[[x-.147,y+.084,z+.026],[x+.147,y+.084,z+.026]],.007,5,f(brass));
}

export function numberPlate(k:Kit,x:number,y:number,text:string,z=0) {
  k.box("lampBrass",x,y-.112,z+.012,.38,.224,.024,{tint:brass,lm:2,skip:"n"});
  SIGNS.push({...k.place([x,y,z+.027]),w:.357,h:.203,text,bg:"#243239",edge:"#bc9758",fg:"#fae4b7",font:"serif"});
}

// ------------------------------------------------------------------------------------------ shutters
/** How far each window's two leaves stand open (radians; 0: shut, π: folded flat on the wall), as whoever lives there left them. `calm`: nothing that would stand in a balcony's way. */
export function shutterTurns(k: Kit, x: number, y: number, calm = false): P {
  const u = pickAt(k, x, y, 23), v = pickAt(k, x, y, 29), d = Math.PI / 180, j = (a: number) => (a + (v - 0.5) * 8) * d, L: P[] = [[176, 174], [175, 152], [172, 118], [146, 156], [2, 174], [175, 2], [1.5, 1.5], [24, 38], [100, 168], [172, 176]], q = u < 0.24 ? 0 : u < 0.36 ? 1 : u < 0.46 ? 2 : u < 0.56 ? 3 : u < 0.64 ? 4 : u < 0.71 ? 5 : u < 0.83 ? 6 : u < 0.9 ? 7 : u < 0.95 ? 8 : 9, [a, b] = L[calm ? [0, 1, 9, 3, 4, 5, 6, 7, 0, 9][q] : q];
  const t = (g: number) => (g < 5 ? g * d : Math.min(176.5 * d, j(g))); return [t(a), t(b)];
}
/** One louvred leaf on its hinge at (x, z): `s` 1 for the right one, -1 for the left; `turn` as above. A frame with a rail across, slats that let the air through and not the sun. */
export function shutterLeaf(k: Kit, x: number, y: number, z: number, w: number, h: number, s: 1 | -1, turn: number, c: RGB, lm = 5) {
  const T = 0.017, st = 0.062, mid = h * 0.44, open: P[] = [[0.085, mid - 0.04], [mid + 0.04, h - 0.075]], both = turn > 0.09 && turn < 2.9, shut = turn <= 0.09, hole = (a: number, b: number): P[] => [[st, a], [w - st, a], [w - st, b], [st, b]];
  k.at(x, y, z, s > 0 ? -(Math.PI - turn) : Math.PI - turn, () => { // (its own frame: from the hinge along x, away from the window when it is open)
    const X = (u: number) => s * u, side = (front: boolean) => { const q = front ? 1 : -1; // `front`: the side that looks at the street when it is folded back
      k.poly("wood", [q > 0 ? Math.min(0, s * w) : Math.max(0, s * w), 0, q * T], [q, 0, 0], [0, 1, 0], [[0, 0], [w, 0], [w, h], [0, h]], open.map(([a, b]) => hole(a, b)), { tint: c, lm });
      for (const [a, b] of open) { const n = Math.max(3, Math.round((b - a) / 0.082)), xs = [X(st), X(w - st)].sort((m, o) => (m - o) * q), rows: V3[][] = [[], []], shade: number[] = []; for (let i = 0; i < n; i++) { const y0 = a + ((b - a) * i) / n, y1 = a + ((b - a) * (i + 0.86)) / n; for (const [Y, d, g] of [[y0, 0.014, 0.98], [y1, 0.0, 0.5]] as [number, number, number][]) { rows[0].push([xs[0], Y, q * d]); rows[1].push([xs[1], Y, q * d]); shade.push(g); } } k.grid("wood", rows, { tint: dim(c, 0.94), lm: lm * 0.6, flip: true, rot: true, shade, noCast: true, fine: true }); k.grid("wood", [[[xs[1], a, -q * 0.004], [xs[0], a, -q * 0.004]], [[xs[1], b, -q * 0.004], [xs[0], b, -q * 0.004]]], { tint: dim(c, 0.6), lm: 1, noCast: true, flip: true }); /* (what one sees from afar: a board) */ } };
    // (seen folded back: its outer face looks out; shut: the other face does)
    if (!shut) side(true); if (shut || both) side(false);
    const e: P[] = [[0, 0], [w, 0], [w, h], [0, h], [0, 0]]; k.grid("wood", [e.map(([u, v]): V3 => [X(u), v, -T]), e.map(([u, v]): V3 => [X(u), v, T])], { tint: dim(c, 0.9), lm: 2, flip: s < 0 });
    for (const v of [h * 0.16, h * 0.84]) k.box("steel", X(0.07), v, (shut ? -1 : 1) * (T + 0.003), 0.14, 0.026, 0.006, f(IRON, 0.4, { noCast: true, pc: true }));
  });
}

// The shared wall builder still asks for bars at old openings. Leave those panes clear.
export function bars(_k:Kit,_h:Hole,_kind?:0|1|2,_tint?:RGB) {}

// ------------------------------------------------------------------------------------------ small things
/** A sill's underside: the nose that throws the rain off, a hand's breadth out of the wall. */
export const dripNose = (k: Kit, x: number, y: number, w: number, z: number, c: RGB) => k.box("stucco", x, y, z, w, 0.026, 0.022, { tint: dim(c, 0.88), lm: 1, fine: true, pc: true, skip: "n" });
/** A grey junction box with the pipes that go into it (`to`: where they lead, up or down along the wall). */
export function junction(k: Kit, x: number, y: number, to: number[]) { k.box("steel", x, y - 0.07, 0.034, 0.15, 0.15, 0.068, { ...f([0.52, 0.53, 0.52], 2), bevel: 0.008, skip: "n" }); k.box("steel", x, y - 0.052, 0.071, 0.115, 0.115, 0.006, f([0.58, 0.59, 0.57], 0.6, { noCast: true })); to.forEach((Y, i) => { const X = x + (i - (to.length - 1) / 2) * 0.045; k.tube("steel", [[X, y + (Y > y ? 0.08 : -0.07), 0.026], [X, Y, 0.026]], 0.0105, 5, f(ZINC, 0.4)); const n = Math.floor(Math.abs(Y - y) / 0.9); for (let q = 1; q <= n; q++) k.box("steel", X, y + ((Y - y) * q) / (n + 0.6), 0.016, 0.05, 0.016, 0.034, f(ZINC, 0.3)); }); }
/** Split granite set round a house's four corners, long and short in turn, 25 mm proud, from y0 to y1. */
export function quoins(k: Kit, W: number, D: number, y0: number, y1: number, c: RGB, h = 0.36) {
  const n = Math.floor((y1 - y0) / h), H = (y1 - y0) / n, e = 0.026; for (const [x, z, sx, sz] of [[0, 0, 1, -1], [W, 0, -1, -1], [0, -D, 1, 1], [W, -D, -1, 1]]) for (let i = 0; i < n; i++) { const a = i % 2 ? 0.52 : 0.3, b = i % 2 ? 0.3 : 0.52; k.box("hammered", x + sx * (a / 2 - e), y0 + i * H + 0.0065, z + sz * (b / 2 - e), a, H - 0.013, b, { tint: dim(c, 0.97 + 0.05 * pickAt(k, x + i, z, 5)), lm: 4, off: [i * .39, z + x * .2], skip: "" }); }
}
