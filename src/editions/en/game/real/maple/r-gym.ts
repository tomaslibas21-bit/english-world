// The painted boards in the mill, the desk and the equipment along the windows.
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type RGB, type RoomSet, type Draw } from "@/game/real/rooms/set";
import { fit, plaque, SERIF, SANS } from "@/game/real/rooms/letters";
import { framed, shelf } from "@/game/real/rooms/furniture";
import { hanging } from "@/game/real/rooms/store";
import { soft } from "@/game/real/rooms/shapes";

const navy = "#14283f", ivory = "#ffefd1", straw = "#efbc78", red = "#9c3829";
const ink = hex("#182840"), iron = hex("#292e33"), leather = hex("#823327"), silver = hex("#bbc1c5"), wood = hex("#956039");
const P = Math.PI;
const enamel = (label: string, italic = false) => plaque(label, navy, ivory, { font: SERIF, wt: italic ? "italic 700" : "700", border: "#a88963", size: .7, worn: .75 });

/** Chalk and cream paint, with a little bare board showing through. */
function board(title: string, lines: string[], light = false): Draw {
  return (g,w,h)=>{
    const r = rng(24), fg = light ? navy : ivory;
    g.fillStyle = light ? "#f5ebd6" : "#1c2a34"; g.fillRect(0,0,w,h);
    g.strokeStyle = light ? red : "#a7855e"; g.lineWidth = w*.008; g.strokeRect(w*.028,w*.028,w*.944,h-w*.056);
    g.textBaseline="middle"; g.textAlign="center"; g.fillStyle=light ? red : straw;
    fit(g,title,w/2,h*.138,w*.82,h*.125,SERIF,"700");
    g.fillRect(w*.35,h*.225,w*.3,h*.008);
    const step=h*.68/lines.length;
    lines.forEach((s,i)=>{
      const [a,b]=s.split("|"), y=h*.261+(i+.5)*step;
      g.fillStyle=fg; g.textAlign=b ? "left":"center";
      fit(g,a,b ? .085*w : .5*w,y,b ? .58*w : .839*w,step*.63,SANS,"800");
      if (b) { g.textAlign="right"; g.fillStyle=light ? red : straw; fit(g,b,w*.915,y,.245*w,step*.64,SANS,"800"); }
    });
    for (let i=0;i<1200;i++) {
      g.fillStyle=i%2 ? "rgba(251,241,222,.055)":"rgba(50,27,11,.05)";
      g.fillRect(r()*w,r()*h,w*(.002+r()*.017),1+r()*2);
    }
  };
}

export const rules = board("Locker room",["Downstairs on the right","Showers & sauna","Restrooms","Bring your own lock","Locks at the desk • $5","Towels are free"],true);
export const week = board("Classes",["Monday|Spin","Tuesday|Yoga","Wednesday|Spin","Thursday|Yoga","Friday|Boxing","Saturday|Yoga","Sunday|Spin","Free for members"]);
export const rates = board("Harbor Fitness",["Open daily   5 AM – 11 PM","Monthly membership|$35","Day pass|$10","No sign-up fee • Cancel anytime","First trainer session free","Free parking & Wi-Fi"]);
export const pay = plaque("Tap here\nCard or phone",navy,ivory,{font:SERIF,border:null,size:.49,sub:.22,worn:0});

export const application:Draw = (g,w,h)=>{
  g.fillStyle="#fffaf0"; g.fillRect(0,0,w,h);
  g.fillStyle=navy; g.fillRect(0,0,w,h*.16);
  g.textAlign="center"; g.textBaseline="middle"; g.fillStyle=ivory;
  fit(g,"Harbor Fitness",w/2,h*.084,w*.84,h*.09,SERIF,"700");
  g.fillStyle=navy; fit(g,"MEMBERSHIP FORM",w/2,h*.236,w*.84,h*.05,SANS,"800");
  g.textAlign="left";
  for(const [i,t] of ["Name","Phone","Email","Emergency contact","Photo ID","Signature"].entries()){
    const y=h*(.328+i*.12);
    g.fillStyle=i===5 ? red:navy;
    fit(g,t,w*.07,y,.85*w,h*.041,SANS,"800"); g.fillRect(w*.07,y+h*.069,w*.86,h*.004);
  }
};

// The eight commands are in the same order as the calls on the mat.
const drills:Draw = (g,w,h)=>{
  g.fillStyle=navy; g.fillRect(0,0,w,h); g.textBaseline="middle"; g.textAlign="center";
  g.strokeStyle="#b69970"; g.lineWidth=h*.012; g.strokeRect(h*.055,h*.055,w-h*.11,h*.89);
  const words=["Jumping jacks!", "Touch your toes!", "Do a squat!", "Do arm circles!", "Run in place!", "Reach up!", "Do a lunge!", "Do a push-up!"];
  words.forEach((s,i)=>{
    const x=w*(.125+.25*(i%4)), y=h*(i<4?.307:.693);
    g.fillStyle=ivory; fit(g,s,x,y,w*.222,h*.25,SANS,"800");
    if (i>0 && i<4) { g.fillStyle="#987c52"; g.fillRect(i*w*.25,h*.17,h*.008,h*.66); }
  });
};

// The rope and anchor on the canvas are almost gone in the middle.
export const seal:Draw = (g,w,h)=>{
  g.save(); g.translate(w/2,h/2); g.scale(w/100,h/100);
  g.strokeStyle="#34485c"; g.lineCap="round"; g.lineJoin="round";
  for (const r of [43,46]) { g.lineWidth=r===43?1:1.75; g.beginPath(); g.arc(0,0,r,0,2*P); g.stroke(); }
  g.lineWidth=4; g.beginPath(); g.arc(0,-26,5,0,2*P); g.stroke();
  g.beginPath(); g.moveTo(0,-21); g.lineTo(0,28); g.moveTo(-14,-14); g.lineTo(14,-14); g.stroke();
  for (const s of [1,-1]) {
    g.beginPath(); g.moveTo(0,28); g.quadraticCurveTo(s*21,24,s*26,6); g.lineTo(s*17,11); g.moveTo(s*26,6); g.lineTo(s*29,15); g.stroke();
  }
  g.restore();
};

export function signs(R:RoomSet){
  const k=R.k;
  const sign=(x:number,y:number,w:number,h:number,draw:Draw,px=400)=>{
    framed(k,x,y,w,h,R.pic(w,h,draw,px),iron,{f:.029,mat:"lacquer"});
  };
  R.wall("back",()=>{
    sign(11.57,3.69,3.91,.585,enamel("One more rep!",true));
    sign(17.6,2.61,1.33,.364,enamel("Lockers"),540);
    sign(15.4,1.96,.73,.265,enamel("Water"),660);
    shelf(k,16.33,1.4,.8,.33,wood,{iron});
    for(let i=0;i<4;i++) {
      const t=hex(i%2?"#eee8df":"#fdf6e4");
      k.box("wool",16.3+(i%2)*.028,1.4+i*.06,.17,.48,.06,.298,{tint:t,lm:8,bevel:.018});
      k.box("wool",16.3+(i%2)*.028,1.42+i*.06,.319,.432,.014,.003,{tint:ink,lm:4,skip:"n"});
    }
    k.at(0,0,.333,0,()=>sign(16.33,1.37,.632,.149,enamel("Free towels"),660));
  });
  R.wall("left",()=>sign(4.6,2.764,5.62,.733,drills,340));
  R.wall("right",()=>sign(6,3.41,4.2,.51,enamel("Boxing   •   Weights   •   Cardio   •   Yoga")));
  hanging(R,6.4,2.45,4.35,2.3,.46,enamel("Harbor Fitness"),{ frame:ink,px:420 });
}

