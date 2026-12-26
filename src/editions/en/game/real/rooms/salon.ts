// Snip & Style. The oak drawers, lights and oval mirrors belong to the same pair of stations.
import { rng } from "@/game/real/kit";
import { onTop } from "../maple/r1-surfaces";
import { HARBOR as C, milkPendant, sash } from "../maple/in-parts";
import { hydrangeas, asters } from "../maple/in-garden";
import { shipPainting } from "../maple/in-art";
import { oval, salonSigns, salonLabels, wildRose, products, salonTill, tipScreen, booking, wrappedBox, mapleLeaves, towelPile, shears, fallCover } from "../maple/r-salon";
import type { Spot } from "@/game/real/folk";
import { blow, bulbs, cape, cat, clippings, combs, diary, hoodDryer, iron, polish, roundBrush, stylingChair, trolley, washUnit } from "@/game/real/rooms/beauty";
import { leaves } from "@/game/real/rooms/boughs";
import { cart, pump, squeezed, tub, twig } from "@/game/real/rooms/coiffeur";
import { bin, cloth, extinguisher, floorDrain, handCard, papers, pipe, powerStrip, receipts, spray, tipJar } from "@/game/real/rooms/details";
import { BRASS, WHITE, basket, cup, caneChair, drumTable, floorLamp, framed, garrafon, glass, jar, minisplit, posy, pot, shelf, socket, sofa, spots, stool, table } from "@/game/real/rooms/furniture";
import { bottle, labels } from "@/game/real/rooms/goods";
import { fern } from "@/game/real/rooms/greens";
import { bookcase, carton, catAsleep, coatStand } from "@/game/real/rooms/home";
import { radio } from "@/game/real/rooms/house";
import { mirrors } from "@/game/real/rooms/mirrors";
import { phone } from "@/game/real/rooms/office";
import { ceiling, curtain, curtainRod, door, entrance, floor, line, wall, windowIn, PANE } from "@/game/real/rooms/parts";
import { hex, mul, type RGB, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { disc, vessel, round, soft, staves } from "@/game/real/rooms/shapes";

const LIME=hex("#e2cbc0"), OAK=hex("#b58962"), BRONZE=hex("#423935"), STONE=hex("#efe6de"), LINEN=hex("#e8d9c9");
const DRAPE=hex("#c5b5a7"), BLUSH=hex("#b97376"), ROSE=hex("#d4a19a"), SAGE=hex("#8a9384"), COCOA=hex("#754d43");
const CREAM=C.chalk, GOLD=C.brass, MINT=hex("#9fa79b"), OX=hex("#a66562"), DAY:RGB=[1,.9,.77];
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, calm: 0.8, t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  at("ana", -3, -2.56, P, "sit", { top: "#f0e2d2", bottom: "#7a4334" }, { seat: 0.52 }), at("lucy", 1, -2.56, P, "sitTalk", { top: "#8f9f7f", bottom: "#efe4d2", hair: "#5e4a3a" }, { seat: 0.52, busy: { do: "phone" } }), at("mark", 1.27, -1.99, P + 0.4, "talkB", { top: "#20242a", bottom: "#d8c7a4" }, { busy: { do: "wipe", desk: [1.21, 0.36], tint: "#f4ecdc" } }),
  at("vera", -5.22, -0.6, P / 2, "sit", { top: "#d9a04a", bottom: "#efe4d0" }, { seat: 0.44, busy: { do: "phone", lean: -0.22 } }), at("sophie", 4.28, 3.0, P, "sit", { top: "#efe6d8", bottom: "#b9694a" }, { seat: 0.44, hold: undefined }), at("ines", -3.3, 1.97, P, "sitTalk", { top: "#d59a86", bottom: "#4a5560" }, { seat: 0.455 }), at("pili", -3.3, 0.43, 0, "sitTalk", { top: "#24464a", bottom: "#24464a" }, { seat: 0.455, busy: { do: "write" } }),
];
const HAIR = [hex("#a8433f"), hex("#d98b7c"), hex("#8f2f45"), hex("#e9c7b4"), hex("#c2613c"), hex("#7a4334"), hex("#d9a04a"), hex("#b98fa0"), hex("#8f9f7f"), hex("#f0dcc8")];
export const salon: RoomSpec = {
  id: "salon", face: "n", h: 4.2, views: { front: 15, left: 9, back: 3 }, people, day: 8, exposure: 4.15, outside: 1.6, deep: -0.15, polish: 0.48,
  *build(R) {
    mirrors(R); const { k, w, d } = R, lamp = (p: V3, q: number) => R.lamp(p, q);
    // ---- the shell
    yield; const inn=entrance(R,{frame:CREAM,leaf:OX,h:2.7,mat:hex("#a28a7d")});
    yield; const shop=[{x:.45,y:.55,w:3.15,h:2.6},{x:8.4,y:.55,w:3.15,h:2.6}];
    yield; const side={x:6.55,y:.6,w:2.3,h:2.95}, high={x:8.45,y:3.05,w:2.9,h:.72};
    yield; const L={tint:LIME,mat:"plaster",skirt:{h:.143,tint:C.cream,mat:"lacquer"},crown:CREAM,
      dado:{h:1.215,mat:"flatPanel",tint:hex("#b7aaa3"),rail:C.cream}};
    yield; wall(R,"back",[high],{...L,dado:{...L.dado,rail:undefined}});
    yield; wall(R,"left",[side],{...L,dado:{...L.dado,rail:undefined}});
    yield; wall(R,"right",[],L); yield; wall(R,"front",[inn,...shop],L);
    yield; R.wall("left",()=>line(k,d,1.215,[side,{x:3.17,y:0,w:1.56,h:2.3}],[[0,-.025],[.028,-.02],[.028,.018],[0,.025]],"lacquer",C.cream));
    yield; for(const q of shop)sash(R,"front",q,{pairs:2,sill:.12});
    yield; sash(R,"left",side,{pairs:2,sill:.25});
    yield; windowIn(R,"back",high,{frame:CREAM,sillTint:CREAM,panes:[3,1]});
    yield; R.wall("back",()=>{
      const {x,y,w,h}=high, trim={tint:C.cream,lm:8,bevel:.005,skip:"n"};
      k.rect("pic-lit",[x,y,PANE+.005],[w,0,0],[0,h,0],{pic:R.pic(w,h,mapleLeaves,330),lm:.4,noCast:true});
      for(const X of [x-.032,x+w+.032])k.box("lacquer",X,y,.016,.083,h,.032,trim);
      k.box("lacquer",x+w/2,y+h,.021,w+.204,.096,.042,trim);
      k.box("lacquer",x+w/2,y-.042,.059,w+.245,.042,.118,trim);
      k.box("lacquer",x+w/2,y-.119,.019,w+.144,.077,.038,trim);
    });
    yield; curtainRod(R, "left", side.x - 0.4, side.x + side.w + 0.4, 3.72, 0.175, BRASS); yield; curtain(R, "left", side.x - 0.38, side.x + 0.06, 0.05, 3.7, DRAPE, { out: 0.175, deep: 1.35, folds: 6 }); yield; curtain(R, "left", side.x + side.w - 0.06, side.x + side.w + 0.38, 0.05, 3.7, DRAPE, { out: 0.175, deep: 1.35, folds: 6 });
    yield; floor(R,"floorboards",{tint:hex("#936c55"),rot:true});
    yield; const floorFace=k.pieces[k.pieces.length-1];
    // Low rubber standing mats, just below the steel feet of the chairs.
    yield; const mat=R.pic(1.58,1.42,(g,w,h)=>{
      const grain=rng(332);
      g.fillStyle="#524442";g.fillRect(0,0,w,h);
      for(let i=0;i<29000;i++) {
        g.fillStyle=i%2?"rgba(20,15,12,.14)":"rgba(220,210,198,.064)";
        g.fillRect(w*grain(),h*grain(),1.7,1.1);
      }
      for(const r of [.478,.462,.43]) {
        g.lineWidth=r>.47?w*.035:w*.004;
        g.strokeStyle=r>.47?"#342e2b":"#786960";
        g.beginPath(); g.ellipse(w/2,h/2,w*r,h*r,0,0,2*P); g.stroke();
      }
    },215,"standing-mat");
    yield; onTop(k,floorFace,()=>{
      for(const x of [-3,1]) {
        const oval=Array.from({length:36},(_,i):[number,number]=>[.79*Math.cos(i*P/18),.71*Math.sin(i*P/18)]);
        k.poly("pic",[x,.00196,-2.5],[1,0,0],[0,0,-1],oval,[],{pic:mat});
      }
    });
    yield; ceiling(R,{mat:"pressedTin",tint:hex("#e4d8c8")});
    yield; yield* leaves(R,"left",side,{seed:2,open:.5,gaps: 1.33, far: true });
    yield; for(const [i,q] of shop.entries())yield* leaves(R,"front",q,{seed:5+i,open:.34,gaps: 1.49, far: true });
    // Two stations, each with a socket for the dryer and the iron.
    yield; R.wall("back", () => {
      const clear=[.34,2.18,6.18].map((x,i)=>({x,y:.45,w:i?1.64:.96,h:2.3}));
      line(k,w,1.215,clear,[[0,-.025],[.028,-.02],[.028,.018],[0,.025]],"lacquer",C.cream);
      for (const [i,x] of [3,7].entries()) {
        oval(k,x);
        for(const s of [-1,1]){
          const X=x+s*.7;
          bulbs(k,X,1.17,2.46,7,p=>R.lamp(p,1.6,[1,.85,.66],.05),{r:.041,glow:[3,2.25,1.45]});
          for(const d of [-1,1])k.box("brass",X+d*.0415,1.164,.013,.008,1.302,.026,{tint:C.brass,lm:4,bevel:.002,skip:"n"});
          for(const h of [1.162,2.46])k.box("brass",X,h,.015,.075,.008,.03,{tint:C.brass,lm:3,bevel:.001,skip:"n"});
        }
        k.box("oak", x, 0.7, 0.204, 1.5, 0.15, 0.372, { tint: OAK, lm: 12, bevel: 0.008, skip: "n" }); k.box("oak", x, 0.85, 0.211, 1.54, 0.03, 0.398, { tint: mul(OAK, 1.06), lm: 18, bevel: 0.006, skip: "" }); for (const s of [-1, 1]) { k.box("oak", x + s * 0.37, 0.72, 0.395, 0.71, 0.11, 0.012, { tint: mul(OAK, 0.96), lm: 7, bevel: 0.003, skip: "n" }); soft(k, "brass", x + s * 0.37, 0.763, 0.408, 0.024, 0.024, 0.026, { tint: BRASS, lm: 2, e: 1, seg: 10, rows: 6 }); k.tube("brass", [[x + s * 0.6, 0.7, 0.02], [x + s * 0.6, 0.45, 0.02], [x + s * 0.6, 0.69, 0.34]], 0.008, 6, { tint: BRASS, lm: 2 }); }
        const y = 0.88, S = i ? -1 : 1; vessel(k,"gloss", x - S * 0.6, y, 0.18, [[0.035, 0], [0.042, 0.02], [0.04, 0.11], [0.044, 0.115]],.003,{tint:[ROSE,SAGE][i],lm:9,seg:16}); for (let j = 0; j < 5; j++) { const a = j * 1.3, X = x - S * 0.6 + Math.cos(a) * 0.018, Z = 0.18 + Math.sin(a) * 0.018; k.tube(j % 2 ? "oak" : "lacquer", [[X, y + 0.03, Z], [X + Math.cos(a) * 0.03, y + 0.2 + (j % 3) * 0.03, Z + Math.sin(a) * 0.03]], 0.0055, 6, { tint: j % 2 ? OAK : [0.03, 0.03, 0.03], lm: 2 }); if (j < 2) soft(k, "wool", X + Math.cos(a) * 0.032, y + 0.19 + (j % 3) * 0.03, Z + Math.sin(a) * 0.032, 0.04, 0.07, 0.04, { tint: [0.06, 0.045, 0.04], lm: 3, e: 1, seg: 9, rows: 6 }); }
        k.at(x-.04,y+.004,.24,1.26,()=>{
          blow(k,0,0,0,0,[BLUSH,BRONZE][i]);
          const grill=Array.from({length:16},(_,j):[number,number]=>[.023*Math.cos(P*j/8),.023*Math.sin(P*j/8)]);
          const mesh=R.pic(.046,.046,(g,w,h)=>{
            g.fillStyle="#252327";g.fillRect(0,0,w,h);
            g.lineWidth=w*.023;
            for(let j=1;j<=6;j++) {
              g.strokeStyle=j===6?"#c8b3a5":"#766962";
              g.beginPath();g.arc(w/2,h/2,w*.079*j,0,2*P);g.stroke();
            }
            g.strokeStyle="#99847b";
            for(let j=0;j<9;j++) {
              const t=j*2*P/9;
              g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w*(.5+.47*Math.cos(t)),h*(.5+.47*Math.sin(t)));g.stroke();
            }
          },2800,"dryer-grille");
          k.poly("pic-gloss",[0,.032,.13],[1,0,0],[0,1,0],grill,[],{pic:mesh,lm:1});
        });
        roundBrush(k,x+S*.335,y,.215,S*.36);
        roundBrush(k,x+S*.433,y,.201,S*.23,.85);
        const B=labels("bottle");
        for(let j=0;j<4;j++)bottle(k,B[[9,8,10,9][(j+i)%4]],x+S*(.52+j*.062),y,.096+(j%2)*.05,.026,.19-(j%3)*.025,
          [hex("#e9c7b4"),hex("#dfe6dc"),hex("#e9c79a"),ROSE][j],[WHITE,BRASS][j%2],-.3);
        combs(k,x-S*.476,y,.103);
        iron(k,x-S*.304,y,.225,P+S*.17,i?"curl":"flat",[BRONZE,COCOA][i]);
        spray(k,x+S*.196,y,.09,.4,hex("#85a9a9"));
        const towel=k.pieces.length;
        cloth(k,x+S*.191,y,.311,.09,hex("#636663"),{stripe:hex("#bb8a77"),s:.582});
        for(const p of k.pieces.slice(towel)) p.uv=p.uv.map(v=>v*3.1);
        shears(k,x+S*.191,y+.015,.311);
        // Leave the cords in the space behind each drawer.
        const ends=i?[[.232,.172,.3,.004],[.08,.194,-.1,.009]]:[[-.39,.199,-.3,.004],[.08,.194,.1,.009]];
        for(const [a,z,b,h] of ends){
          socket(k,x+b,.5);
          k.tube("rubber",[[x+a,y+h,z],[x+a-.027,y+.004,z-.046],[x+a-.044,y+.004,.006],
            [x+a-.044,.7,.005],[x+b+.02,.6,.03],[x+b,.52,.035]],.0032,5,{tint:BRONZE,lm:1,pc:true});
        }
        if(i)handCard(R,x-.612,y,.322,"Reserved\n3:00 pm",{w:.131,h:.085,rot:.12});
        else posy(k,x-S*.663,y,.305,STONE,ROSE,4,.93);
      }
      framed(k,1.72,1.727,.335,.411,R.pic(.335,.411,cat("Mochi"),600,"salon-cat"),BRASS,{f:.013,mat:"brass"});
      salonSigns(R);
      // Rolled towels and a small jug of hydrangeas.
      shelf(k,10.4,1.62,1.3,.28,OAK,{iron:BRASS});
      towelPile(k,10.213,1.62,.139);
      hydrangeas(k,10.824,1.62,.137,1.57,21,hex("#98637a"));
      // Hooks between the mirrors and the basins.
      k.box("lacquer", 8.735, 1.706, 0.011, 1.14, 0.103, 0.022, { tint: mul(MINT, 0.8), lm: 6, bevel: 0.004, skip: "n" }); for (const [i, x] of [8.28, 8.735, 9.19].entries()) cape(k, x, 1.73 + (i % 2) * 0.01, [BLUSH,hex("#897278"),LINEN][i], i + 2, { l: 0.98 - i * 0.05, mat:"linen" });
      framed(k,11.35,2.35,.463,.611,R.pic(.463,.611,wildRose,513),C.walnut,{mount:.05,f:.021});
    });
    yield; door(R, "back", 0.82, 0.82, 2.08, C.oak, C.cream, { mat: "oak" }); R.solids.push([-3.76, -5, -2.24, -4.58], [0.24, -5, 1.76, -4.58]); yield; stylingChair(k, -3, -2.5, P + 0.06, OX); yield; stylingChair(k, 1, -2.5, P, OX);
    yield; trolley(k, -1, -3.7, 0.12,{tint:BRONZE}); for (const x of [4.4,5.42]){
      washUnit(k,x,-2.9,0,OX,ROSE,STONE,"lacquer");
      for(const [i,dx] of [-.05,.13].entries()){
        disc(k,"gloss",x+dx,.9121,-4.1,.0095,{tint:i?hex("#4a7594"):OX,lm:2,seg:12});
        for(const end of [-1,1])soft(k,"brass",x+dx+end*.03,.892,-4.1,.016,.016,.016,{tint:BRASS,lm:1,e:1,seg:8,rows:4});
      }
    }
    yield; R.solids.push([4.95, -4.15, 5.95, -3.4], [5.05, -3.4, 5.85, -2.45]); yield; floorDrain(k, 4.92, -2.35); yield; bin(R, 3.62, -4.6, 0.2); R.solids.push([3.45, -4.8, 3.8, -4.4]); yield; hoodDryer(k, -5.2, -0.6, P / 2, ROSE, { hood: CREAM });
    // A few clippings near the chair.
    yield; clippings(k, 0.98, -2.42, 0.47, 68, [[0.2, 0.12, 0.07], [0.28, 0.17, 0.1], [0.13, 0.08, 0.05]], 3); yield; clippings(k, -2.95, -2.35, 0.44, 49, [[0.42, 0.26, 0.13], [0.55, 0.36, 0.2]], 5);
    yield; { const [x, z] = [3.42, -3.75]; basket(k, x, 0, z, 0.24, 0.46, [0.9, 0.78, 0.6]); for (let i = 0; i < 6; i++) soft(k, "wool", x + Math.cos(i * 2.3) * 0.09, 0.36 + (i % 3) * 0.045, z + Math.sin(i * 2.3) * 0.09, 0.2, 0.12, 0.17, { tint: [CREAM, ROSE, CREAM, MINT, CREAM, ROSE][i], lm: 6, e: 0.8, seg: 14, rows: 7, at: (p, u) => [p[0], p[1] + 0.012 * Math.sin(u * 19 + i), p[2]] }); R.solids.push([x - 0.24, z - 0.24, x + 0.24, z + 0.24]); }
    // Keep an open stretch of wall above the shampoo chairs.
    yield; R.wall("right",()=>{
      minisplit(k,1,3.3);socket(k,5.9,.35);spots(k,2.2,8.6,3.92,1.15,-1,5,lamp,{power:10,up:.28});
      shipPainting(R,6.95,2.32,1.58,.95,17);
      for(const [i,x] of [5.51,8.395].entries()){
        framed(k,x,2.32,.624,.829,R.pic(.624,.829,i?wildRose:twig("#f9f2df","#4d5e43","#9c6870",12,"Goldenrod"),467),
          C.walnut,{mount:.051,f:.022});
      }
    });
    // ---- the corner to wait in
    yield; disc(k, "woolRug", 3.8, 0.003, 2.3, 1.2, { tint: hex("#bd9c91"), lm: 12, seg: 48, noCast: true });
    yield; R.lamp([3.0, 1.9, 2.7], 13, DAY, 0.3); /* (what the front windows give this corner) */
    // Take-home products and clean towels.
    yield; k.at(3.14, 0, 0.98, 0, () => { const x = 0, z = 0, B = labels("bottle"); bookcase(k, x, z, 0, 1.72, 0.94, 0.36, 3, 2, { wood: MINT, mat: "lacquer", back: SAGE, foot: 0.07 }, (i, j, y, x0, x1, hi) => { const m = (x0 + x1) / 2; if (i < 2) { const Z = z + 0.09, lab = (n: number) => R.pic(0.13, 0.108, twig(...LABELS[n],products[n]), 700, "twig" + n), W1: RGB = [0.86, 0.84, 0.8], K: RGB = [0.035, 0.035, 0.038], AM = hex("#5a2c16"); if (i === 0 && j) { pump(k, m - 0.13, y, Z, 1.12, hex("#efe3cf"), W1, lab(0), 0.5); pump(k, m + 0.01, y, Z - 0.02, 1.08, hex("#dfb3a2"), K, lab(1), 0.2); pump(k, m + 0.14, y, Z, 1.1, hex("#b2505a"), W1, lab(2), -0.3); } else if (i === 0) { pump(k, m - 0.14, y, Z, 1.12, AM, K, lab(3), 0.4); pump(k, m, y, Z - 0.02, 1.12, AM, K, lab(4), 0.1); squeezed(k, m + 0.14, y, Z, 1.1, hex("#dc9aa0"), hex("#dfd0c0"), lab(5), -0.1); } else if (j) { tub(k, m - 0.12, y, Z, 0.052, 0.075, hex("#d08a92"), hex("#c77a86"), lab(5)); squeezed(k, m + 0.03, y, Z - 0.01, 1.35, hex("#efe3cf"), W1, lab(0), 0.1); pump(k, m + 0.16, y, Z - 0.03, 1.05, hex("#dfb3a2"), W1, lab(1), -0.2); } else { tub(k, m - 0.06, y, Z - 0.03, 0.098, 0.2, hex("#a16442"), hex("#c1a076"), R.pic(0.34, 0.11, twig("#f7e9d8", "#5e392f", "#a56453", 9, "Hair mask"), 620)); tub(k, m + 0.14, y, Z, 0.05, 0.07, hex("#efe3cf"), W1, lab(3)); } } else if (j === 0 && i === 2) { for (let a = 0; a < 3; a++) k.box("wool", m, y + a * 0.058, z + 0.02, 0.32 - a * 0.01, 0.058, 0.24, { tint: [CREAM, ROSE, CREAM][a], lm: 6, bevel: 0.022, skip: "" }); } else for (let a = 0; a < 4 - ((i + j) % 2); a++) bottle(k, B[[9, 10, 8, 0][(i + j * 2 + (a >> 1)) % 4]], x0 + 0.095 + a * 0.122, y, z + 0.06 - (a % 2) * 0.05, 0.046 + (a % 2) * 0.004, Math.min(hi,.31-((i+j+a)%3)*.04), [hex("#efdcc6"), hex("#6b3f26"), hex("#d98b9a"), hex("#cfdcc8")][(i + j + (a >> 1)) % 4], [BRONZE, WHITE, BRASS][(i + j) % 3], a * 0.09 - 0.1); });
      for(const y of [.07,.491,.912])k.box("oak",0,y,.186,1.72,.028,.012,{tint:OAK,lm:8,skip:"n",bevel:.002});
      // The room sees both sides of this cabinet.
      k.box("beadboard",0,.07,-.189,1.72,.87,.018,{tint:mul(MINT,1.19),lm:10,skip:"s"});
      for(const y of [.07,.882]) k.box("lacquer",0,y,-.204,1.72,.058,.012,{tint:MINT,lm:6,bevel:.002,skip:"s"});
      for(const x of [-.831,0,.831]) k.box("lacquer",x,.128,-.204,.058,.754,.012,{tint:MINT,lm:6,bevel:.002,skip:"s"});
      hydrangeas(k,x-.55,.94,z,1.67,37,hex("#9f6b6f"));
      asters(k,x-.117,.94,z,1.32,29,hex("#8c688c"));
      hydrangeas(k,x+.545,.94,z,1.07,58,hex("#9c7590"));
    }); R.solids.push([2.24, 0.76, 4.04, 1.2]); yield; cart(k, 1.86, 1.1, 0.1, { deep: true }); R.solids.push([1.6, 0.9, 2.18, 1.32]);
    yield; garrafon(k,5.62,1.6,-P/2,{stand:OAK,clear:true});
    yield; k.lathe("gloss",5.62,.91,1.6,[[.14,0],[.139,.004],[.052,.004],[.049,0]],20,{tint:WHITE,lm:6});
    yield; R.solids.push([5.4,1.38,5.9,1.82]);
    yield; sofa(k, 3.8, 3.2, P, 2.0, hex("#baa6a1"), { feet: OAK, pillows: [CREAM, ROSE], cap: true }); yield; catAsleep(k, 3.28, 0.445, 3.08, 0.8); yield; drumTable(k, 3.8, 1.9, 0.4, 0.42, { tint: STONE }); yield; asters(k,3.592,.42,1.823,.83,33);
    yield; cup(k,3.624,.42,2.071,CREAM,{fill:hex("#492a19"),turn:P,s:.88});
    yield; k.at(3.94,.42,1.98,.3,()=>{
      const i=labels("cover")[5], e=.012/8, X=i%8,Y=Math.floor(i/8);
      k.box("paper",0,0,0,.2,.006,.27,{tint:WHITE,lm:5,skip:"t"});
      k.rect("goods-gloss",[-.1,.0062,.135],[.2,0,0],[0,0,-.27],{pic:[X/8+e,1-(Y+1)/8+e,(X+1)/8-e,1-Y/8-e],lm:12,noCast:true});
    });
    yield; k.at(3.92,.426,1.97,.55,()=>{
      k.box("paper",0,0,0,.2,.006,.27,{tint:WHITE,lm:5,skip:"t"});
      k.rect("pic-gloss",[-.1,.0063,.135],[.2,0,0],[0,0,-.27],{pic:R.pic(.2,.27,fallCover,1410),lm:10,noCast:true});
    });
    yield; glass(k, 4.05, 0.42, 1.72, 0.033, 0.12, hex("#c0d8e0")); yield; floorLamp(k, 5.45, 3.6, lamp, { power: 10 }); R.solids.push([5.25, 3.4, 5.65, 3.8]);
    // Rose upholstery and a pale stone counter by the door.
    yield; { const cx = -4.2, cz = 2.8, W = 2.2, D = 0.9, top = 1.06, F = cz + D / 2, B = cz - D / 2; k.box("marble", cx, top - 0.045, cz, W, 0.045, D, { tint: STONE, lm: 22, bevel: 0.012, skip: "" }); k.box("lacquer", cx, 0.08, cz, W - 0.14, top - 0.125, D - 0.14, { tint: mul(OX, 0.7), lm: 8, skip: "tb" }); k.box("rubber", cx, 0, cz, W - 0.2, 0.08, D - 0.2, { tint: [0.03, 0.025, 0.02], lm: 4, skip: "tb" }); const t = (i: number) => mul(OX, 1.0 + (i % 3) * 0.04), q = { lm: 12, bulge: .66 }; staves(k, "leather", cx - W / 2 + 0.06, F - 0.075, (W - 0.12) / 16, 0, 16, .1, top-.066, t, q); staves(k, "leather", cx + W / 2 - 0.075, F - 0.06, 0, -(D - 0.12) / 6, 6, .1, top-.066, t, q); staves(k, "leather", cx - W / 2 + 0.075, B + 0.06, 0, (D - 0.12) / 6, 6, .1, top-.066, t, q); for (const y of [.078, top-.066]) k.box("brass", cx, y, cz, W - .012, .022, D - .012, { tint: BRASS, lm: 6, bevel:.004,skip:"" });
      diary(R,-4.52,top,2.68,P-.08,[
        "9:00|Cut and wash|x","10:00|Layers|x","11:30|Bangs trim|x","12:00|Blow-dry|x","1:00|Lunch|x",
        "2:00|Walk-in","3:00|Jessie • Cut","4:00|Manicure","5:00|Wash","9:00|Wedding party","11:00|Trim","2:00|Blow-dry"
      ]);
      salonTill(R,-3.55,top,2.72);
      receipts(R,-3.93,top,2.62,P+.15,{tint:BRONZE});
      k.tube("rubber",[[-3.75,top+.005,3.02],[-3.774,top+.003,3.04],[-3.819,top+.003,3.04]],.0032,6,{tint:BRONZE,lm:1});
      tipScreen(R,-4.115,top,3.067); tipJar(R,-3.42,top,3.09,"Tips");
      booking(R,-4.69,top,3.062);
      hydrangeas(k,-5.088,top,3.025,1.139,32,ROSE);
      k.at(-4.98,top,2.66,P-.3,()=>{
        phone(k,0,0,0,0,hex("#aea193"));
        k.box("lacquer",-.058,.034,.064,.05,.024,.021,{tint:BRONZE,lm:3,bevel:.002});
        for(const a of [-1,1])k.poly("lacquer",[a*.1002,0,0],[0,0,1],[0,1,0],
          [[-.09,0],[.09,0],[.09,.02],[-.09,.075]],[],{tint:hex("#aea193"),lm:4,flip:a>0});
      }); jar(k, -4.4, top, 3.08, 0.055, 0.12, hex("#d98b7c"), { level: 0.6 }); k.lathe("gloss", -4.24, top, 2.6, [[0,0],[.034,0],[.04,.09],[.036,.092],[.03,.006],[0,.006]], 14, { tint: MINT, lm: 3 }); for (let i = 0; i < 4; i++) k.tube("lacquer", [[-4.24 + (i % 2) * 0.01, top + 0.03, 2.6], [-4.24 + Math.cos(i * 1.7) * 0.03, top + 0.15 + (i % 2) * 0.02, 2.6 + Math.sin(i * 1.7) * 0.03]], 0.004, 5, { tint: [BLUSH, BRONZE, [0.05, 0.12, 0.3] as RGB, OX][i], lm: 1 }); bin(R,-4.9,2.1,.1,"pedal",SAGE); powerStrip(k, -3.75, 2.25, 0, [[0.2, 0.2]]);
      stool(k, -4.4, 1.95, 0.66, OAK, { seat: "linen", seatTint: LINEN, r: 0.17 }); R.solids.push([-4.6, 1.75, -4.2, 2.15]); for (const x of [-4.75, -3.7]) milkPendant(R,x,2.338,2.85,.68,8); }
    // The polish rack, and a reminder of Jessie's cat.
    yield; R.wall("left", () => {
      shelf(k,1.13,1.56,.746,.245,OAK,{iron:BRASS});
      asters(k,1.13,1.56,.122,1.19,42,hex("#95647c"));
      framed(k, 2.42, 1.784, 0.6, 0.76, R.pic(0.6, 0.76, cat("Mochi"), 380), OAK, { mount: 0.06, f: 0.018 }); radio(k, 3.5, 2.27, 0.2, 0.15, OX); pipe(k, [[0.2, 0.12], [0.2, 4.0]], { tint: LIME }); papers(R, 1.72, 1.52, 3, 4, { w: 0.24, notes: ["Order\nshampoo", "Jessie\n3 pm", "Fresh\ntowels"] });
      const X = 3.95, W = 1.5, D = 0.34, Y = [0.1, 0.52, 0.94, 1.36, 1.7, 2.04]; for (const s of [-1, 1]) k.box("lacquer", X + s * (W / 2 - 0.015), 0, D / 2 + 0.01, 0.03, 2.24, D, { tint: CREAM, lm: 9, bevel: 0.004, skip: "bn" }); k.box("lacquer", X, 0, 0.012, W, 2.24, 0.02, { tint: C.putty, lm: 9, skip: "bn" }); k.box("lacquer", X, 2.24, D / 2 + 0.01, W + 0.02, 0.03, D + 0.02, { tint: CREAM, lm: 11, bevel: 0.004, skip: "n" }); for (const [j, y] of Y.entries()) { k.box("lacquer", X, y - 0.024, D / 2 + 0.01, W - 0.06, 0.024, D - 0.01, { tint: CREAM, lm: 12, bevel: 0.003, skip: "ewn" }); const hi = (Y[j + 1] ?? 2.26) - 0.024; k.box("glow", X, hi - 0.008, D - 0.03, W - 0.2, 0.007, 0.01, { tint: [5, 3.9, 2.7], lm: 0.4, skip: "", noCast: true }); for (const q of [-0.42, 0.42]) R.lamp([X + q, hi - 0.045, D - 0.04], 0.8, [1, 0.8, 0.58]); }
      const B = labels("bottle"), G: RGB[] = [hex("#f3e4d6"), hex("#dfe6dc"), hex("#e9c7b4"), hex("#a55e59"), hex("#e9c79a")]; for (let j = 0; j < 3; j++) for (let i = 0; i < 13; i++) { if ((i * 7 + j * 3) % 11 === 0) continue; const g = Math.floor((i + j * 2) / 3), q = ((i * 13 + j * 29) % 17) / 17 - 0.5; bottle(k, B[[9, 10, 8, 0, 9][(g + j) % 5]], X - 0.64 + i * 0.107 + q * 0.018, Y[j], 0.235 - ((i * 5 + j) % 4) * 0.014, 0.033 + (g % 3) * 0.004, (0.25 - (g % 3) * 0.045) * (1 + q * 0.08), mul(G[(g + j * 2) % 5], 0.95 + ((i * 7) % 5) * 0.025), [WHITE, BRASS, BRONZE][g % 3], -0.25 + q * 0.9); if (i % 2 && (i + j) % 5) bottle(k, B[[9, 10, 8, 0, 9][(g + j) % 5]], X - 0.64 + i * 0.107, Y[j], 0.09, 0.037, 0.25 - (g % 3) * 0.035, G[(g + j * 2) % 5], WHITE, 0); }
      for (let j = 3; j < 6; j++) for (let s = 0; s < 3; s++) { if (s) k.box("lacquer", X, Y[j], 0.3 - s * 0.075, W - 0.12, s * 0.03, 0.07, { tint: CREAM, lm: 6 }); for (let i = 0; i < 26; i++) { const c = HAIR[(Math.floor(i / 2.7) + j * 3 + s) % 10]; if ((i * 5 + s * 7 + j) % 17 === 3) continue; polish(k, X - 0.66 + i * 0.0528, Y[j] + s * 0.03, 0.3 - s * 0.075, mul(c, 0.8 + ((i * 3 + s) % 4) * 0.1), { pc: s > 0 }); } }
      hydrangeas(k,8.10,.605,.117,1.72,4,hex("#af8481"));
      asters(k,7.621,.605,.109,1.19,27,hex("#856597"));
    });
    yield; R.wall("left", () => extinguisher(R, 4.97));
    // A fresh delivery beside the counter.
    yield; carton(k, -2.76, 0, 2.62, 0.09, 0.44, 0.3, 0.36, { tint: [0.62, 0.44, 0.27] }); yield; carton(k, -2.74, 0.3, 2.64, -0.14, 0.38, 0.26, 0.32, { open: true, tint: [0.66, 0.47, 0.29] }); { const B = labels("bottle"); for (let i = 0; i < 5; i++) bottle(k, B[[9, 10, 9, 8, 9][i]], -2.86 + (i % 3) * 0.1, 0.32, 2.58 + Math.floor(i / 3) * 0.12, 0.033, 0.22, [hex("#f3e4d6"), hex("#e9c7b4")][i % 2], [WHITE, BRASS][i % 2], i * 0.5); } R.solids.push([-3.02, 2.4, -2.5, 2.86]);
    yield; coatStand(k, -2.76, 4.66, { wood: mul(OAK, 0.6), hang: [SAGE, GOLD], hat: hex("#e6d2a4") }); R.solids.push([-2.98, 4.44, -2.54, 4.9]);
    // ---- the nail table
    yield; table(k, -3.3, 1.2, 0, 1.08, 0.58, OAK, { h: 0.75 }); yield; caneChair(k, -3.3, 0.43, 0, { seat: 0.455, wood: OAK }); for (const [z, s] of [[1.95, -1]]) { k.lathe("steel", -3.3, 0, z, [[0.2, 0], [0.2, 0.01], [0.05, 0.03], [0.025, 0.05], [0.025, 0.37]], 26, { tint: BRASS, lm: 10 }); soft(k, "weave", -3.3, 0.36, z, 0.42, 0.11, 0.42, { tint: ROSE, lm: 14, e: 1, ev: 0.45, seg: 30, rows: 8 }); void s; }
    yield; k.box("paper", -3.3, 0.75, 1.2, 0.34, 0.012, 0.42, { tint: CREAM, lm: 11, bevel: 0.004 }); yield; soft(k, "wool", -3.3, 0.76, 1.3, 0.24, 0.045, 0.1, { tint: ROSE, lm: 9, e: 0.7, seg: 18, rows: 6 }); for (let i = 0; i < 7; i++) polish(k, -3.7 + (i % 4) * 0.045, 0.75, 1.04 + Math.floor(i / 4) * 0.05, HAIR[(i * 3) % 10]); k.lathe("brass", -2.92, 0.75, 1.02, [[0.075, 0], [0.076, 0.016], [0.066, 0.024], [0.014, 0.030], [0.011, 0.05]], 24, { tint: BRASS, lm: 7 }); k.tube("brass", [[-2.92, 0.77, 1.02], [-2.92, 1.0, 1.02], [-2.93, 1.10, 1.03], [-2.975, 1.175, 1.05], [-3.05, 1.20, 1.09], [-3.13, 1.165, 1.125]], 0.0095, 9, { tint: BRASS, lm: 4 }); k.lathe("lacquer", -3.14, 1.1, 1.13, [[0.062, 0], [0.064, 0.005], [0.04, 0.05], [0.015, 0.065]], 18, { tint: CREAM, lm: 7 }); yield; soft(k, "glow", -3.14, 1.105, 1.13, 0.05, 0.03, 0.05, { tint: [6, 4.8, 3.4], lm: 0.3, e: 1, seg: 10, rows: 5, noCast: true }); R.lamp([-3.14, 1.08, 1.13], 1.8); yield; jar(k, -3.72, 0.75, 1.34, 0.04, 0.09, CREAM); yield; basket(k, -2.9, 0.75, 1.38, 0.08, 0.06);
    // Soap, shampoo and hair oil on the round table.
    yield; k.at(0.95, 0, 2.95, 0, () => { round(k, "marble", 1.25, 0.7, 0.95, 0.5, 0.034, { tint: STONE, lm: 20, seg: 44, edge: "brass", edgeTint: BRASS }); k.lathe("lacquer", 1.25, 0, 0.95, [[0.27, 0], [0.28, 0.02], [0.2, 0.2], [0.17, 0.4], [0.22, 0.62], [0.26, 0.7]], 30, { tint: ROSE, lm: 11 });  round(k, "oak", 1.3, 0.734, 0.98, 0.2, 0.05, { tint: OAK, lm: 14, seg: 28 }); { const B = labels("bottle"); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; bottle(k, B[[9, 9, 10, 8][i % 4]], 1.3 + Math.cos(a) * 0.13, 0.784, 0.98 + Math.sin(a) * 0.13, 0.033, 0.2 - (i % 3) * 0.03, [hex("#e9c7b4"), hex("#f3e4d6"), ROSE][i % 3], [BRASS, WHITE][i % 2], -a); }
        for(let i=0;i<3;i++)wrappedBox(R,.981+i*.005,.734+i*.056,.831);
        asters(k,.98,.734,1.137,.94,15,ROSE);
      }
      handCard(R,1.506,.734,1.22,"Rose soap\n2 for $8",{w:.165,h:.103,rot:.35});
    }); R.solids.push([1.8,3.5,2.6,4.3]);
    // ---- light, plants
    yield; milkPendant(R,3.8,2.72,2.15,.88,14);
    yield; spots(k,-4.6,2.6,3.9,-3.2,-1,6,lamp,{power:11,up:.3});
    yield; milkPendant(R,-3.3,2.04,1.2,.72,9);
    yield; for(const x of [3.9,4.9])milkPendant(R,x,2.684,-3,.74,6);
    yield; pot(k,5.2,.5,.26,.44,STONE,{mat:"gloss"});
    yield; fern(k,5.2,.409,.5,.53,6);
    yield; pot(k,-5.45,4.35,.25,.44,SAGE,{mat:"gloss"});
    yield; fern(k,-5.45,.409,4.35,.47,15);
    yield; R.solids.push([-5.72,4.08,-5.18,4.62]);
    yield; salonLabels(R);
  },
};
// Printed wraps for the pumps, jars and tubes.
const LABELS: [string, string, string, number][] = [["#f3ead9", "#c9824e", "#8a9a5a", 1], ["#f1ddd0", "#b85a52", "#7d8f56", 2], ["#c2626a", "#f1c9a8", "#efe0cc", 3], ["#efe5d3", "#7a4a34", "#b98a5e", 4], ["#ecdccb", "#8a5a6a", "#a9785e", 5], ["#e3a3a8", "#fbeee4", "#b2505a", 6]];
