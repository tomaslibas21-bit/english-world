// The same little street guide is printed on the counter maps and hung beside the desk.
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type Draw, type RoomSet, type RGB } from "@/game/real/rooms/set";
import { SANS, SERIF, fit } from "@/game/real/rooms/letters";
import { HARBOR as C } from "./in-parts";

const P = Math.PI;
type G = CanvasRenderingContext2D;
function painter(g: G) {
  function box(c: string, x: number, y: number, w: number, h: number) {
    g.fillStyle = c; g.fillRect(x, y, w, h);
  }
  function line(c: string, w: number, points: number[]) {
    g.beginPath(); g.moveTo(points[0], points[1]);
    for (let i=2;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
    if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    else { g.fillStyle = c; g.fill(); }
  }
  function dot(c: string, x: number, y: number, r: number) {
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill();
  }
  function word(s: string, x: number, y: number, w: number, h: number, c="#263e3a", font=SERIF, wt="700") {
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = c; fit(g,s,x,y,w,h,font,wt);
  }
  return {box, line, dot, word};
}

export const townGuide: Draw = (g,w,h) => {
  g.save(); g.scale(w/1600,h/940);
  const {box, line, dot, word} = painter(g), r = rng(94);
  const paper="#f6e8c9", ink="#364a40", red="#ad3425";
  box("#83a8b2",0,0,1600,940);
  const edge = [0,96,98,118,125,155,201,158,270,218,341,230,390,304,512,318,562,342,675,338,693,316,744,323,816,356,911,336,1012,254,1059,208,1043,174,1138,154,1193,49,1215,0];
  const coast:number[] = [];
  for (let i=0;i<edge.length-2;i+=2) for (let j=0;j<20;j++) {
    const t=j/20;
    coast.push(edge[i]*(1-t)+edge[i+2]*t + r()*10,edge[i+1]*(1-t)+edge[i+3]*t+r()*10);
  }
  function shore(p: number[]) {
    for (const [j,c] of ["#d9ece242","#bcd2c2","#e9dcbf","#99775b"].entries()) line(c,[83,54,24,4][j],p);
    line("#d8caa4",0,p);
  }
  shore([...coast,1640,-30,1640,970,-40,970,-40,85]);
  shore([522,166,567,156,589,116,611,116,652,96,690,131,761,135,710,167,644,170,617,197,557,190,522,166]);
  for(let i=0;i<1450;i++) {
    const x=r()*1600,y=r()*940;
    if(y>345) continue;
    box(i%2?"#69593114":"#ffffe631",x,y,5+r()*34,1+r()*2);
  }
  for(const [x,y,a,b] of [[85,431,140,196],[228,295,122,98],[1276,110,95,148],[1534,302,87,222],[713,913,710,81],[601,440,121,63]]) {
    for(let i=0;i<440;i++) {
      const t=r()*P*2,u=Math.sqrt(r()),X=x+u*a*Math.cos(t),Y=y+u*b*Math.sin(t);
      const n=4+r()*15;
      dot(i%4?"#52664143":"#7c7d3649",X,Y,n); dot("#d7d69245",X-3,Y-4,n*.72);
    }
  }
  for(let i=50;i<1600;i+=80) {box("#41391e19",i,0,1.3,940);box("#41391e19",0,i,1600,1.3);}
  const paths = [[-20,809,105,732,550,755,910,746,1275,797,1620,785],[612,960,611,617,611,398,813,392,1034,295,1122,185,1589,173],[1030,957,1031,593,1031,295],[29,355,233,419,790,435,1027,388,1513,397,1610,360],[911,600,911,363],[375,780,375,931],[985,930,985,811,1443,824,1495,26],[77,495,530,488,845,483,852,776]];
  for(const v of paths) {line("#9a907a",13,v); line("#f6eed5",10,v);}
  for(let i=0;i<300;i++){
    const x=77+r()*1440, y=408+r()*413;
    if(y<453 && x<541 || Math.abs(y-608)<50 || Math.abs(x-1320)<42 || Math.abs(x-375)<43) continue;
    box("#7e5b424d",x,y,7+r()*16,5+r()*14);
  }
  for(const v of [[-2,617,1604,617],[375,616,375,403,434,293],[1320,618,1320,114,1418,36]]) {
    line("#8d826a",43,v); line("#fff1d2",38,v); g.setLineDash([6,8]);line("#ae5635",4,v);g.setLineDash([]);
  }
  line("#7f6d54",19,[431,315,431,251,487,251]); line("#dbbf8f",10,[431,315,431,251,487,251]);
  for(let x=458;x<490;x+=13) line("#836a4a",5,[x,248,x,232]);
  g.setLineDash([5,7]); line("#6d4f3c",3,[491,249,612,168]); g.setLineDash([]);
  function label(x:number,y:number,name:string,a:number,sz=23) {
    box("#f9eccfec",x-a/2-3,y-15,a+6,30);
    word(name,x,y+1,a,sz);
  }
  function house(x:number,y:number,a:number,c:string) {
    box("#66513b",x-a/2-1,y-28,a+2,29);box(c,x-a/2,y-27,a,26);
    for(let j=0;j<3;j++) box("#38423c",x- a*.3 + j*a*.3-4,y-20,8,j===1?19:10);
    line("#6e4a36",0,[x-a/2-5,y-27,x-a/2+4,y-41,x+a/2-6,y-41,x+a/2+5,y-27]);
  }
  for(const [x,y,a,c] of [[475,575,68,"#ddd9be"],[485,698,85,"#fffef1"],[665,575,53,"#a9b3a5"],[665,698,56,"#f1dfb8"],[917,698,94,"#fffef1"],[1098,698,58,"#bbbe97"],[1235,698,57,"#e6ce9d"],[1404,698,93,"#b96046"],[1193,542,73,"#e6dbc4"],[1446,542,48,"#f8dd80"],[1436,230,86,"#bd8861"],[306,700,44,"#998772"],[468,257,34,"#c14d3a"]] as [number,number,number,string][]) house(x,y,a,c);
  box("#ad3e29",634,664,63,8);
  box("#ffce33",1440,520,12,22);
  for (const x of [400,811,1292]) {
    box("#92856b",x-10,599,20,36);
    for(let i=0;i<5;i++) box("#fffdf0",x-9,600+i*7,18,4);
  }
  house(137,557,96,"#ab7756");box("#95533d",121,476,32,55);dot(ink,137,494,16);dot(paper,137,494,13);
  line(ink,3,[137,483,137,494,144,495]);label(141,575,"Old Courthouse",175);
  box("#ac3227",520,547,39,21);box("#f7d097",526,549,23,11);dot(ink,527,569,4);dot(ink,551,569,4);
  line("#813e2f",0,[407,544,434,522,457,544]);box("#fff9e6",414,544,4,23);box("#fff9e6",449,544,4,23);
  box(ink,410,567,46,3);
  label(252,727,"Police Station",148); label(477,727,"Art Museum",131);label(660,726,"Lucia’s Trattoria",173);
  label(916,726,"Harborview Hotel",175); label(1096,766,"Harbor Pharmacy",187);label(1242,726,"Snip & Style",131); label(1420,726,"Harbor Bank",160);
  label(485,504,"Town Square",142);label(655,510,"Threads",92);
  dot(ink,468,555,20);dot("#96c6cb",468,555,17);dot(paper,468,555,7);
  label(478,463,"Farmers’ Market · Sat",195,19);
  label(252,365,"Harbor Park",146); label(504,282,"The Pier",92);
  label(796,564,"Bus 5",85); label(1186,565,"Post Office",141);label(1444,565,"Sunny Cup Café",167);
  label(1431,254,"Union Station",159);label(1182,351,"Gym · Bus Stop",157,20);
  label(629,213,"Lighthouse",146);label(722,395,"Town Beach",137);
  line("#ece7d7",0,[604,149,616,81,635,81,648,149]); box(red,611,111,30,13);
  box("#283e3a",608,81,35,6);box("#574436",614,58,22,23);box("#f6d881",618,62,14,15);line(red,0,[607,59,625,45,644,59]);
  g.save();g.translate(369,490);g.rotate(-P/2);label(0,0,"Harbor Road",163,22);g.restore();
  g.save();g.translate(1320,369);g.rotate(-P/2);label(0,0,"Oak Avenue",156,23);g.restore();
  label(948,617,"M A I N   S T R E E T",226,21);
  const star = Array.from({length:10},(_,i) => [790+Math.sin(i*P/5)*(i%2?14:35),674-Math.cos(i*P/5)*(i%2?14:35)]).flat();
  line(red,0,star);line(red,3,[785,699,766,767]);box(paper,611,762,326,65);
  word("Visitor Center",774,781,274,31,red);word("Y O U   A R E   H E R E",774,810,290,18,red,SANS);
  word("Maple Harbor",281,68,431,57);word("W A L K I N G   M A P    •    M A I N E",281,112,408,16,ink,SANS);
  word("N",965,56,60,30);dot(ink,965,134,48);dot("#dae4d5",965,134,45);
  for(let i=0;i<8;i++){g.save();g.translate(965,134);g.rotate(i*P/4);const b=i%2?43:67;line(ink,0,[0,0,-9,-9,0,-b]);line("#99774a",0,[0,0,9,-9,0,-b]);g.restore();}
  word("B A Y",817,236,132,27,"#385c64",SERIF,"italic");
  for(let i=0;i<10000;i++) box(i%2?"#fff6dd24":"#77341c0f",r()*1600,r()*940,2+r()*4,1+r()*3);
  for(const e of [6,14]) {g.lineWidth=e===6?5:1.75;g.strokeStyle=ink;g.strokeRect(e,e,1600-2*e,940-2*e);}
  g.restore();
};

// Paint from the same headland at two different tides. The smaller prints go on the rack too.
export function headland(evening=false):Draw {
  return (g,w,h)=>{
    g.save();g.scale(w/1000,h/640);
    const {box,line}=painter(g), r=rng(evening?326:72);
    const sky=g.createLinearGradient(0,0,0,640);
    sky.addColorStop(0,evening?"#748490":"#859caa"); sky.addColorStop(.61,evening?"#efb476":"#f5e1be");
    sky.addColorStop(.62,"#608491"); sky.addColorStop(1,"#324d59");
    g.fillStyle=sky;g.fillRect(0,0,1000,640);
    for(let i=0;i<2000;i++){
      const x=r()*1000,y=30+r()*270;
      const gap=Math.sin(x*.013+y*.037)*Math.sin(y*.044-x*.007);
      line(gap>.13?"#fbead322":"#bead9c0c",r()*13,[x,y,x+12+r()*60,y-5]);
    }
    const sea=evening?438:489;
    for(let i=0;i<5500;i++){
      const x=r()*1010,y=392+r()*248;
      line(i%4?"#f7f0d743":"#090d174d",r()*4,[x,y,x+2+r()*40,y-1+r()*2]);
    }
    for(let i=0;i<300;i++){
      const x=r()*1000,y=381+Math.sin(x*.017)*13;
      line("#5c7073",0,[x,y,x+12,y-9*r(),x+32,398,x,397]);
    }
    line("#484633",0,[0,344,120,350,230,340,364,355,501,332,722,350,826,380,970,sea,0,sea]);
    for(let i=0;i<410;i++){
      const x=r()*688,y=348+Math.sin(x*.06)*9,l=20+r()*(110-x*.12);
      line(i%4?"#373d2e":"#5a562d",0,[x-16,y,x-5,y-l*.65,x-10,y-l*.62,x,y-l,x+14,y+3]);
    }
    for(let i=0;i<680;i++){
      const x=r()*953,y=sea-11-r()*(sea-355)*(1-(x/1070)**4),d=14+r()*38;
      line(["#61554d","#433f3a","#86725e","#3f3933","#a59176"][i%5],0,[x,y,x+d*.19,y-d*.31,x+d*.9,y-d*.43,x+d,y,x+d*.67,y+d*.16]);
      line("#efe6c990",r()*5,[x+d*.16,y-d*.31,x+d*.89,y-d*.44]);
      if(i%3===0) line("#fbefd789",3,[x,sea+r()*14,x+35,sea+8]);
    }
    for(const [x,y,a] of [[230,345,93],[320,355,125],[469,349,95]]){
      box("#f3ddbe",x,y-50,a,50);
      line("#8a3928",0,[x-8,y-48,x+27,y-90,x+a-6,y-90,x+a+12,y-48]);
      line("#bdb9ac",0,[x,y-50,x+27,y-90,x+54,y-50,x+54,y,x,y]);
      box("#cfbd9d",x+62,y-102,11,30);
      for(let j=12;j<a-7;j+=24) box("#3b3d3c",x+j,y-36,11,20);
    }
    line("#e6dabb",0,[567,348,599,134,677,134,711,348]);
    line("#93938c",0,[657,134,677,134,711,348,673,348]);
    line("#fff1d2",0,[567,348,599,134,619,134,601,348]);
    for(let i=0;i<3;i++){box("#77644d",615,169+i*69,18,26);box("#1c2829",618,171+i*69,15,21);}
    box("#262d2c",582,126,112,11);box("#262d2c",604,65,68,61);
    for(let i=0;i<4;i++) box(i===1?"#ffeca1":"#a2a094",609+i*15,71,11,32);
    line("#5f2b24",0,[593,65,638,32,685,65]);box("#25252a",635,16,5,21);
    for(let i=0;i<10;i++) box("#25292b",584+i*12,105,3,22);
    box("#262a2b",582,103,112,4);
    for(const [x,y] of [[753,148],[814,179],[887,143],[408,134]]) line("#413b32",3,[x-14,y-6,x-5,y-5,x,y,x+6,y-8,x+13,y-12]);
    for(let i=0;i<9300;i++){
      const x=r()*1000,y=r()*640;
      line(i%3?"#fffae52a":"#2315102d",.6+r()*3,[x,y,x+3+r()*8,y-3+r()*5]);
    }
    g.restore();
  };
}

export const photoWalk:Draw=(g,w,h)=>{
  g.save();g.scale(w/510,h/700);
  const {box,word,line,dot}=painter(g);
  box("#f6efd9",0,0,510,700);box("#294a42",0,0,510,103);
  word("Photo Walk",255,55,439,61,"#f9efd6");
  word("M A P L E   H A R B O R",255,132,410,19);
  for(const [i,t] of ["Lighthouse","Mailbox","Food truck","Fountain","Fire hydrant","Pumpkin","Fishing boat","Bus stop","Gazebo","Beach umbrella","Maple tree","Trash can"].entries()){
    const y=178+i*42;
    g.strokeStyle="#91653e";g.lineWidth=2;g.strokeRect(51,y-13,24,24);
    line("#b5a684",1,[38,y+19,475,y+19]);word(t,252,y,299,28);
    dot("#b05838",446,y,15);word(String(i+1),446,y,23,19,"#fff3df",SANS);
  }
  g.restore();
};

export const busSchedule:Draw=(g,w,h)=>{
  g.save();g.scale(w/420,h/540);
  const {box,word,dot}=painter(g);
  box("#f5ebd6",0,0,420,540);box("#25463f",0,0,420,106);
  dot("#f6ead7",62,53,35);word("5",62,55,61,55);
  word("Union Station",249,54,270,43,"#fff6dc");
  word("MORNING BUSES",210,146,340,34);
  word("Stop across Main Street",210,196,384,31);
  for(const [i,s] of ["8:00   ·   8:30   ·   9:00","9:30   ·   10:00   ·   10:30","11:00   ·   11:30   ·   Noon"].entries()) word(s,210,251+45*i,380,30,"#314e4b",SANS);
  box("#963f2e",0,391,420,149);word("Every 30 minutes",210,438,363,39,"#fff6dc");word("Passes at the desk",210,497,351,35,"#fff6dc");
  g.restore();
};

export const jazz:Draw=(g,w,h)=>{
  g.save();g.scale(w/500,h/640);
  const {box,line,dot,word}=painter(g);
  box("#183640",0,0,500,640);
  dot("#c5573c",247,253,217);
  for(let i=0;i<12;i++){
    const x=86+i*28;
    box("#f4e3bf",x,201,26,151); if(![2,6,9,11].includes(i)) box("#28313b",x+17,201,16,89);
  }
  for(let i=0;i<5;i++)line("#ebd29c",1,[50,379+i*8,451,379+i*8]);
  word("Jazz Night",250,137,398,85,"#fff0c8",SERIF,"italic 700");word("Friday  ·  7 p.m.",250,488,437,57,"#f9e3bc");
  word("Free admission   ·   Bring a chair",250,544,395,24,"#fff4cd");
  word("T O W N   S Q U A R E",250,598,401,21,"#efcf97");g.restore();
};

// A little working boat with a low stern for hauling traps and a wheelhouse well forward.
export function lobsterBoat(k: Kit, x:number,y:number,z:number,turn:number,size=1) {
  const cream=C.chalk, deck=C.pine, iron=C.iron;
  k.at(x,y,z,turn,()=>{
    const strake = (t: number, s: number): V3[] => {
      const row = [[-.24,.059,0],[-.17,.071,0],[-.02,.079,.002],[.11,.073,.01],[.19,.049,.022],[.25,0,.041]];
      return row.map(([a,b,c]) => [a+(t-1)*Math.max(0,a-.14)*.39,.068*t+c*t,b*(.86+.14*t)*s]);
    };
    for(const s of [-1,1]) {
      for(const [i,t] of [0,.16,.81,.9].entries()) k.grid("painted",[strake(t,s),strake([.16,.81,.9,1][i],s)],{tint:[C.madder,hex("#2c5773"),cream,C.navy][i],lm:7,flip:s<0});
      k.tube("painted",strake(1,s),.003,5,{tint:cream,lm:2});
    }
    const a=strake(1,1),b=strake(1,-1);
    k.grid("oak",[a,b],{tint:deck,lm:7});
    k.grid("painted",[[strake(0,-1)[0],strake(0,1)[0]],[b[0],a[0]]],{tint:C.navy,lm:5});
    function part(m:string,t:RGB,u:number,h:number,v:number,A:number,B:number,D:number) {
      k.box(m,u,h,v,A,B,D,{tint:t,lm:5,skip:""});
    }
    part("painted",cream,.043,.068,0,.167,.046,.128);
    part("painted",cream,.045,.112,0,.14,.065,.127);
    part("painted",cream,.031,.176,0,.193,.008,.148);
    part("painted",C.madder,.031,.177,0,.195,.003,.15);
    for(const s of [-1,1]) {
      for(const t of [-.006,.039,.084]) part("gloss",C.navy,t,.122,s*.0636,.034,.045,.0019);
      for(const t of [-1,1]) part("gloss",C.navy,.045+t*.0701,.122,s*.028,.002,.045,.047);
      for(const t of [-.19,-.114]) {
        part("oak",C.walnut,t,.069,.032*s,.064,.036,.053);
        for(let i=0;i<5;i++) part("oak",deck,t-.025+.012*i,.105,.032*s,.006,.003,.053);
      }
    }
    const rope=(v:V3[],d=.0017,c=cream)=>k.tube("painted",v,d,5,{tint:c,lm:2});
    rope([[.018,.183,0],[.018,.347,0]],.0043);
    rope([[-.073,.07,-.046],[-.073,.302,-.046]],.0045);
    rope([[-.16,.25,-.061],[.018,.305,0]],.003);
    for(const s of [-1,1]) {
      rope([[.21,.101,0],[.018,.333,0],[-.233,.127,.046*s]],.0012);
      rope([[-.233,.068,.046*s],[-.233,.128,.046*s]],.0022,iron);
      rope([[.018,.318,0],[.016,.184,.065*s]],.0013);
      }
    rope([[-.13,.259,-.057],[-.13,.156,-.056]],.0011,iron);
    part("brass",C.brass,-.13,.147,-.056,.009,.014,.009);
    part("gloss",cream,.018,.34,0,.01,.012,.01);
    part("steel",iron,-.014,.183,-.028,.022,.053,.021);
    part("steel",C.brass,-.014,.23,-.028,.024,.004,.023);
    part("painted",cream,.077,.183,0,.051,.011,.019);
    part("painted",C.madder,.077,.194,0,.012,.009,.012);
    for(const s of [-1,1]) {
      for (const [u,h,v] of [[-.161,.069,.075],[.028,.075,.082],[.121,.082,.075]]) {
        rope([[u,h,(v-.014)*s],[u,h+.004,(v+.005)*s],[u,h-.021,(v+.005)*s]],.0015,C.walnut);
        k.lathe("rubber",u,h-.052,(v+.005)*s,[[0,0],[.009,.004],[.009,.031],[0,.035]],7,{tint:C.cream,lm:3});
      }
      rope([[.134,.083,.061*s],[.133,.11,.061*s],[.202,.122,.035*s],[.247,.129,0],[.247,.11,0]],.0017,cream);
      rope([[.199,.091,.034*s],[.202,.122,.035*s]],.0016,cream);
    }
  },size);
}

function clapboard(i:number):Draw {
  return (g,w,h)=>{
    const {box,line}=painter(g), paper="#f5ecd4";
    box(["#e9dfc6","#768779","#a75c44","#dbb985","#9ca8a4","#b5aa90"][i%6],0,0,w,h);
    for(let n=0;n<27;n++) {
      box("#43302565",0,h*n/27,w,h*.018);
      box("#ffffff48",0,h*(n+.46)/27,w,h*.012);
      if (i===2) for(let d=0;d<13;d++)box("#efe1cb9f",w*(d+n%2*.5)/13,h*n/27,w*.008,h/27);
    }
    for (let j=0;j<2;j++) for(let l=0;l<3;l++) {
      const x=w*(.16+l*.34),y=h*(.12+j*.44),d=j&&l===1;
      box(paper,x-w*.107,y-h*.03,w*.214,h*(d?.47:.36));
      box(d?"#753b2d":"#323f46",x-w*.08,y,w*.16,h*(d?.44:.3));
      box("#a9c2c168",x-w*.08,y,w*.16,h*.115);
      line(paper,.012*w,[x,y,x,y+h*(d?.14:.3)]);box(paper,x-w*.09,y+h*.14,w*.18,h*.019);
      if(!d)box("#3b342975",x-w*.109,y+h*.331,w*.218,h*.029);
    }
    for(const x of [0,.969])box(paper,x*w,0,w*.031,h);
  };
}

function cottage(R:RoomSet,x:number,y:number,z:number,a:number,h:number,d:number,i:number,gable:boolean) {
  const k=R.k, roof=[C.iron,C.navy,hex("#614b42"),hex("#5e6762")][i%4];
  const wall=R.pic(.18,.15,clapboard(i),750,"harbor cottage "+i);
  k.at(x,y,z,0,()=>{
    for(const s of [-1,1]) {
      k.rect("pic",[-s*a/2,0,s*d/2],[a*s,0,0],[0,h,0],{pic:wall,lm:5});
      k.rect("pic",[s*a/2,0,s*d/2],[0,0,-s*d],[0,h,0],{pic:wall,lm:5});
    }
    const W=(gable?a:d)/2,L=(gable?d:a)/2,H=W*.84;
    k.at(0,h,0,gable?0:P/2,()=>{
      for(const s of [-1,1]){
        k.poly("painted",[0,0,L*s],[s,0,0],[0,1,0],[[-W,0],[W,0],[0,H]],[],{tint:i%2?C.putty:C.chalk,lm:6});
        k.grid("painted",[[[s*(W+.009),-.007,L+.01],[s*(W+.009),-.007,-L-.01]],[[0,H,L+.01],[0,H,-L-.01]]],{tint:roof,lm:6,flip:s<0});
        for (const t of [-1,1]) k.tube("painted",[[t*(W+.009),-.007,s*(L+.009)],[0,H,s*(L+.009)]],.0042,5,{tint:C.chalk,lm:3});
        k.box("painted",0,H*.22,s*(L+.001),.025,.032,.002,{tint:C.navy,lm:2});
      }
      k.box("painted",W*.36,H*.33,-L*.61,.029,H*.91,.027,{tint:C.madder,lm:3});
      k.box("painted",W*.36,H*1.24,-L*.61,.034,.006,.032,{tint:C.walnut,lm:2});
    });
    if (i===2||i===1) for(let q=0;q<15;q++) {
      const t=a/16,X=t*(q-7.5),Z=d/2;
      const tint=q%2===0?(i===2?C.madder:C.fir):C.cream;
      k.grid("linen",[[[X,h*.43,Z+.04],[X+t,h*.43,Z+.04]],[[X,h*.53,Z],[X+t,h*.53,Z]]],{tint,lm:4});
      k.rect("linen",[X,h*.43-.008,Z+.04],[t,0,0],[0,.008,0],{tint,lm:3});
    }
  });
}

export function waterfront(R:RoomSet,X:number,y:number,Z:number) {
  const {k}=R, r=rng(413);
  k.at(X,y,Z,0,()=>{
    // Whitecaps are painted in the resin. The pier piles end at its surface.
    const tide:Draw=(g,w,h)=>{
      const {box,line}=painter(g),rnd=rng(64);
      box("#3b6272",0,0,w,h);
      for(let i=0;i<7400;i++){
        const a=rnd()*w,b=rnd()*h;
        line(["#bbd7da59","#132d3d5a","#68919094","#f8f7e041"][i%4],rnd()*3,[a,b,a+1+rnd()*16,b+rnd()*3-1.5]);
      }
    };
    k.rect("pic-gloss",[-1.1,.0008,.7],[2.2,0,0],[0,0,-.565],{lm:14,pic:R.pic(2.2,.565,tide,370)});
    k.box("wool",0,0,-.265,2.2,.055,.87,{tint:hex("#7b8657"),lm:12});
    for(let i=0;i<45;i++) {
      const a=i/44*2.15-1.075;
      k.box("plaster",a,0,.164+r()*.02,.047+r()*.011,.04+r()*.031,.059,{tint:mul(C.putty,.48+r()*.42),lm:4,bevel:.006});
    }
    k.box("plaster",0,.055,.061,2.2,.008,.142,{tint:hex("#918576"),lm:12});
    k.box("plaster",0,.055,-.408,2.2,.008,.062,{tint:hex("#918576"),lm:10});
    for(let i=0;i<7;i++){
      const a=-.933+i*.308;
      cottage(R,a,.055,-.161,.202+(i%3)*.016,.139+(i%2)*.041,.202,i%6,i%3===0);
      if(i!==5) cottage(R,a-.022,.055,-.568,.174,.098+i%3*.037,.153,(i+2)%6,!!(i%2));
    }
    for(let i=0;i<18;i++) {
      const x=(i%6)*.308-.779,z=i<6?-.083:i<12?-.294:-.563;
      const H=(i<6?.235:.186)+r()*.12;
      k.tube("oak",[[x,.055,z],[x,H,z]],.008,5,{tint:C.walnut,lm:2});
      const tint=[hex("#93512a"),hex("#893723"),hex("#a47c33"),hex("#596035"),hex("#35472a")][(i*7)%5];
      for(let q=0;q<6;q++){
        const X=x+Math.sin(q*2.4)*.031,Z=z+Math.cos(q*2.4)*.032,Y=H+.003+q*.015;
        k.tube("oak",[[x,H-.066,z],[X,Y,Z]],.0026,4,{tint:C.walnut,lm:1});
        const T=mul(tint,.71+r()*.72),R=.041+r()*.023;
        // Irregular crowns made out of painted flock on bent wire.
        const crown=[0,.79,1,.75,0].map((s,j)=>Array.from({length:9},(_,l):V3=>{
          const a=l*P/4,rad=s*R*(1+.19*Math.sin(2*a+j*2.69+q)+.095*Math.cos(3*a+q));
          return [X+rad*Math.sin(a),Y+(j-2)*R*.50+s*.012*Math.cos(5*a+q),Z+rad*Math.cos(a)];
        }));
        const shade=crown.flatMap((row,j)=>row.map((_,l)=>
          [.54,.72,.95,1.08,1.19][j]+(j>0&&j<4?.11*Math.sin(l*P*.75+j+q):0)));
        k.grid("painted",crown,{tint:T,shade,lm:4,pc:q===3||q===5});
      }
    }
    for (let i=0;i<20;i++){
      const x=-.099+i*.055;
      k.box("oak",x,.062,.243,.054,.014,.158,{tint:mul(C.pine,.68+r()*.39),lm:5,skip:""});
      if(i%3===0) for(const z of [.2,.31]) k.lathe("oak",x,.001,z,[[.012,0],[.012,.091],[0,.091]],7,{tint:C.walnut,lm:4});
    }
    k.box("oak",.424,.042,.30,1.10,.02,.018,{tint:C.walnut,lm:4,skip:""});
    k.box("oak",.424,.042,.20,1.10,.02,.018,{tint:C.walnut,lm:4,skip:""});
    // A boarding ladder between the two piles.
    for(const a of [.087,.153]){
      k.tube("steel",[[a,.001,.346],[a,.109,.346],[a,.122,.332],[a,.122,.305],[a,.076,.294]],.004,6,{tint:C.iron,lm:3});
    }
    for (const v of [.017,.043,.069]) k.tube("oak",[[.087,v,.346],[.153,v,.346]],.004,5,{tint:C.walnut,lm:3});
    lobsterBoat(k,.66,.001,.489,-.16,1.15);
    for (const [x,u,v] of [[.396,.47,.379],[.891,.86,.457]]) k.tube("wool",[[x,.085,.31],[u,x>.8?.099:.079,v]],.002,4,{tint:C.cream,lm:2});
    const x=-.704,z=.448;
    k.lathe("plaster",x,.001,z,[[.18,0],[.14,.043],[.09,.064],[0,.066]],9,{tint:hex("#878073"),lm:6});
    for(let i=0;i<32;i++){
      const a=i*P/16,l=.128+.038*r(),u=x+Math.cos(a)*l,v=z+Math.sin(a)*l,H=.03+r()*.03;
      k.lathe("plaster",u,.001,v,[[.048,0],[.041,H*.58],[.019,H],[0,H]],5,{tint:mul(C.putty,.3+r()*.55),lm:4});
    }
    for(let i=0;i<7;i++){
      const a=i*P*2/7,u=x+.121*Math.cos(a),v=z+.121*Math.sin(a);
      k.lathe("wool",u,.047,v,[[.03,0],[.024,.03],[0,.041]],6,{tint:mul(C.sage,.54+r()*.47),lm:4});
    }
    k.lathe("painted",x,.065,z,[[.067,0],[.039,.26],[.061,.26],[.061,.274],[0,.274]],14,{tint:C.chalk,lm:7});
    k.lathe("painted",x,.176,z,[[.056,0],[.05,.056]],14,{tint:C.madder,lm:5});
    k.lathe("gloss",x,.339,z,[[.036,0],[.036,.061]],8,{tint:hex("#c5a867"),lm:6});
    k.lathe("painted",x,.4,z,[[.05,0],[.006,.035],[0,.052]],10,{tint:C.navy,lm:6});
    k.box("oak",x,.064,z+.063,.03,.063,.01,{tint:C.madder,lm:3});
    for(const t of [.141,.257]) k.box("gloss",x,t,z+.067-(t-.066)*.109,.015,.022,.005,{tint:C.navy,lm:4});
    for(let i=0;i<8;i++) {
      const u=x+.036*Math.cos(i*P/4),v=z+.036*Math.sin(i*P/4);
      k.tube("steel",[[u,.338,v],[u,.402,v]],.0024,4,{tint:C.iron,lm:3});
    }
  });
}

/** Painted lobster buoys on the rail below the lighthouse. */
export function buoyRail(k:Kit,x:number,y:number) {
  k.box("oak",x,y,.019,1.52,.118,.038,{tint:C.walnut,lm:8,bevel:.005,skip:"n"});
  for(const [i,t] of [C.madder,C.navy,C.madder,C.fir].entries()) {
    const u=x-.6+i*.4,Y=y-[.652,.742,.583,.658][i];
    k.tube("brass",[[u,y+.046,.039],[u,y+.062,.171],[u,y+.085,.175]],.013,7,{tint:C.brass,lm:3});
    k.tube("wool",[[u-.013,Y+.492,.126],[u-.018,y+.076,.139],[u+.015,y+.078,.138],[u+.014,Y+.492,.125]],.008,6,{tint:C.pine,lm:4});
    k.lathe("painted",u,Y,.125,[[0,0],[.019,.005],[.02,.101],[.094,.101],[.101,.123],[.101,.235]],18,{tint:t,lm:6});
    k.lathe("painted",u,Y,.125,[[.101,.235],[.101,.36]],18,{tint:C.cream,lm:6});
    k.lathe("painted",u,Y,.125,[[.101,.36],[.099,.39],[.043,.479],[.025,.502],[0,.505]],18,{tint:t,lm:6});
    if(i===1||i===2) k.lathe("painted",u,Y,.125,[[.102,.297],[.102,.317]],18,{tint:i===1?C.madder:C.navy,lm:6});
  }
}

/** A hinged sign, with the tide times underneath the two excursions. */
export function tourSlate(R:RoomSet,x:number,z:number,turn:number) {
  const {k}=R, W=.724, H=1.016, Y=.284, f=.046, Z=.109;
  const front:Draw=(g,w,h)=>{
    g.save();g.scale(w/550,h/772);
    const {box,word,line}=painter(g),r=rng(58);
    box("#292b2a",0,0,550,772);
    for(let i=0;i<19000;i++) box(i%2?"#fff1c80a":"#1010101a",r()*550,r()*772,1+r()*6,1+r()*5);
    for(const [i,s] of ["Whale Watching","Harbor Tours"].entries()){
      const y=95+i*207;
      word(s,275,y,503,77,"#fff4d8",SERIF,"italic");
      const p:number[]=[];
      for(let j=0;j<=60;j++) p.push(128+j*5,y+95-11*Math.sin(j/60*6.28));
      line("#f6ecd7",4,p);
    }
    word("The Pier  ·  10 a.m. & 2 p.m.",275,496,467,42,"#ead1a0");
    word("High tide   7:38 p.m.",275,604,471,42,"#eee9d6",SERIF,"italic");
    word("Free maps inside",275,703,416,46,"#eee9d6",SERIF,"italic");
    g.restore();
  };
  k.at(x,0,z,turn,()=>{
    const p=(u:number,v:number,d=0):V3=>[u,Y+v,Z-v*.16+d];
    k.rect("pic",p(-W/2,0),[W,0,0],[0,H,-H*.16],{pic:R.pic(W,H,front,638),lm:12});
    k.rect("pic",p(W/2,0,-.021),[-W,0,0],[0,H,-H*.16],{lm:10,pic:R.pic(W,H,(g,w,h)=>{
      const {word,box,line,dot}=painter(g),r=rng(276);
      box("#292c2d",0,0,w,h);
      for(let i=0;i<8000;i++) box(i%2?"#fff0cc12":"#0808081f",r()*w,r()*h,1+r()*4,1+r()*4);
      const c="#eee3c5";
      word("Photo Walk",w/2,h*.155,w*.86,h*.112,c,SERIF,"italic");
      g.save();g.scale(w/400,h/560);
      line(c,3,[108,193,166,193,176,175,223,175,234,193,292,193,292,298,108,298,108,193]);
      line(c,3,[110,214,177,214]);line(c,3,[225,214,290,214]);
      dot(c,200,243,45);dot("#262b29",200,243,42);dot(c,200,243,34);dot("#262b29",200,243,31);
      dot(c,185,231,6);dot(c,272,228,5);box(c,122,186,20,7);
      g.restore();
      word("12 things to find",w/2,h*.654,w*.82,h*.065,c,SERIF,"italic");
      word("Pick up a list",w/2,h*.794,w*.82,h*.063,c,SERIF,"italic");
      word("at the desk",w/2,h*.88,w*.74,h*.058,c,SERIF,"italic");
    },514)});
    for(const s of [-1,1]){
      const u=s*(W+f)/2;
      for(const d of [0,.5]) {
        const a=p(u,-Y,-d),b=p(u,H+f,-d*.04);
        k.grid("oak",[-1,1].map(t=>[a,b].map(([X,V,J]):V3=>[X+t*f/2,V,J+.008])),{tint:C.oak,lm:6,flip:true});
        for (const t of [-1,1]) {
          const X=u+t*f/2;
          k.grid("oak",[a,b].map(v=>[[X,v[1],v[2]-.033],[X,v[1],v[2]+.008]]),{tint:C.walnut,lm:6,flip:t===1});
        }
        k.grid("oak",[a,b].map(v=>[[u+f/2,v[1],v[2]-.033],[u-f/2,v[1],v[2]-.033]]),{tint:C.oak,lm:6});
        k.box("oak",u,b[1]-.002,b[2]-.0125,f,.002,.041,{tint:C.oak,lm:3});
      }
      k.tube("brass",[p(u,.31,-.02),p(u,.31,-.3)],.004,6,{tint:C.brass,lm:2});
      const v=s<0?-f:H;
      k.box("oak",0,Y+v,p(0,v+f/2)[2]-.012,W+.001,f,.042,{tint:C.oak,lm:7,bevel:.004,skip:""});
    }
  });
}

// Two small oils for the desk wall. One looks at the wharf and one looks away from it.
export function pierStudy(seaward:boolean):Draw {
  return (g,w,h)=>{
    g.save();g.scale(w/720,h/620);
    const {box,line,dot}=painter(g),r=rng(seaward?321:84);
    const wash=g.createLinearGradient(0,0,0,620);
    wash.addColorStop(0,seaward?"#8b9b9d":"#99a5ad");
    wash.addColorStop(.59,seaward?"#fbd699":"#f2e6d3");wash.addColorStop(.6,"#67818b");wash.addColorStop(1,"#303d48");
    g.fillStyle=wash;g.fillRect(0,0,720,620);
    for(let i=0;i<3300;i++){
      const x=r()*750-30,y=r()*620;
      if(y<364) {
        const c=Math.sin(y*.074+x*.015)*Math.cos(x*.033-y*.019);
        line(c>.15?"#fff1d635":"#61423a08",r()*8,[x,y,x+12+r()*51,y-4+r()*6]);
      } else {
        const d=Math.sin(y*.042)*38;
        line(x>400+d&&x<490-d?"#f5dfb596":"#bfc4b958",1+r()*4,[x,y,x+8+r()*48,y-2+r()*4]);
      }
    }
    for(let i=0;i<740;i++){
      const x=r()*740-10,y=364-15*Math.sin(.013*x)-18*(1-Math.sin(x*.021));
      line(["#605e3f","#714530","#494c40"][i%3],0,[x-12,373,x,y-28*r(),x+18,373]);
    }
    if(seaward) {
      dot("#fff3c4",462,234,37);
      for(let i=0;i<810;i++){
        const x=90+r()*480;
        line(i%3?"#202a2d96":"#f8e9cf6c",r()*6,[x,483+r()*112,x+12,486+r()*106]);
      }
      line("#192b3a",0,[63,388,222,412,341,416,607,399,596,461,533,483,157,476,89,426]);
      line("#953c2d",7,[155,476,528,483,595,463]);line("#f3ddae",6,[64,391,217,414,358,418,605,401]);
      box("#f2e4c4",201,303,206,106);box("#c5bca4",167,339,244,69);
      line("#e4d8bf",0,[193,296,404,296,406,349,173,349]);
      for(let i=0;i<4;i++) line("#364a50",0,[199+i*51,303,239+i*51,303,232+i*51,343,186+i*51,343]);
      line("#f6f1db",10,[176,294,439,294]);box("#b64f35",174,288,263,4);
      box("#fdf0d2",251,137,6,157);box("#d4c197",301,177,6,117);box("#453a2b",349,252,31,37);
      for(const x of [115,283,592])line("#524938",2,[x,403,255,140,445,333]);
      line("#5e4937",6,[459,407,459,223,555,170]);line("#76614f",2,[518,192,518,351]);
      for(let i=0;i<3;i++){dot("#342924",209+145*i,427,20);dot("#354957",209+145*i,427,7);}
      for(let i=0;i<5;i++)line("#544f46",2,[389+i*25,369,389+i*25,396,419+i*25,396,419+i*25,369,389+i*25,369]);
    } else {
      for(let i=0;i<1000;i++){
        const x=r()*700,y=210+Math.sin(x*.013)*73+r()*104;
        dot(["#4e452c","#835430","#9a4427","#e8a03e","#c97c3b"][i%5],x,y,r()*19);
      }
      for(const [x,y,a,hue,roof] of [[58,229,125,"#8d4a39","#3b3c3b"],[216,259,92,"#d4c7a6","#485351"],[325,184,147,"#b5b4a1","#523833"],[557,251,123,"#dfd5ba","#793828"]] as [number,number,number,string,string][]) {
        box(hue,x,y,a,381-y);
        line(roof,0,[x-11,y+3,x+a*.34,y-a*.62,x+a+12,y-a*.62,x+a+64,y+3]);
        line(hue,0,[x,y+3,x+a*.34,y-a*.604,x+a*.7,y+3]);
        line("#32261977",0,[x+a*.7,y,x+a+56,y,x+a+56,379,x+a*.7,379]);
        line("#ecd7b5",6,[x-6,y+5,x+a*.34,y-a*.614,x+a*.71,y+2,x+a+57,y]);
        for(let v=y+7;v<378;v+=5)box("#3b25232d",x,v,a+55,1.6);
        for(let i=0;i<4;i++)for(let j=y+21;j<347;j+=55) {
          const X=x+10+i*.315*a;
          box("#f0dcad",X-3,j-4,25,36);box("#363b3d",X,j,19,29);box("#dacaae",X,j+13,19,2);
        }
        box("#3b332a",x+a*.36,330,31,46);
      }
      for(let i=0;i<26;i++){
        const x=27*i+2,y=369+r()*8;
        line("#2c2018",11,[x,y,x+3,451+r()*19]);
        line("#a68667",3,[x-2,y,x+1,442]);
        line("#382d25",5,[x,447,x+41,390]);
        for(let j=0;j<20;j++)box(["#211c1688","#956c416c","#d7c6937a"][j%3],x+r()*11-5,451+r()*97,r()*29,4);
      }
      box("#57402e",0,376,720,22);box("#d0bb92",0,374,720,6);
      for(const x of [22,110,608]) {
        line("#453320",14,[x,311,x+3,517]);line("#8b7557",4,[x-5,311,x-2,510]);
        box("#d3b27e",x-10,307,20,13);
      }
    }
    for(let i=0;i<13200;i++){
      const x=r()*720,y=r()*620;
      line(i%2?"#fff3cf32":"#1c130f24",.6+r()*3,[x,y,x+r()*11,y-1+r()*4]);
    }
    g.restore();
  };
}

// Branches cut from the soft maple by the square.
export function mapleBoughs(k:Kit,x:number,y:number,z:number) {
  const r=rng(14);
  const blade=[[-.12,.32],[-.8,.29],[-.66,.47],[-1,.87],[-.83,.87],[-.8,1.08],[-.45,.91],[-.52,1.46],[-.28,1.28],[0,1.97],[.26,1.25],[.5,1.44],[.41,.84],[.75,1.09],[.77,.89],[.97,.94],[.64,.45],[.82,.29],[.1,.33],[0,.1]];
  k.at(x,y,z,0,()=>{
    k.lathe("gloss",0,0,0,[[.068,0],[.083,.022],[.084,.178],[.063,.227],[.064,.25],[.057,.253],[.057,.222],[.077,.177],[.077,.1],[0,.098]],18,{tint:C.cream,lm:8});
    k.lathe("gloss",0,.202,0,[[.075,0],[.068,.016]],18,{tint:C.navy,lm:6});
    k.tube("gloss",[[.074,.192,0],[.124,.197,0],[.143,.164,0],[.135,.112,0],[.078,.076,0]],.009,8,{tint:C.cream,lm:3});
    for(let i=0;i<8;i++){
      const a=i*2.39,X=Math.cos(a),Z=Math.sin(a),l=i===7?.019:.165+r()*.12,H=i===7?.725:.445+r()*.201;
      const at=(t:number):V3=>[X*l*t,.213+t*(H-.213),Z*l*t];
      k.tube("oak",[[0,.106,0],at(0),at(1)],.004,5,{tint:C.walnut,lm:2});
      for(let j=0;j<12;j++){
        const b=j*2.39+a,dx=Math.sin(b),dz=Math.cos(b),v=r()*.8-.35,u=Math.sqrt(1-v*v),D=.02+r()*.02;
        const p=at(.32+.68*j/11),o:V3=[p[0]+dx*.026,p[1]+.026,p[2]+dz*.026];
        k.tube("oak",[p,[o[0]+dx*.019,o[1]+v*.014,o[2]+dz*.019]],.0016,4,{tint:C.walnut,lm:1});
        const tint=mul([C.madder,hex("#963d29"),hex("#944823"),hex("#c2532d")][(i+j)%4],.65+r()*.61);
        k.poly("linen",o,[dz,0,-dx],[dx*u,v,dz*u],blade.map(([a,b])=>[a*D,b*D]),[],{tint,lm:3});
      }
    }
  });
}

/** A camera alongside the open book. */
export function cameraBody(k:Kit,x:number,y:number,z:number) {
  k.at(x,y,z,-.266,()=>{
    const grey=hex("#959995"), black=hex("#292b28");
    k.box("leather",0,0,0,.177,.095,.07,{tint:black,lm:9,bevel:.007});
    k.box("steel",0,.083,0,.178,.018,.071,{tint:grey,lm:8,bevel:.004});
    k.box("leather",-.069,0,.029,.036,.088,.054,{tint:black,lm:4,bevel:.005});
    k.box("lacquer",0,.10,-.005,.057,.019,.042,{tint:black,lm:5,bevel:.004});
    k.box("gloss",0,.012,-.036,.115,.067,.004,{tint:C.navy,lm:5});
    for(const a of [-.062,.062]) k.lathe("steel",a,.101,.006,[[.014,0],[.014,.011],[0,.011]],12,{tint:black,lm:3});
    for(const [d,e,r,t] of [[.035,.051,.041,grey],[.051,.095,.044,black],[.095,.099,.042,C.madder],[.099,.123,.046,black],[.123,.125,.043,grey],[.125,.126,.041,black],[.126,.127,.032,C.navy]] as [number,number,number,RGB][]) {
      const row=(v:number,l:number)=>Array.from({length:19},(_,i):V3=>[.011+l*Math.cos(i*P/9),.048+l*Math.sin(i*P/9),v]);
      k.grid("gloss",[row(d,r),row(e,r),row(e,0)],{tint:t,lm:4});
    }
    k.tube("leather",[[-.08,.08,0],[-.123,.057,-.02],[-.146,.004,-.043],[-.112,.004,-.098],[.163,.004,-.097],[.125,.004,.046],[.088,.08,0]],.004,5,{tint:black,lm:2});
  });
}

export const localHours:Draw=(g,w,h)=>{
  g.save();g.scale(w/520,h/688);
  const {word,box,line}=painter(g);
  box("#f9f0d9",0,0,520,688); box("#3d5646",0,0,520,116);
  word("Local Hours",260,58,443,62,"#fff4d8");
  for(const [i,[p,t]] of [["Art Museum","Tue – Sun   ·   10 a.m. – 5 p.m."],["Farmers’ Market","Saturday   ·   8 a.m. – 1 p.m."],["Sunny Cup Café","7 a.m. – 6 p.m."],["Harbor Bank","Mon – Fri   ·   9 a.m. – 5 p.m."]].entries()) {
    const y=167+i*122;
    word(p,260,y,472,39);word(t,260,y+44,470,27,"#593622",SANS,"500");
    line("#b79c72",1.3,[55,y+74,465,y+74]);
  }
  word("Friday jazz at 7 p.m. in Town Square",260,647,464,27,"#455146",SERIF,"italic");
  g.restore();
};

// Short edge of the fare cards on the oak stand. Keep the two colors visible across the desk.
export function fareCard(week:boolean):Draw {
  return (g,w,h)=>{
    const ink=week?"#8b3c2d":"#1c493c",paper="#fff1d2";
    g.fillStyle=paper;g.fillRect(0,0,w,h);g.fillStyle=ink;
    g.fillRect(.005*w,.035*h,.694*w,.93*h);
    for(let i=0;i<9;i++)g.fillRect(.72*w,.108*h*i,w*.005,h*.065);
    g.textBaseline="middle";g.textAlign="center";
    fit(g,week?"$20":"$5",.858*w,.515*h,.238*w,h*.47,SANS,"800");
    g.fillStyle=paper;
    fit(g,"MAPLE HARBOR TRANSIT",w*.348,h*.24,w*.62,h*.159,SANS,"700");
    fit(g,week?"Week Pass":"Day Pass",w*.35,h*.655,w*.618,h*.371,SERIF,"bold");
  };
}

// A folded card on the oak desk. The dark edge meets the tabletop.
export const wireless:Draw=(g,w,h)=>{
  g.save();g.scale(w/462,h/258);
  const {word,box,dot}=painter(g), paper="#f7eed4", fir="#244a40";
  box(paper,0,0,462,258);box(fir,0,0,462,108);
  box("#cda254",0,108,462,5);box("#432f20",0,249,462,9);
  dot(paper,75,79,6);
  g.lineCap="round";g.strokeStyle=paper;g.lineWidth=7;
  for(const r of [19,34,49]){
    g.beginPath();g.arc(75,79,r,-P*.765,-P*.235);g.stroke();
  }
  word("Free Wi-Fi",278,56,275,56,paper,SERIF);
  word("harborfun",231,182,403,74,fir,"monospace","bold");
  g.restore();
};
