// Hardware, appliances and things the neighbors lend each other.
import { framed, cup, jar, shelf, socket } from "@/game/real/rooms/furniture";
import { handCard } from "@/game/real/rooms/details";
import { carton } from "@/game/real/rooms/home";
import { sheetSign } from "@/game/real/rooms/office";
import { hex, mul, type RoomSet, type RGB, type V3 } from "@/game/real/rooms/set";
import { rod, soft, turned } from "@/game/real/rooms/shapes";
import { suitcase } from "@/game/real/rooms/stay";
import { HARBOR as C } from "./in-parts";
import { coastMap } from "./in-art";
import { asters } from "./in-garden";
import { notice } from "./r-apartments-paper";

const P=Math.PI, hardware={tint:C.brass,lm:3}, steel={tint:hex("#a7acab"),lm:5};

// The painter left a towel on the pegs just inside the front door.
export function hooks(R:RoomSet) {
  const k=R.k;
  framed(k,1.56,1.756,.612,.692,R.pic(.612,.692,notice("Maple Street",[
    "Building directory","Mr. Patel   ·   First floor","Apartment 2B   ·   Second floor",
    "Laundry   ·   Basement"
  ]),970),C.putty,{f:.032});
  k.box("oak",2.588,1.751,.023,1.09,.097,.046,{tint:C.oak,lm:9,bevel:.005,skip:"n"});
  for(let i=0;i<5;i++){
    const x=2.153+i*.218;
    rod(k,"brass",[[x,1.78,.043],[x,1.761,.109],[x,1.853,.144]],.0075,{...hardware,seg:7});
    k.tube("brass",[[x,1.782,.065],[x,1.782,.118],[x,1.795,.131]],.006,6,hardware);
    soft(k,"brass",x,1.845,.144,.024,.024,.024,{...hardware,e:1,seg:8,rows:4});
  }
  for(const s of [-1,1]){
    const folds=Array.from({length:14},(_,j)=>Array.from({length:18},(_,i):V3=>{
      const a=i/17-.5,t=j/13;
      return [2.153+a*(.279-.226*t)+.042*Math.sin(6*t)*(1-t),
        .726+(1.844-.726)*t+(.1*Math.abs(a)*2+.034*Math.cos(a*11))*(1-t),
        .131+(.035+.021*Math.sin(a*26+t*5))*(1-.83*t)*s+.018*Math.sin(t*7)];
    }));
    k.grid("linen",folds,{tint:C.cream,lm:14,flip:s<0});
  }
}

// The thermostat calls for heat, though the room is still cold.
export function heat(R:RoomSet) {
  const k=R.k;
  k.at(1.6,0,-2.85,0,()=>{
    k.box("lacquer",0,1.406,.024,.201,.128,.048,{tint:C.chalk,lm:10,bevel:.009,skip:"n"});
    k.rect("pic",[-.088,1.43,.0486],[.126,0,0],[0,.082,0],{pic:R.pic(.126,.082,notice("55°F",["HEAT ON    68°F"],"#c4d2b9","#243934"),1900),lm:8,noCast:true});
    for(const y of [1.435,1.481])k.box("lacquer",.069,y,.05,.034,.027,.009,{tint:C.putty,lm:4,bevel:.003});
  });
  // An unplugged electric heater by the outlet, away from the curtains.
  k.at(-2.39,0,-4.76,P/2-.17,()=>{
    k.box("lacquer",0,.031,0,.41,.429,.186,{tint:C.putty,bevel:.019,lm:10,skip:""});
    k.box("rubber",0,.068,.093,.357,.306,.009,{tint:C.iron,lm:9});
    for(let i=0;i<19;i++)k.box("brushed",0,.079+i*.015,.101,.348,.005,.008,{...steel,skip:"n"});
    for(const s of [-1,1]){
      k.box("rubber",s*.139,0,0,.048,.036,.209,{tint:C.iron,bevel:.006,lm:4});
      turned(k,"lacquer",[s*.127,.416,.092],[s*.127,.416,.124],[[.024,0],[.024,.92],[.021,1],[0,1]],12,{tint:C.iron,lm:5});
    }
    rod(k,"rubber",[[-.19,.062,0],[-.256,.005,.013],[-.384,.005,.072],[-.508,.005,-.05],[-.43,.005,-.139]],.0048,{tint:C.iron,lm:3,seg:6});
    k.box("rubber",-.415,0,-.139,.04,.021,.024,{tint:C.iron,lm:2});
  });
  k.at(-2.8,0,-4.76,P/2,()=>socket(k,0,.32));
  R.solids.push([-2.8,-5.074,-2.2,-4.442]);
}

export function machines(R:RoomSet){
  const k=R.k;
  // The dishwasher fits in the sixty-centimeter bay beside the oven.
  k.at(6.05,0,-6.67,0,()=>{
    k.box("rubber",0,0,0,.593,.884,.575,{tint:C.iron,lm:6,skip:"tb"});
    k.box("brushed",0,.089,.304,.594,.716,.044,{...steel,bevel:.007,lm:10,skip:"n"});
    k.box("gloss",0,.805,.305,.592,.073,.043,{tint:C.iron,lm:5,bevel:.005,skip:"n"});
    k.rect("pic",[-.263,.822,.327],[.516,0,0],[0,.04,0],{
      pic:R.pic(.516,.04,(g,w,h)=>{
        g.scale(w/516,h/40);g.fillStyle="#292b29";g.fillRect(0,0,516,40);
        g.fillStyle="#e1dfd3";g.font="bold 13px Arial";g.textBaseline="middle";
        g.fillText("DISHWASHER",5,21);
        g.fillStyle="#112423";g.fillRect(143,1,86,38);
        g.fillStyle="#9cdabe";g.font="bold 23px monospace";g.fillText("1:25",157,22);
        for(const [i,t] of ["Normal","Rinse","Start"].entries()){
          const x=251+i*89;
          g.fillStyle="#4b4f4e";g.beginPath();g.roundRect(x,3,78,34,6);g.fill();
          g.fillStyle=i===0?"#9ceed4":"#161918";g.beginPath();g.arc(x+10,20,3.8,0,7);g.fill();
          g.fillStyle="#f1eee5";g.font="bold 14px Arial";g.fillText(t,x+19,21);
        }
      },1490),lm:7,noCast:true});
    k.tube("brushed",[[-.225,.744,.377],[.225,.744,.377]],.009,10,steel);
    for(const s of [-1,1])k.tube("steel",[[s*.209,.744,.326],[s*.209,.744,.377]],.009,7,steel);
  });
  // A glass milk bottle, a sugar jar and two cups for coffee.
  k.lathe("gloss",6.79,.92,-6.744,[[0,0],[.043,0],[.048,.013],[.048,.165],[.029,.197],[.028,.23],[0,.23]],16,{tint:C.chalk,lm:8});
  k.lathe("lacquer",6.79,1.15,-6.744,[[.032,0],[.032,.012],[0,.012]],14,{tint:C.madder,lm:3});
  jar(k,6.604,.92,-6.748,.062,.157,C.chalk,{mat:"gloss",lid:C.navy});
  for(const [x,y,t] of [[6.79,1.013,"Milk"],[6.604,.993,"Sugar"]] as const){
    const isMilk=t==="Milk",w=isMilk?.068:.086,r=isMilk?.0485:.0628;
    k.grid("pic",Array.from({length:2},(_,j)=>Array.from({length:9},(_,i):V3=>{
      const a=(i/8-.5)*w/r;return [x+r*Math.sin(a),y+(j-.5)*.045,(isMilk?-6.744:-6.748)+r*Math.cos(a)];
    })),{pic:R.pic(w,.045,notice(t,[],undefined,isMilk?"#8b332c":"#263348"),1900),lm:7,noCast:true});
  }
  cup(k,6.371,.92,-6.631,C.cream,{turn:.5});
  cup(k,6.19,.92,-6.717,C.chalk,{turn:-1});
  k.at(2.45,0,-6.5,.1,()=>{
    // A pail left here for the dripping tap.
    k.lathe("brushed",0,0,0,[[.129,0],[.156,.264],[.16,.268],[.151,.268],[.12,.011],[0,.011]],18,steel);
    k.tube("steel",Array.from({length:15},(_,i)=>[.16*Math.cos(P*i/14),.25+.17*Math.sin(P*i/14),0]),.004,6,steel);
  });
}

export function tools(R:RoomSet) {
  const k=R.k;
  shelf(k,0,1.082,1.02,.311,C.oak);
  k.at(-.24,1.082,.102,.056,()=>{
    k.box("oak",0,0,0,.32,.025,.025,{tint:C.walnut,lm:4,bevel:.005});
    k.box("steel",.147,0,0,.036,.031,.13,{tint:C.iron,lm:4,bevel:.005});
    k.tube("brushed",[[.147,.016,-.05],[.147,.016,-.089]],.017,10,steel);
  });
  turned(k,"lacquer",[-.421,1.096,.228],[-.328,1.096,.245],[[0,0],[.014,0],[.014,1],[0,1]],8,{tint:C.madder,lm:4});
  k.tube("steel",[[-.328,1.096,.245],[-.223,1.096,.264]],.004,7,steel);
  // A flashlight at the back and the little corkscrew at the other end.
  turned(k,"lacquer",[-.358,1.104,.049],[-.215,1.104,.049],[[0,0],[.02,0],[.02,1],[0,1]],9,{tint:C.navy,lm:5});
  turned(k,"brushed",[-.215,1.104,.049],[-.184,1.104,.049],[[.022,0],[.022,1],[0,1]],10,steel);
  k.tube("oak",[[.36,1.095,.049],[.461,1.095,.049]],.013,8,{tint:C.walnut,lm:4});
  k.tube("steel",Array.from({length:36},(_,i):V3=>[.41+.006*Math.cos(i),1.095+.006*Math.sin(i),.06+.0019*i]),.0015,4,{...steel});
  // Gus's red pipe wrench.
  k.at(.189,1.082,.204,-.096,()=>{
    k.box("lacquer",.02,0,0,.416,.024,.039,{tint:C.madder,lm:5,bevel:.005});
    k.box("brushed",-.161,0,-.054,.031,.025,.114,steel);
    k.box("brushed",-.118,0,-.099,.103,.025,.024,steel);
    k.box("brushed",-.105,0,-.02,.078,.024,.035,steel);
    for(let i=0;i<6;i++)k.box("steel",-.178+i*.007,0,-.04,.005,.028,.022,{tint:C.iron,lm:3});
  });
}

// Rita keeps a parcel for the new tenant. Her watering can is by the cat.
export function neighbors(R:RoomSet) {
  vacuum(R);
  const k=R.k;
  k.at(-3.2,0,1.5,-P/2,()=>{
    sheetSign(R,-.316,1.666,.275,.154,"2B","#50432a","#fff1c8",{px:1040,rim:C.brass});
    framed(k,-2.16,1.723,.78,.785,R.pic(.78,.785,notice("Around the building",[
      "Upstairs   ·   Apartments 2A – 2D","First floor   ·   Mr. Patel",
      "Basement laundry   ·   Bring quarters","Parking in back   ·   One space per unit",
      "Please leave deliveries by the front door.","Quiet hours after ten"
    ]),880),C.walnut,{f:.032});
  });
  carton(k,-5.64,0,-6.609,-.099,.528,.393,.392,{pic:R.pic(.359,.133,notice("Hold for 2B",["Maple Street"]),984),mat:"plain",tint:C.pine});
  handCard(R,-5.61,.393,-6.625,"For you!\nRita",{w:.131,h:.078,rot:.048});
  for(const [x,z,r,s] of [[-8.6,-6.25,2.1,14],[-9,-1.8,2.64,8],[-9.55,3.98,1.66,6],[-9.2,5.5,1.75,2],[-2.35,6.021,1.55,7],[9.2,5.6,2.25,10]])
    asters(k,x,0,z,r,s,s%3===0?C.madder:hex("#896f9d"));

  k.at(-3.2,0,3.72,-P/2,()=>{
    sheetSign(R,1.937,1.875,1.47,.219,"Stairs to the lobby","#384639","#fff3d4",{rim:C.brass,px:660});
  });
  k.at(-1.793,0,2.247,.37,()=>{
    suitcase(k,0,0,0,C.navy,{pull:true,h:.63});
    k.tube("leather",[[-.072,1.016,-.048],[-.07,1.024,-.07],[-.045,.866,-.01]],.0033,5,{tint:C.walnut,lm:1});
    sheetSign(R,-.045,.834,.137,.067,"Florida","#ecd597","#673826",{z:-.014,px:1460});
  });
  R.solids.push([-2.05,2.036,-1.536,2.46],[-5.946,-6.9,-5.348,-6.348]);

  R.wall("left",()=>coastMap(R,5.845,1.725,1.352,.935));
  // A folded umbrella with a bentwood handle.
  k.at(-9.45,0,2.627,.21,()=>{
    k.lathe("brass",0,0,0,[[.127,0],[.129,.032],[.122,.046],[.122,.372],[.13,.377],[.13,.395],[.113,.395],[.113,.024],[0,.024]],16,{tint:mul(C.brass,.66),lm:7});
    k.tube("oak",[[0,.03,0],[0,.933,0]],.01,8,{tint:C.oak,lm:3});
    k.lathe("wool",0,.224,0,[[.026,0],[.071,.512],[.018,.53]],12,{tint:C.madder,lm:6});
    k.tube("oak",Array.from({length:11},(_,i)=>[.06*(1-Math.cos(i*P/10)),.933+.07*Math.sin(i*P/10),0]),.014,8,{tint:C.walnut,lm:3});
  });
  R.solids.push([-9.7,2.38,-8.69,2.892],[-9.73,3.704,-9.288,4.213]);
}

// Rita's upright vacuum, parked outside her door.
function vacuum(R:RoomSet){
  const k=R.k;
  k.at(-8.069,0,-6.564,-.218,()=>{
    k.box("lacquer",0,.021,.083,.327,.072,.237,{tint:C.fir,lm:8,bevel:.018,skip:""});
    k.box("rubber",0,.015,.201,.321,.047,.021,{tint:C.iron,lm:5,bevel:.006});
    for(const s of [-1,1])turned(k,"rubber",[s*.108,.063,-.018],[s*.14,.063,-.018],[[0,0],[.063,0],[.063,1],[0,1]],10,{tint:C.iron,lm:5});
    k.tube("brushed",[[0,.073,.014],[0,1.033,-.124]],.018,10,steel);
    soft(k,"lacquer",0,.104,.021,.215,.528,.179,{tint:C.fir,lm:8,e:.22,ev:.32,rows:7,seg:12,at:p=>[p[0],p[1],p[2]-.14*p[1]]});
    for(const y of [.154,.556])k.box("brass",0,y,.021-.14*y,.218,.019,.182,{tint:C.brass,lm:4,bevel:.008,skip:""});
    rod(k,"rubber",[[0,.995,-.118],[0,1.112,-.171],[0,1.13,-.09],[0,1.068,.011],[0,1.036,-.125]],.016,{tint:C.iron,lm:4,seg:8});
    for(let i=0;i<4;i++)k.tube("rubber",[[.02+i*.012,.181,-.083],[.028+i*.012,.186,-.162],[.028+i*.012,.625,-.218],[.02+i*.012,.658,-.118],[.02+i*.012,.557,-.097]],.005,5,{tint:C.iron,lm:3});
    k.box("rubber",0,.224,.088,.128,.139,.014,{tint:C.iron,lm:5,bevel:.006});
    for(let i=0;i<6;i++)k.box("brushed",0,.235+i*.02,.097,.118,.004,.004,steel);
  });
  R.solids.push([-8.298,-6.897,-7.867,-6.266]);
}
// A lip on the oak trim of the hood holds the last few pieces of white ware.
export function highShelf(R:RoomSet){
  const k=R.k;
  const wood={tint:C.oak,lm:8}, glaze={tint:hex("#ede6d9"),lm:8};
  k.at(15.45,0,0,0,()=>{
    k.box("oak",0,1.944,.623,1.054,.036,.196,{...wood,bevel:.005,skip:""});
    k.box("oak",0,1.98,.711,1.054,.024,.016,{...wood,bevel:.003});
    for(const s of [-1,1]){
      const x=.431*s;
      rod(k,"brass",[[x,1.866,.511],[x,1.901,.548],[x,1.937,.666]],.01,{...hardware,seg:7});
      k.box("brass",x,1.937,.607,.029,.007,.176,hardware);
    }
    k.at(-.281,1.98,.609,0,()=>{
      k.lathe("gloss",0,0,0,[[.064,0],[.061,.014],[.084,.071],[.082,.129],[.067,.181],[.066,.209],[.076,.248],[.069,.249],[.057,.211],[.058,.173],[0,.128]],20,glaze);
      rod(k,"gloss",[[.058,.192,0],[.134,.197,0],[.142,.154,0],[.122,.087,0],[.079,.062,0]],.011,{...glaze,seg:9,steps:3});
      k.lathe("gloss",0,.222,0,[[.070,0],[.072,.008]],20,{tint:C.navy,lm:4});
    });
    cup(k,.012,1.98,.601,C.cream,{turn:.16});
    cup(k,.185,1.98,.605,C.chalk,{turn:-.48});
    for(let i=0;i<2;i++)k.lathe("gloss",.375,1.98+.028*i,.609,[[.04,0],[.064,.021],[.079,.057],[.073,.057],[.055,.021],[0,.013]],16,glaze);
  });
}

// From the island you can see the stop valve through the open cupboard.
export function sinkBay(R:RoomSet,paint:RGB) {
  const k=R.k, body={tint:mul(paint,.72),lm:8},face={tint:paint,lm:8};
  k.at(4,0,-6.67,0,()=>{
    k.box("rubber",0,0,-.03,.8,.09,.56,{tint:C.iron,lm:4,skip:"tbn"});
    k.box("lacquer",0,.09,0,.8,.025,.62,body);
    k.box("lacquer",0,.115,-.294,.795,.77,.022,body);
    for(const s of [-1,1])k.box("lacquer",s*.389,.115,0,.022,.77,.616,{...body,skip:"tb"});
    // The trap and supply lines.
    k.box("brushed",-.02,.72,-.01,.57,.165,.357,{...steel,bevel:.034,skip:"t"});
    rod(k,"lacquer",[[-.02,.721,0],[-.02,.319,0],[.091,.318,0],[.09,.503,0],[.091,.503,-.289]],.023,{tint:C.chalk,lm:4,steps:3,seg:8});
    for(const y of [.624,.462])k.lathe("lacquer",-.02,y,0,[[.023,0],[.034,.004],[.034,.036],[.023,.04]],10,{tint:C.putty,lm:4});
    for(const s of [-1,1]){
      const x=s*.213;
      k.tube("brass",[[x,.115,-.224],[x,.69,-.224],[x,.74,-.248],[x,.886,-.248]],.011,7,hardware);
      turned(k,"brass",[x,.443,-.235],[x,.443,.013],[[.018,0],[.018,.956],[.012,.999],[0,1]],8,hardware);
      k.tube("lacquer",Array.from({length:11},(_,i):V3=>[x+.044*Math.cos(i*P/5),.443+.044*Math.sin(i*P/5),.01]),.008,5,{tint:s>0?C.madder:C.navy,lm:3});
      for(const a of [-1,1])k.tube("brass",[[x+a*.032,.411,.01],[x-a*.032,.475,.01]],.004,5,hardware);
    }
    for(const s of [-1,1])k.at(.398*s,0,.319,s>0?.724:0,()=>{
      const x=-s*.197;
      k.box("lacquer",x,.096,0,.393,.788,.023,{...face,bevel:.003,skip:""});
      for(const f of [-1,1])k.box("lacquer",x+f*.172,.103,.015,.048,.774,.013,{...face,bevel:.003,skip:"n"});
      for(const y of [.103,.817])k.box("lacquer",x,y,.015,.296,.06,.013,{...face,bevel:.003,skip:"n"});
      turned(k,"brass",[-s*.368,.768,.02],[-s*.368,.768,.061],[[.009,0],[.009,.42],[.019,.6],[.018,.92],[0,1]],10,hardware);
      for(const y of [.206,.749])k.tube("brass",[[0,y,0],[0,y+.082,0]],.008,6,hardware);
    });
    k.at(-.197,0,.331,0,()=>sheetSign(R,0,.632,.207,.052,"Water shutoff","#f9f4e3","#3c463c",{px:1700}));
    // The ring around the drain and a drop hanging from the tap.
    k.lathe("brushed",-.02,.9268,.012,[[.032,0],[.031,.002],[.019,.002],[.018,0]],14,steel);
    k.lathe("rubber",-.02,.9267,.012,[[.018,0],[0,.0001]],12,{tint:C.iron,lm:2});
    k.lathe("pane",-.02,1.159,-.03,[[0,0],[.006,.004],[.006,.011],[.003,.015],[.003,.023]],7,{lm:1,noCast:true});
  });
  R.solids.push([4.07,-6.36,4.42,-6.035]);
}
