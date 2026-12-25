import type { Piece } from "@/game/real/kit";
import type { Draw, RGB, RoomSet } from "@/game/real/rooms/set";

// Replace the finish of a face without changing the piece or its light coordinates.
export function printFace(p: Piece, pic: ReturnType<RoomSet["pic"]>, st = p.st) {
  p.mat = "pic";
  p.o = { ...p.o, tint: [1,1,1], pic };
  p.uv = st.map((v,i) => pic[i%2] + v * (pic[i%2+2] - pic[i%2]));
}

const stainless = (hasDrain: boolean): Draw => (g,w,h) => {
  g.scale(w/540,h/340);
  const a = g.createLinearGradient(0,0,490,300);
  ["#999e9b","#ecebea","#7f898b","#c8ccca","#858e90"].forEach((c,i) => a.addColorStop(i/4,c));
  g.fillStyle = a; g.fillRect(0,0,540,340);
  g.beginPath(); g.roundRect(2,2,536,336,29); g.clip();
  const b = g.createLinearGradient(0,0,0,340);
  ["#20282c","#545c5c","#979991","#a3a29b","#b1b2aa","#818680","#b8b8b0"].forEach((c,i) => b.addColorStop(i/6,c));
  g.fillStyle = b; g.fillRect(0,0,540,340);
  for (const x of [0,540]) {
    const q = g.createLinearGradient(x,0,x ? 475 : 65,0);
    q.addColorStop(0,"#262f32aa"); q.addColorStop(.58,"#424c4e60"); q.addColorStop(1,"#353c3f00");
    g.fillStyle = q; g.fillRect(0,0,540,340);
  }
  // In 2B the drain and its brass ring are already modeled over the bowl.
  if(hasDrain) return;
  g.translate(270,127);
  for (const [j,c] of ["#606460","#d1d1c8","#798283","#262d2f","#b4b6ae","#474f51"].entries()) {
    g.beginPath(); g.arc(0,0,[52,48,42,37,29,12][j],0,7); g.fillStyle=c; g.fill();
  }
  for(let i=0;i<12;i++){
    g.rotate(Math.PI/6); g.beginPath(); g.ellipse(20,0,5,2.4,0,0,7); g.fillStyle="#2b3234"; g.fill();
  }
};

// The physical key rows are 19 mm deep on centres 28.5 mm apart.
// Print only inside their footprints so keys never repeat in the gaps.
const keyRow = (j: number) => (.0625 + .043 - .0285 * j - .0095) / .125;
// The desktop kit has four raised strips. The lower tier uses the same keys
// printed on the keyboard bed. Notebook strips run in the opposite order.
const caps = (desktop: boolean, bed = false): Draw => (g,w,h) => {
  g.scale(w/600,h/144);
  g.fillStyle = "#24282b"; g.fillRect(0,0,600,144);
  const rows = ["QWERTYUIOP[]", "ASDFGHJKL", "ZXCVBNM,./", ""];
  const end = ["delete","return","shift"];
  g.textAlign="center"; g.textBaseline="middle";
  const cap = (x:number,y:number,d:number,t:string) => {
    g.fillStyle = desktop ? "#dddcd4" : "#484d52";
    g.beginPath(); g.roundRect(x+1.6,y+1.5,d-3.2,32,4); g.fill();
    g.fillStyle = desktop ? "#303639" : "#f7f6ed";
    g.font = t.length>1 ? "bold 12px Arial" : "bold 17px Arial";
    g.fillText(t,x+d/2,y+18,d-7);
  };
  rows.forEach((s,j) => {
    g.save();
    if (bed) {
      g.translate(600 * .0095/.41, 144 * (1 - keyRow(j) - .019/.125));
      g.scale(.391/.41, 4*.019/.125);
      g.translate(0,-36*j);
    }
    let x = 0;
    const add = (t:string,d:number) => { cap(x,36*j,d,t); x+=d; };
    if(j === 3) {
      for(const t of ["ctrl","alt","","alt","←","↑","↓","→"]) add(t,t==="" ? 264 : 48);
    } else {
      add(["tab","caps","shift"][j],[58,73,92][j]);
      for(const t of s) add(t,39);
      if(j===1){add(";",39);add("'",39);}
      add(end[j],600-x);
    }
    g.restore();
  });
};

// Match just the tops from machines.sink, office.keys and furniture.laptop.
// These measurements exclude the bevel.
export function deskFinishes(R: RoomSet, opts: { drain?: boolean; keyLift?: RGB } = {}) {
  let row = 0;
  for (const p of R.k.pieces) {
    if(p.nor[1]<.999 || p.pos.length!==12) continue;
    const is = (w:number,h:number) => Math.abs(p.w-w)<.00001 && Math.abs(p.h-h)<.00001;
    if(p.mat==="steel" && Math.abs(p.h-.34)<.00001 && p.w>=.4 && p.w<=.65 && p.o.lm===6) {
      printFace(p,R.pic(.54,.34,stainless(!!opts.drain),720,"sink-well"));
      continue;
    }
    const desktop = p.mat==="lacquer" && (is(.41,.125) || is(.391,.019));
    const notebook = (p.mat==="rubber" && is(.27,.1)) || (p.mat==="lacquer" && is(.255,.018));
    if(!desktop && !notebook) continue;
    const bed = desktop && p.h>.09;
    const pic = bed ? R.pic(.41,.125,caps(true,true),1410,"key-bed")
      : R.pic(.6,.144,caps(desktop),880,desktop ? "caps" : "notebook");
    if (p.h>.09) {
      printFace(p,pic); row=0;
      if (bed && opts.keyLift) p.o.lift = opts.keyLift;
    }
    else {
      const strip = desktop ? 3-row : row;
      printFace(p,pic,p.st.map((v,i) => i%2 ? (strip+v)/4 : v));
      row=(row+1)%4;
    }
  }
}
