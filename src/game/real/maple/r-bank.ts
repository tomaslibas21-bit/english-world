// The stationery on both sides of the brass rail.
import { fit, SANS, SERIF } from "@/game/real/rooms/letters";
import type { Draw } from "@/game/real/rooms/set";

const blue="#1a354c", evergreen="#285849", brass="#aa8042";
export function paperwork(i:number):Draw {
  const ink=[evergreen,blue,"#893e31"][i];
  const fields=[
    ["Account number","Name on account","Cash","Checks","Total deposit"],
    ["Checking   □       Savings   □","Full name","Street address","City, state, ZIP","Opening deposit    $25 minimum"],
    ["Account number","Name on account","Amount in dollars","Amount in words","Photo ID"]
  ][i];
  return (g,w,h)=>{
    g.fillStyle="#faf6ea";g.fillRect(0,0,w,h);
    g.textBaseline="middle";g.textAlign="left";
    g.fillStyle=ink;g.fillRect(0,0,w,h*.112);g.fillRect(w*.055,h*.237,w*.89,h*.004);
    g.fillStyle="#fffbe9";fit(g,"Harbor Bank",.055*w,.058*h,.8*w,.068*h,SERIF,"bold");
    g.fillStyle=ink;fit(g,["Deposit slip","New account","Cash withdrawal"][i],.055*w,.18*h,.87*w,.062*h,SERIF,"bold");
    fields.forEach((s,j)=>{
      const y=h*(.292+j*.108);
      fit(g,s,w*.06,y,w*.88,h*.035,SANS,"600");
      g.fillRect(.06*w,y+h*.063,.88*w,h*.002);
    });
    g.fillStyle=brass;g.fillRect(.055*w,h*.817,w*.89,h*.003);
    g.fillStyle=ink;fit(g,"Signature",w*.06,h*.86,w*.8,.034*h,SANS,"600");
    g.fillRect(w*.06,h*.93,w*.88,h*.002);
    fit(g,"HB  19"+(24+i)+"      /      MAPLE HARBOR",w*.06,h*.967,w*.85,h*.019,SANS,"600");
  };
}
export const exchange:Draw=(g,w,h)=>{
  g.fillStyle="#f8f2de";g.fillRect(0,0,w,h);
  g.fillStyle=evergreen;g.fillRect(0,0,w,h*.267);
  g.textBaseline="middle";g.textAlign="left";g.fillStyle="#fdf9e6";
  fit(g,"Harbor Bank",w*.052,h*.14,w*.74,h*.184,SERIF,"700");
  g.fillStyle=blue;fit(g,"CURRENCY EXCHANGE",w*.05,h*.415,w*.9,h*.12,SANS,"700");
  fit(g,"€1 = $1.15",w*.05,h*.635,w*.9,h*.23,SANS,"700");
  g.fillStyle=brass;g.fillRect(w*.05,h*.793,w*.9,h*.011);
  g.fillStyle=blue;fit(g,"Service fee     $5.00",w*.05,h*.89,w*.9,h*.118,SANS,"600");
};

export const charges:Draw=(g,w,h)=>{
  g.fillStyle="#f8f3e5";g.fillRect(0,0,w,h);
  g.textAlign="left";g.textBaseline="middle";
  g.fillStyle=blue;g.fillRect(0,0,w,h*.224);
  g.fillStyle="#e9c47d";fit(g,"HARBOR BANK",w*.066,h*.059,w*.88,h*.041,SANS,"700");
  g.fillStyle="#fffbe9";fit(g,"Service fees",w*.06,h*.145,w*.88,h*.1,SERIF,"bold");
  [["Currency exchange","$5"],["Purchases abroad","3%"],["International wire","$40"],["Savings per month","$0"]].forEach(([s,v],j)=>{
    const y=h*(.322+.169*j);
    g.fillStyle=blue;g.textAlign="left";fit(g,s,w*.063,y,w*.622,h*.053,SANS,"600");
    g.textAlign="right";fit(g,v,w*.944,y,w*.216,h*.071,SANS,"700");
    g.fillStyle=brass;g.fillRect(w*.057,y+h*.082,w*.888,h*.003);
  });
};
export const wire:Draw=(g,w,h)=>{
  g.fillStyle="#fbf6e8";g.fillRect(0,0,w,h);g.fillStyle=blue;g.fillRect(0,0,w,.332*h);
  g.fillStyle="#f9edcd";g.textAlign="center";g.textBaseline="middle";
  fit(g,"International wire",w*.5,h*.171,w*.89,h*.189,SERIF,"bold");
  g.fillStyle=blue;fit(g,"$40 per transfer",w*.5,h*.53,w*.882,h*.176,SANS,"800");
  fit(g,"1–2 business days",w*.5,h*.81,w*.87,h*.148,SANS,"600");
};

// A continuous engraved harbor scene cut across the course of stone above the tellers.
export const frieze:Draw=(g,w,h)=>{
  g.save();g.scale(w/2100,h/144);
  const gold="#d7ae69",shade="#77604a",sky="#233c45";
  const wash=g.createLinearGradient(0,0,0,144);
  wash.addColorStop(0,"#112734");wash.addColorStop(.64,"#37535a");wash.addColorStop(1,"#112b36");
  g.fillStyle=wash;g.fillRect(0,0,2100,144);
  const line=(c:string,b:number,...pts:number[])=>{
    g.beginPath();g.strokeStyle=c;g.lineWidth=b;g.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.stroke();
  };
  const cut=(...pts:number[])=>{
    line(gold,1.35,...pts,pts[0],pts[1]);g.fillStyle=sky;g.fill();g.stroke();
  };
  for(const y of [5,139]){
    line(shade,5,0,y,2100,y);line(gold,2,0,y-1,2100,y-1);
  }
  for(let i=0;i<36;i++){
    const x=i*61;
    for(let j=0;j<4;j++)line(j===2?gold:"#a89268",1,x+4*j,105+j*7,x+39+5*j,105+j*7);
    line("#b79c68",1,x,93,x+19,92,x+33,86-7*Math.cos(x),x+62,93);
  }
  const schooner=(x:number,s:number)=>{
    g.save();g.translate(x,99);g.scale(s,s);
    cut(-81,-9,74,-9,49,6,-59,6);line(gold,2,-99,-14,-56,-6);
    line(gold,1,-85,-9,-18,-72,30,-82,76,-9);
    for(const a of [-18,30]){
      const y=a>0?-84:-73;
      line(gold,2,a,-8,a,y);
      cut(a-3,y+10,a-3,-14,a-38,-14);
      line(gold,1,a+1,y,a+18,y+4,a+1,y+7);
      for(let j=0;j<8;j++)line("#a88e60",.95,a-7-j*3.4,-15,a-5-j*3.4,y+18+j*4.4);
    }
    cut(34,-74,36,-15,69,-15);g.restore();
  };
  for(const x of [142,741,1293,1880]){
    const a=92;
    cut(x-103,99,x-84,89,x+41,84,x+89,99);
    for(let i=0;i<5;i++){
      const p=x-84+i*26,y=a-13-i*4;
      cut(p,y,p+12,y-11,p+25,y,p+25,a,p,a);
      for(let j=0;j<3;j++)line(gold,2,p+5+7*j,y+2,p+5+7*j,y+6);
    }
    cut(x+45,89,x+51,36,x+61,36,x+68,89);cut(x+48,36,x+48,24,x+56,18,x+64,24,x+64,36);
    line(gold,5,x+52,30,x+61,30);line(gold,1,x+66,28,x+131,21);
  }
  for(const [x,s] of [[342,.76],[528,.99],[946,.7],[1100,.95],[1491,.68],[1685,1.03],[2031,.7]])schooner(x,s);
  g.restore();
};
