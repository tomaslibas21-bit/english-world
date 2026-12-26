import { grades } from "./s3-fuel";
import type { Kit } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { cabinet, drum, meter, paper } from "@/game/real/town/lived";
import { pipe, SIGNS } from "@/game/real/town/parts";
import type { Lot } from "@/game/real/town/plan";
import { PAINT as P, door, front, gable, sash, sign, wallLamp } from "./house";
import { panes } from "./s3-glass";

export const red="#a82726";

// Two faces, on the old pair of posts. The fourth row fits below the
// tree crown when read from the corner.
export function prices(k:Kit) {
  const white=hex(P.white);
  k.at(104.2,0,2.2,-Math.PI/2,()=>{
    k.box("hammered",0,.143,0,.7,.178,.7,{lm:6,bevel:.018});
    for(const x of [-.2,.2]) {
      k.box("steel",x,.321,0,.186,.035,.189,{tint:white,lm:2});
      k.box("steel",x,.356,0,.091,2.514,.091,{tint:white,lm:3,skip:"bt"});
    }
    k.box("steel",0,2.853,0,1.897,2.565,.2,{tint:white,lm:5,bevel:.023,skip:""});
    for(const a of [0,Math.PI]) k.at(0,0,0,a,()=>{
      const face=(x:number,y:number,w:number,h:number,text:string,bg:string,fg:string)=>
        SIGNS.push({...k.place([x,y,.109]),w,h,text,bg,fg,edge:bg});
      face(0,5.031,1.787,.621,"Gas & Go",red,P.white);
      grades.forEach(([name,price],j)=>{
        const y=4.482-.443*j;
        SIGNS.push({...k.place([0,y,.109]),w:1.787,h:.424,text:name,sub:price,bg:"#f5f0e2",fg:P.ink,edge:"#191f23"});
        k.box("steel",0,y+.213,.105,1.782,.011,.011,{tint:hex("#626763"),lm:2,skip:"nbt"});
      });
    });
  });
}

// The last island has a second, narrower dispenser. Seven and eight
// take diesel and have green handles, as in the lesson.
export function dispenser(k:Kit,first:number) {
  const diesel=first===7, depth=diesel?.79:.98, cap=hex(diesel?"#1f6950":red);
  k.box("gloss",0,.31,0,.5,1.5,depth,{tint:[.84,.84,.82],bevel:.034,lm:10});
  k.box("steel",0,.31,0,.53,.2,depth+.024,{tint:[.25,.26,.26],lm:4});
  k.box("gloss",0,1.81,0,.56,.36,depth+.048,{tint:cap,bevel:.031,lm:6});
  k.box("gloss",0,1.79,0,.55,.03,depth+.038,{tint:cap,lm:2,skip:""});
  for(const s of [-1,1]) k.at(0,0,0,s*Math.PI/2,()=>{
    controls(k,s===1?first:first+1);
    const black=hex("#1b1b1c"), x=.293;
    k.box("rubber",x,.738,.27,.15,.462,.056,{tint:black,bevel:.009,skip:"n",lm:3});
    k.box("steel",x,1.024,.314,.111,.145,.058,{tint:hex("#373a3a"),bevel:.012,lm:3,skip:"n"});
    k.tube("chrome",[[x,1.096,.331],[x,1.087,.371],[x,1.033,.391]],.022,7,{lm:2});
    k.tube("gloss",[[x,1.049,.389],[x,1.006,.403],[x,.972,.397],[x,.855,.35]],.036,8,
      {tint:hex(diesel?"#1c8855":"#bc3226"),lm:3});
    k.tube("steel",[[x,.99,.389],[x,.95,.313],[x,.869,.319],[x,.87,.363]],.011,5,{tint:black,lm:1,fine:true});
    k.tube("rubber",[[x,.86,.351],[x,.67,.398],[x+.017,.566,.478],[x+.048,.521,.525],
      [x+.073,.618,.574],[x+.075,.917,.561],[x+.056,1.47,.411],[x+.026,1.76,.305],[x,1.815,.26]],.017,6,
      {tint:black,lm:1});
  });
}

// Raised keys, a card slot and a price display on each side.
function controls(k:Kit,number:number) {
  const dark=hex(P.black);
  k.box("rubber",0,1.205,.251,.766,.53,.024,{tint:dark,lm:4,skip:"n"});
  k.box("steel",0,1.23,.269,.714,.477,.014,{tint:hex("#495151"),lm:3,skip:"n"});
  // Pump 3 matches the $40 prepayment on the store receipt.
  const price=grades[number>=7?3:0][1], sale=number===3?40:number===7?50:number===1?38.60:0;
  paper(k,0,1.407,.584,.222,{text:"$"+sale.toFixed(2),sub:"$"+price+"/gal",bg:"#c5cdbc",fg:P.ink,edge:"#1e2224"},.281);
  paper(k,0,1.865,.451,.265,{text:String(number),bg:P.white,fg:P.black,edge:P.white},.285);
  k.box("rubber",.226,1.303,.284,.173,.044,.032,{tint:dark,lm:2,fine:true,skip:"n"});
  const keys=number>=7?["Diesel"]:["87","89","93"];
  for(const [i,n] of keys.entries()){
    const x=number>=7?-.1:-.208+i*.122, w=number>=7?.319:.109, bg=number>=7?"#21553c":"#f2bd43";
    k.box("steel",x,1.262,.286,w,.119,.034,{tint:hex(bg),lm:2,skip:"n"});
    paper(k,x,1.277,w-.009,.084,{text:n,fg:number>=7?P.white:P.black,bg,edge:bg},.306);
  }
  k.box("steel",0,.536,.251,.32,.053,.015,{tint:hex("#999d98"),lm:2,fine:true});
  for(let i=0;i<4;i++) k.rect("rubber",[-.148,.541+i*.013,.261],[.296,0,0],[0,.006,0],{tint:dark,lm:1,fine:true,pc:true});
}

export function gas(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b,wall={paint:"#eee5d2",base:.32,brackets:false};
  front(k,w,h,[panes(3.2,.4,4.4,2.3,3,2,P.white,"store"),
    panes(x,0,2,2.75,2,1,P.ink,true,"gas"),panes(11,.4,4.4,2.3,3,2,P.white,"store")],wall);
  sign(k,x,3.112,4.06,.689,b.name!,red,P.white);
  for(const t of [5.711,8.314]) wallLamp(k,t,2.61,true);
  for(const t of [.252,13.748]) pipe(k,t,h-.31,hex(P.white));
  for (const s of [-1,1]) {
    k.at(s>0?w:0,0,s>0?0:-d,s*Math.PI/2,()=>{
      front(k,d,h,[sash(2.5,1.07,1.25,1.67),sash(7.5,1.07,1.25,1.67)],wall);
      if(s===1) meter(k,1,h-.44);
    });
  }
  k.at(w,0,-d,Math.PI,()=>{
    front(k,w,h,[door(3,1.1,2.2,P.green),sash(8,1.35,1.21,1.42),sash(11.4,1.35,1.21,1.42)],wall);
    wallLamp(k,3.91,2.28,true);
  });
  gable(k,w,d,h,1.6,{...wall,over:.26});
  // Cold drinks and the ice chest by the door.
  k.box("steel",1.6,0,.55,1.445,.061,.711,{tint:hex(P.black),lm:2,skip:"bt"});
  cabinet(k,1.6,.55,0,1.5,1.75,.75,hex("#dfdfdb"),{doors:2});
  k.box("gloss",1.6,1.75,.562,1.522,.338,.782,{tint:hex("#edf1ef"),lm:5,bevel:.018});
  paper(k,1.6,1.776,1.408,.282,{text:"ICE",bg:"#edf1ef",fg:"#294f6e",edge:"#294f6e"},.961);
  drum(k,8.6,.55,hex(P.ink));
  paper(k,4.66,1.57,.79,.53,{text:"Coffee",sub:"$1.99",bg:P.wine,fg:P.white,edge:P.white},-.17);
  paper(k,12.46,1.65,.83,.411,{text:"Cold drinks",bg:P.navy,fg:P.white,edge:P.white},-.17);
  for(const x of [4.1,9.98]) wallLamp(k,x,3.88);
}
