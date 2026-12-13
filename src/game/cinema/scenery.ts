import * as T from "three";
import { BOARDS, surfboardParts } from "../surf/shapes";
import { colourMerge } from "../world/util";

export type Place = "house" | "school" | "shore" | "sea" | "spin" | "print" | "lagoon" | "sand";
const cream = "#fff2ce";

const navy = "#17394a";

// Background paintings in units of 1/1000 of the frame height. One texture,
// repainted only on location or aspect changes. No second scene render.
export class Scenery {
  private canvas = typeof document !== "undefined" && document.createElement?.("canvas");
  private texture = this.canvas ? new T.CanvasTexture(this.canvas) : undefined;
  private last = "";
  constructor() {
    if (this.texture) {
      this.texture.colorSpace = T.SRGBColorSpace;
      this.texture.generateMipmaps = false;
      this.texture.minFilter = T.LinearFilter;
    }
  }
  dispose() { this.texture?.dispose(); }

  paint(place: Place, aspect: number) {
    if (!this.canvas || !this.texture) return null;
    const key = place + aspect;
    if (key === this.last) return this.texture;
    this.last = key;
    const w = aspect * 1000, wide = aspect > 1.5;
    const scale = wide ? .9 : .65;
    if (this.canvas.height !== 1000 * scale) this.texture.dispose();
    this.canvas.width = Math.ceil(w * scale);
    this.canvas.height = 1000 * scale;
    const c = this.canvas.getContext("2d")!;
    c.scale(scale, scale);
    const gradient = (a: string, b: string, y: number, end: number) => {
      const g = c.createLinearGradient(0, y, 0, end);
      g.addColorStop(0, a); g.addColorStop(1, b); return g;
    };
    const rect = (fill: string | CanvasGradient, x: number, y: number, dx: number, dy: number) => {
      c.fillStyle = fill; c.fillRect(x, y, dx, dy);
    };
    const oval = (fill: string, x: number, y: number, rx: number, ry: number, angle = 0) => {
      c.fillStyle = fill; c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,Math.PI*2); c.fill();
    };
    const path = (fill: string, ...points: number[]) => {
      c.fillStyle = fill; c.beginPath();
      for (let i=0; i<points.length; i+=2) c.lineTo(points[i], points[i+1]);
      c.closePath(); c.fill();
    };
    const palm = (x: number, y: number, size: number, side = 1) => {
      c.save(); c.translate(x,y); c.scale(size*side,size);
      path("#9b6450", -19,0, 7,-212, 71,-378, 93,-378, 40,-208, 20,0);
      path("#754b44", -19,0, 7,-212, 71,-378, 20,-207, 0,0);
      c.translate(88,-367);
      for (const [a,dir] of [[-.64,1],[-.65,-1],[-.23,-1],[-.1,1],[.29,-1],[.44,1],[.8,1]]) {
        c.save(); c.scale(dir,1); c.rotate(a);
        path("#127c70",0,0,57,-51,151,-64,212,-39,283,18,186,-8,150,-30,162,-8,56,-17);
        path("#41ae79",0,0,57,-51,151,-64,212,-39,283,18,176,-35,96,-37);
        c.restore();
      }
      c.restore();
    };
    const flecks = (y: number, count: number, sand: boolean) => {
      for (let i=0; i<count; i++) {
        const x = (i*197.67)%w, yy = y + (i*433.32)%(1000-y);
        oval(i%3 ? "#fffad655" : sand ? "#ad703d38" : "#12677426", x, yy, 3+(i%7)*(sand?1.3:8), sand?2:3);
      }
    };
    if (place === "print" || place === "spin") {
      const print = place === "print";
      rect(print ? gradient("#edb776", "#ffe4af", 0, 920) : gradient("#119ca9", "#6ce3ca", 0, 990), 0,0,w,1000);
      flecks(0,160,print);
      if (print) {
        c.save(); c.translate(w*.5,535); c.rotate(-.16); c.scale(w*.00092,1);
        // Heel left, a narrowed arch and a broad toe. Pressed stitching
        // and three strap plugs distinguish a sandal from a garden pond.
        const sole = (fill: string | CanvasGradient, dy: number, scale: number) => {
          c.save(); c.translate(0,dy); c.scale(scale,scale);
          c.fillStyle = fill; c.beginPath(); c.moveTo(-310,-157);
          c.bezierCurveTo(-88,-150,114,-241,292,-223);
          c.bezierCurveTo(552,-197,518,188,298,228);
          c.bezierCurveTo(124,255,41,108,-185,154);
          c.bezierCurveTo(-550,232,-544,-162,-310,-157); c.fill(); c.restore();
        };
        sole("#ffefbf", 13, 1.06); sole("#bd7945",0,1.04); sole("#efac5a", 19,1);
        sole(gradient("#098797", "#75e9d2", -155,166),31,.93);
        for (const [x,y] of [[-89,126],[-78,-125],[282,19]]) {
          oval("#d39457",x,y,16,19); oval("#ffcf82",x+3,y+5,14,15);
        }
        for (const x of [-340,-281,-222,147,207]) {
          path("#0e879156",x-14,-46,x-31,20,x-12,96,x+6,96,x-10,20,x+4,-46);
        }
        c.restore();
        for (const [x,y] of [[.09,157],[.82,883],[.2,899]]) {
          oval("#c78e5c",x*w,y+9,36,19);
          for (let j=-2;j<3;j++) oval(j%2?"#ff9673":"#fff0c1",x*w+j*10,y,10,26,j*.28);
        }
      } else {
        for (let i=0;i<5;i++) oval("#e1ffff50", w*.92, i*260, 104+i*12, 216);
        path(cream,w,0,w,1000,w*.9,1000,w*.82,712,w*.92,341,w*.85,0);
      }
    } else {
      const school = place === "school";
      const land = place === "shore" || school || place === "lagoon" || place === "sand";
      const h = school ? 538 : place==="lagoon" ? 370 : place==="sand" ? 651 : land ? 568 : 642;
      rect(gradient("#56b9dc","#fff4d4",0,h+25),0,0,w,1000);
      const sunX = w * (school ? .39 : place === "lagoon" ? .2 : .8);
      oval("#fff6bc6b",sunX,185,123,123); oval("#fff3b7",sunX,185,96,96);
      for (const [x,y,s] of [[.08,183,1],[.93,328,1.18],[.46,410,.48]]) {
        c.save(); c.translate(x*w,y); c.scale(s,s);
        for (const [a,b,r] of [[-85,-9,45],[-35,-26,69],[52,-17,50],[116,-7,31]]) oval("#fff9e9",a,b,r,r*.75);
        oval("#fff9e9",0,0,190,17);
        path("#d5ece6",-171,7,130,-19,195,3,179,12,-126,17);
        c.restore();
      }
      for (const x of [0,w]) {
        path("#69afb1",x-550,h,x-280,h-40,x-120,h-98,x+68,h-90,x+435,h);
        path("#568f8c",x-395,h,x-135,h-61,x+74,h-72,x+232,h);
      }
      rect(gradient("#128da3", "#78ecd0",h,h+224),0,h,w,1000-h);
      flecks(h,76,false);
      // A lancha on its mooring.
      const boat = w*(place === "sea" ? .79 : .56);
      path("#ce624b", boat-85,h+27, boat+81,h+28,boat+62,h+52,boat-67,h+51);
      path(cream, boat-90,h+21,boat+91,h+21,boat+78,h+32,boat-85,h+32);
      rect("#877969",boat-41,h-27,5,50); rect("#877969",boat+32,h-27,5,50);
      rect("#fef6d4",boat-52,h-34,103,10);
      if (land) {
        const y = school ? 706 : place==="lagoon" ? 517 : place==="sand" ? 781 : 728;
        rect("#f7ffff",0,y-18,w,35);
        rect(gradient("#ffedbc", "#efb178",y,1000),0,y,w,1000-y);
        flecks(y,80,true);
        if (place==="lagoon") {
          palm(w*1.04,y,.62,-1);
          // The pressed rim is a little coastline at deck height.
          oval("#d6975b",w*.52,867,w*.67,208);
          oval("#ffcf82",w*.52,894,w*.67,208);
          oval("#57dacf",w*.52,921,w*.67,208);
          for (const x of [.12,.16,.82,.86]) oval("#f5b775",x*w,665,18,17);
          for (let j=-2;j<3;j++) oval(j%2?"#ff9673":"#fff0c1",w*.85+j*16,605,16,42,j*.28);
        } else if (place==="sand") {
          palm(w*1.04, y,1.36,-1);
        }
        if (place==="sand" || place==="lagoon") {
          // A dry lip on the teacher's side of the print.
          const rim=place==="sand"?709:723;
          oval("#ffda98",w*.929,rim+202,w*.415,212);
          oval("#ffebbe",w*.899,rim+183,w*.371,169);
          for (let i=0;i<38;i++) oval(i%3?"#fffae9":"#edb681",w*(.56+.44*((i*.374)%1)),809+(i*87)%194,3+i%11,3);
          oval("#cc854b77",w*.838,place==="sand"?851:841,w*.262,46);
        } else {
          palm(w*1.03,y,.77,-1); palm(w*.01,y,.92);
        }
        if (place==="shore") {
          oval("#ca9256", w*.93,y+9,175,10);
          rect("#965a49", w*.93-9,y-202,18,210);
          path("#bb7639",w*.93-165,y-145,w*.93,y-238,w*.93+165,y-145);
          path("#e1a650",w*.93-165,y-161,w*.93,y-238,w*.93+100,y-160);
        }
      }
      if (school) {
        c.save(); c.translate(w*.72,0);
        oval("#af754553",0,805,432,51);
        for (const x of [-269,250]) {
          rect("#884c32",x,203,32,604); rect("#bf8042",x,203,16,604);
        }
        rect("#7b432f",-340,217,680,33);
        for (let i=-8;i<8;i++) {
          const left = i*47;
          path(["#cc8a40","#e8a747","#f4bd66"][(i+9)%3],0,6,left,229,left+51,222);
          path("#a96939",left,227,left+36,244,left+49,221);
        }
        rect("#ca7a39",-315,568,630,228); rect("#935531",-335,555,670,44);
        rect("#ffbf61",-336,544,672,22);
        for (let i=-1;i<=1;i++) {
          const x=i*157, col=["#198bc5","#ed5368","#2ca38a"][i+1];
          rect(col,x+51,412,13,121);
          for (const s of [-1,1]) {
            oval(col,x+s*24,503,34,32); oval(navy,x+s*24,503,24,21); oval("#b2e8ec",x+s*24-8,494,8,7);
          }
        }
        rect("#155d57",-289,628,578,141); rect(cream,-278,637,556,122);
        c.fillStyle="#c24928"; c.font='900 96px Nunito, sans-serif'; c.textAlign="center"; c.fillText("La Ola",0,731);
        for (const s of [-1,1]) oval("#eb6848",216*s,697,16,16);
        c.restore();
        oval("#c38245",w*.28,914,w*.28,38);
        oval("#f8ae21",w*.28,870,w*.28,55);
        oval("#ffdc58",w*.28,850,w*.271,34);
        oval("#ad642b",w*.28,849,w*.095,26);
      }
    }
    this.texture.needsUpdate = true;
    return this.texture;
  }
}

// The actual rack geometry, with La Ola's sun and two waves.
export function rack() {
  const parts = [BOARDS.sup, BOARDS.short, BOARDS.long].flatMap((b,i) => {
    const pieces = surfboardParts(b.len, b.wid, b.deck, b.stripe, b.thick);
    for (const [g] of pieces) g.rotateX(Math.PI/2).rotateZ(Math.PI).rotateZ((1-i)*.085).scale(.26,.26,.26)
      .translate((i-1)*.177,.198+b.len*.13,0);
    return pieces;
  });
  return new T.Mesh(colourMerge(parts), new T.MeshLambertMaterial({ vertexColors:true }));
}

export function sandal() {
  const shape = new T.Shape();
  shape.moveTo(-.31,.157);
  shape.bezierCurveTo(-.088,.15,.114,.241,.292,.223);
  shape.bezierCurveTo(.552,.197,.518,-.188,.298,-.228);
  shape.bezierCurveTo(.124,-.255,.041,-.108,-.185,-.154);
  shape.bezierCurveTo(-.55,-.232,-.544,.162,-.31,.157);
  return new T.Mesh(colourMerge([
    [new T.ExtrudeGeometry(shape,{depth:.045, bevelEnabled:false, curveSegments:6}), "#392838"],
    [new T.ShapeGeometry(shape,6).scale(.94,.94,1).translate(0,0,.048),"#75452d"],
    ...[-1,1].map(s=>[new T.BoxGeometry(.409,.058,.042).rotateZ(-s*.34).translate(.093,s*.073,.076),"#ff7352"] as [T.BufferGeometry,string]),
  ]), new T.MeshLambertMaterial({vertexColors:true}));
}
