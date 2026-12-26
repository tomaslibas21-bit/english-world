// A dory coming in past the point. Small strokes of the sky colour break up the water.
import { rng } from "@/game/real/kit";
import { fit, SANS, SERIF } from "@/game/real/rooms/letters";
import type { Draw } from "@/game/real/rooms/set";
import { harborPainting } from "./in-coast";

export const fishermen:Draw=(g,w,h)=>{
  g.save(); g.scale(w/1000,h/640);
  const r=rng(307), paper="#efd7ac", dark="#222d30", tar="#3b3631";
  function path(v:number[]){g.beginPath(); g.moveTo(v[0],v[1]); for(let j=2;j<v.length;j+=2)g.lineTo(v[j],v[j+1]);}
  function dab(c:string,...v:number[]){path(v); g.closePath(); g.fillStyle=c; g.fill();}
  function line(c:string,b:number,...v:number[]){path(v); g.strokeStyle=c; g.lineWidth=b; g.stroke();}
  function dot(c:string,x:number,y:number,a:number,b:number){g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill();}
  g.lineCap="round";
  const wash=g.createLinearGradient(0,0,0,640);
  ["#637881","#91a3a1","#d7c7ac","#e7c696","#557677","#214958","#152f3e"].forEach((c,j)=>wash.addColorStop(j/6,c));
  g.fillStyle=wash; g.fillRect(0,0,1000,640);
  for(let i=0;i<620;i++){
    const x=r()*1060-30,y=300*r(),a=20+r()*110;
    g.globalAlpha=.03+r()*.13;line(i%4?paper:"#6c7172",4+r()*24,x,y,x+a*.4,y+r()*12-10,x+a,y-12*r());
  }
  g.globalAlpha=1;
  dab("#48575a",0,227,87,249,150,240,235,274,445,312,0,329);
  dab("#535e5b",750,305,920,268,1000,236,1000,314);
  for(let i=0;i<80;i++){
    const x=r()*310,y=242+x*.16;
    dab("#434d45",x,y,x+8,y-r()*34,x+13,y+8);
  }
  for(const x of [63,112,192,857,940]){
    const y=x<300?266+x*.1:288;
    dab(paper,x,y,x+24,y,x+24,y+17,x,y+17);
    dab("#80483b",x-4,y,x+8,y-9,x+22,y-8,x+28,y);
    line(tar,3,x+6,y+9,x+6,y+15);
  }
  for(let i=0;i<(w>400?1800:210);i++){
    const x=r()*1060-50,y=315+r()*330,t=(y-290)/360;
    g.globalAlpha=.12+.53*r();
    line(["#bbbeae",paper,"#28414a","#113044","#526e73"][i%5],2+t*r()*7,x,y,x+50*r()+10,y+t*(r()-.5)*17);
  }
  g.globalAlpha=1;
  for(const [x,y,a] of [[137,110,11],[169,85,16],[823,109,14],[868,132,9]]) line(paper,3,x-a,y-3,x-5,y-4,x,y,x+3,y-4,x+a,y-8);
  line(tar,8,296,411,276,38); line(paper,2,293,283,275,37);
  line(tar,2,106,407,276,48,628,435); line("#735748",3,747,348,282,72);
  dab("#904c32",280,47,334,62,281,73);
  dab(tar,78,371,419,359,806,311,943,283,821,448,176,485);
  dab("#857565",123,382,422,372,855,332,791,412,213,444);
  // Hands hauling a wet net over the gunwale.
  function crew(x:number,y:number,s:number,coat:string,fold:string,cap:string){
    g.save();g.translate(x,y);g.scale(s,s);
    dab(dark,-61,195,-48,66,-16,33,23,41,58,107,82,209);
    dab(coat,-48,166,-52,71,-20,32,14,29,53,88,68,185,10,206);
    dab(fold,-16,40,9,47,44,109,17,113,51,171,15,170,-16,117);
    dab("#ad7051",-32,0,-13,-10,8,2,7,28,-10,44,-30,29,-39,19);
    dab("#dfab7b",-30,7,-24,18,-34,24,-39,19);
    dab(tar,-34,25,-18,29,-11,15,1,7,6,27,-15,49,-29,41);
    dot(cap,-13,-2,31,16); line(cap,9,-55,13,-21,6,17,-4);
    line(tar,4,-33,14,-23,14);
    dab(fold,-24,60,-53,73,-80,132,-128,156,-122,170,-59,159,-21,128);
    dab(coat,28,61,45,91,-9,138,-76,161,-82,141,-33,115,0,63);
    line(fold,6,34,81,18,89,-10,126,-65,149);
    for(const a of [-90,-130]){ dot("#c28b64",a,158,13,9); line("#eac89b",3,a-10,158,a-3,153); }
    g.restore();
  }
  g.save();g.translate(498,0);g.scale(-1,1);crew(254,247,.71,"#643d32","#a56946",tar);g.restore();
  crew(538,182,1.14,"#2f424b","#596d71",dark);
  crew(793,139,1.3,"#a36631","#d29a4f","#583e2c");
  dab("#212f32",76,374,343,419,671,379,945,281,887,444,761,500,425,546,179,504);
  dab("#734333",96,405,351,452,706,404,933,323,921,361,637,450,349,482,139,437);
  for(let i=0;i<5;i++)line(i===0?paper:"#7e7564",i?3:10,81+i*16,377+i*26,345,419+i*28,687,380+i*22,939-i*12,285+i*37);
  for(let i=0;i<18;i++){
    const x=370+r()*102;
    line(i%4?"#847454":"#bdab89",2+r()*3,x,359,x-44,401,x+23,464,x-51+r()*176,539);
    line(i%3?"#776850":paper,2,360,411+i*6,432,430+i*6,506,391+i*7);
  }
  line("#b79d75",9,626,346,538,410,387,446,315,495,123,599);
  for(let i=0;i<850;i++){
    const x=r()*1000,y=549-(x-440)**2*.0003+(r()-.47)*75;
    g.globalAlpha=.09+r()*.72; line(["#2e5b66","#334950","#cdc7a9","#aab4ae"][i%4],1+r()*10,x,y,x+5+36*r(),y+10*r());
  }
  for(let i=0;i<(w>400?5200:120);i++){
    const x=r()*1000,y=r()*640;
    g.globalAlpha=r()*.12;line(i%2?paper:tar,1+4*r(),x,y,x+14*r(),y-8*r());
  }
  g.restore();
};

// The counter sheet, the vending machine and its poster sell the same three little block prints.
// Keep each one to a few strokes. At arm's length the entire stamp can be 20 pixels wide.
const stamp = (i:number):Draw=>(g,w,h)=>{
  g.save(); g.scale(w/100,h/100);
  const ink=["#224163","#823d28","#204a48"][i], paper="#fcf2d3";
  const shape=(c:string,...v:number[])=>{
    g.beginPath(); g.moveTo(v[0],v[1]);
    for(let j=2;j<v.length;j+=2)g.lineTo(v[j],v[j+1]);
    g.closePath(); g.fillStyle=c; g.fill();
  };
  g.fillStyle=ink;g.fillRect(0,0,100,100);
  g.fillStyle=["#a2bbbe","#e5b775","#7d9a8f"][i];g.fillRect(5,5,90,90);
  g.fillStyle=paper;g.beginPath();g.arc(i===0?29:72,27,15,0,7);g.fill();
  if(i===0) {
    shape(paper,39,81,48,31,64,31,74,81);
    shape(ink,45,66,50,31,55,31,55,65);
    g.fillStyle=ink;g.fillRect(43,27,26,6);g.fillRect(48,17,16,10);
    g.fillStyle=paper;g.fillRect(52,19,8,7);
    shape("#a74431",42,18,57,9,71,18);
    shape(ink,4,91,36,64,71,75,95,67,95,96,4,96);
  } else if (i===1){
    shape(ink,9,64,45,15,45,62);
    shape(paper,54,17,85,54,53,60);
    g.fillStyle=ink;g.fillRect(48,8,3,68);
    shape(ink,9,69,94,61,79,79,25,82);
    shape(ink,6,92,55,87,94,85,94,89,6,95);
  } else {
    for(const [x,y,a] of [[34,20,20],[68,39,14],[18,56,10]]) {
      for(let j=0;j<3;j++) shape(ink,x,y+j*15,x-a-j*5,y+30+j*16,x+a+j*5,y+30+j*16);
    }
    shape(ink,5,74,43,78,95,67,95,95,5,95);
  }
  g.restore();
};
export const issues=[stamp(0),stamp(1),stamp(2)];
export const card=harborPainting("MAPLE HARBOR",8), coast=fishermen, card2=harborPainting("",25);
const navy="#1c3550",red="#a43230";
export const customs:Draw=(g,w,h)=>{
  g.fillStyle="#faf7ed";g.fillRect(0,0,w,h);
  g.textAlign="left";g.textBaseline="middle";
  g.fillStyle=navy;g.fillRect(0,0,w,h*.118);g.fillStyle="#fff";
  fit(g,"Customs form",w*.045,h*.065,w*.89,h*.067,SERIF,"700");
  ["Return address","To   •   Kaunas, Lithuania","Contents   /   List each item","Value in dollars","Signature"].forEach((t,i)=>{
    const y=h*(.177+i*.164);
    g.strokeStyle="#728398";g.lineWidth=.004*w;g.strokeRect(.046*w,y+h*.032,.9*w,.084*h);
    g.fillStyle=navy;fit(g,t,.05*w,y,.89*w,h*.038,SANS,"700");
    if(i===2||i===3){
      g.fillStyle="#285689";fit(g,i===2?"Scarf, chocolate, tea":"$50.00",.09*w,y+h*.078,.81*w,h*.041,SERIF,"500");
    }
    if(i===3){g.strokeRect(.647*w,y-.025*h,.047*w,.034*h);g.beginPath();g.moveTo(.652*w,y-.01*h);g.lineTo(.666*w,y+.003*h);g.lineTo(.703*w,y-.029*h);g.stroke();fit(g,"Gift",.725*w,y,.21*w,.04*h,SANS,"700");}
  });
};
export const receipt:Draw=(g,w,h)=>{
  g.fillStyle="#fffdf3";g.fillRect(0,0,w,h);g.fillStyle="#262733";
  g.textAlign="center";g.textBaseline="middle";
  ["TRACKING NUMBER","CP 482 915 736 US","– – – – – – – – – – –","3 lb 4 oz  •  LT","6–10 business days","Priority    $76.40","2 stamps     $3.50","Card paid   $79.90"].forEach((t,i)=>{
    if(t) fit(g,t,w*.5,h*(.065+i*.106),w*.95,h*(i===1?.083:.057),"monospace","700");
  });
  const r=rng(36);
  for(let i=0;i<43;i++)g.fillRect(w*(.07+i*.02),h*.87,w*(.004+r()*.014),h*.091);
};
export const rates:Draw=(g,w,h)=>{
  g.fillStyle="#f6f2e7"; g.fillRect(0,0,w,h); g.fillStyle=navy;g.fillRect(0,0,w,h*.2);
  g.textAlign="center"; g.textBaseline="middle";g.fillStyle="#fff";
  fit(g,"Parcels to Lithuania",w*.5,h*.105,w*.9,h*.123,SERIF,"700");
  const rows=[
    ["Service","Delivery","1 lb 12 oz","3 lb 4 oz"],
    ["Express","3–5 days","$86.30","$98.65"],
    ["Priority","6–10 days","$67.10","$76.40"],
    ["First Class","Up to 4 weeks","$38.95","$61.25"]
  ];
  rows.forEach((v,j)=>{const y=h*(.3+j*.135);
    if(j===2){g.fillStyle="#ede0c7";g.fillRect(0,y-h*.066,w,.131*h);}
    g.fillStyle=j===2?red:navy;
    v.forEach((t,i)=>fit(g,t,w*[.124,.404,.67,.892][i],y,w*[.21,.298,.205,.187][i],h*.078,SANS,j?"700":"500"));
    g.fillRect(w*.029,y+h*.061,w*.94,h*.004);
  });
  fit(g,"Business days   •   Extra insurance $4.35",w*.5,h*.833,w*.94,h*.066,SANS,"700");
  g.fillStyle=red; fit(g,"Postcard stamps   •   Europe   $1.75 each",w*.5,h*.941,w*.92,h*.078,SERIF,"700");
};
