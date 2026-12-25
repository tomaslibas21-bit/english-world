// The shore outside Maple Harbor. A wash of transparent color, with the dry paper left for the sails.
import { rng, type Kit } from "@/game/real/kit";
import { hex, mul, type Draw, type RoomSet, type RGB, type V3 } from "@/game/real/rooms/set";
import { fit, SANS, SERIF } from "@/game/real/rooms/letters";
import { soft } from "@/game/real/rooms/shapes";

export function headland(seed:number, tower=true): Draw {
  return (g,w,h)=>{
    const r=rng(seed);
    g.save();
    g.scale(w/800,h/500);
    if(seed===5){g.translate(800,0);g.scale(-1,1);}
    const patch=(c:string,points:number[])=>{
      g.fillStyle=c; g.beginPath();
      for(let j=0;j<points.length;j+=2)g.lineTo(points[j],points[j+1]);
      g.closePath();g.fill();
    };
    const dab=(x:number,y:number,a:number,b:number,c:string,turn=0)=>{
      g.fillStyle=c; g.beginPath(); g.ellipse(x,y,a,b,turn,0,Math.PI*2);g.fill();
    };
    const stroke=(x:number,y:number,a:number,b:number,c:string,t:number)=>{
      g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
    };
    const sky=g.createLinearGradient(0,0,0,495);
    for(const [p,c] of [[0,"#96b2c7"],[.605,"#fff1d2"],[.61,"#748e9c"],[.92,"#afc2c3"],[1,"#e2dac6"]] as const)sky.addColorStop(p,c);
    g.fillStyle=sky;g.fillRect(0,0,800,500);
    for(let i=0;i<60;i++)dab(r()*800,r()*178+50,30+r()*110,r()*22+3,"#fff6e435",-.14);
    for(let i=0;i<90;i++)dab(r()*800,300+r()*14,14+r()*112,6+r()*14,"#7c898c38",-.012);
    const base= tower?338:299;
    for(let i=0;i<128;i++){
      const x=r()*530,y=base-124+58*Math.sin(x/336)+r()*46;
      if(x>380&&tower)continue;
      patch(["#42595791","#76836ca0","#c1844290","#676c43a8"][i%4],[x,y-48*r(),x+18,base,x-22,base]);
    }
    const house=(x:number,y:number,s:number,c:string)=>{
      g.save();g.translate(x,y);g.scale(s,s);
      patch("#546267",[0,0,123,0,123,-46,0,-46]);
      patch(c,[0,0,65,0,65,-40,32,-74,0,-41]);
      patch("#923f2d",[28,-76,102,-76,130,-42,64,-42]);
      stroke(-4,-39,33,-75,"#59392c",5);
      for(const a of [9,40,74,96]){g.fillStyle=a<60?"#334249":"#212b36";g.fillRect(a,-33,12,16)}
      g.restore();
    };
    if(tower){
      house(235,298,.92,seed===5?"#b8614a":"#f4eed9");
      patch(seed===5?"#c15443":"#fbf9ee",[373,302,393,140,427,140,451,305]);
      patch(seed===5?"#813e33":"#909da1",[418,142,427,140,451,305,424,304]);
      patch("#343942",[381,139,438,139,430,121,430,98,390,98,390,120]);
      patch("#9e4936",[380,99,411,76,439,99]);
      for(let x=393;x<427;x+=12)stroke(x,104,x,121,"#ffe7b0",7);
      stroke(376,135,444,135,"#39464e",6);stroke(409,79,409,57,"#39464e",3);
      for(let y=163;y<291;y+=46)stroke(405,y,405,y+16,"#47575d",7);
      for(let i=0;i<450;i++){
        const x=r()*655, y=324+Math.sin(x/120)*22+x*.032+r()*48-20;
        dab(x,y,r()*51+6,r()*19+4,["#77624c9c","#534f51aa","#b7a08998","#dfceaa99"][i%4],r()*.47-.22);
      }
    }else{
      house(38,292,1.3,"#b45944"); house(210,304,1.45,"#f6edd0");
      for(let x=0;x<490;x+=41)stroke(x,300,x-2,348+r()*18,"#594c41",11);
      stroke(0,303,490,303,"#564b45",16);
    }
    for(let i=0;i<980;i++){
      const x=r()*800,y=310+r()*190;
      if(y<(tower?392:350)&&x<(tower?660:500))continue;
      stroke(x,y,x+8+r()*61,y+r()*4,["#435f703f","#faf5e359","#fefbde60"][i%3],.3+r()*4);
    }
    for(const [x,y,s] of (tower?[[719,335,.54]]:[[535,394,1.2],[712,351,.7]])){
      g.save();g.translate(x,y);g.scale(s,s);
      patch("#fdf7e5",[-48,-18,-3,-136,-3,-18]);
      patch("#f8f3df",[6,-14,5,-104,51,-19]);
      stroke(0,0,0,-147,"#493c32",2);
      patch("#9f3c30",[-70,-10,69,-10,49,6,-55,6]);
      patch("#343f44",[-58,3,54,3,44,10,-46,10]);
      for(let j=0;j<28;j++)dab(r()*70-35,12+r()*53,r()*33,2,"#a3574331");
      g.restore();
    }
    for(let i=0;i<15000;i++)dab(800*r(),500*r(),1+r()*6,r()*2,i%2?"#fff8dd2d":"#573f2e12",-.23+r()*.4);
    g.restore();
  };
}

const ink="#243f58";
export const painChart:Draw=(g,w,h)=>{
  g.fillStyle="#fffef7";g.fillRect(0,0,w,h);
  g.fillStyle=ink;g.textAlign="center";g.textBaseline="middle";
  fit(g,"Pain scale",w*.5,h*.2,w*.87,h*.23,SERIF,"bold");
  for(let i=0;i<10;i++){
    const x=w*(.095+i*.09);
    g.fillStyle=["#3c7c78","#407e76","#648461","#758353","#a27d39","#b27334","#b26232","#ae4b31","#a23d32","#8a3031"][i];
    g.fillRect(x-w*.042,h*.4,w*.084,h*.32);g.fillStyle="#fff";
    fit(g,String(i+1),x,h*.57,w*.077,h*.18,SANS,"bold");
  }
  g.fillStyle=ink;
  fit(g,"Mild",w*.15,h*.86,w*.24,h*.135,SANS);
  fit(g,"Moderate",w*.5,h*.86,w*.32,h*.135,SANS);
  fit(g,"Severe",w*.85,h*.86,w*.24,h*.135,SANS);
};

export function patientFile(title:string,lines:string[]):Draw {
  return (g,w,h)=>{
    g.fillStyle="#fffdf6";g.fillRect(0,0,w,h);
    g.fillStyle=ink;g.fillRect(0,0,w,h*.15);g.fillStyle="#faf9ef";
    g.textBaseline="middle";g.textAlign="center";
    fit(g,"Harbor Family Clinic",w*.5,h*.08,w*.86,h*.098,SERIF,"bold");
    g.textAlign="left";g.fillStyle=ink;
    fit(g,title,w*.08,h*.24,w*.84,h*.083,SANS,"bold");
    lines.forEach((s,i)=>{
      const y=h*(.37+i*.48/lines.length);
      g.fillStyle=s.includes("Penicillin")?"#954134":ink;
      fit(g,s,w*.08,y,w*.84,h*.059,SANS,"700");
      g.fillStyle="#b9c9cc";g.fillRect(.08*w,y+.05*h,w*.84,.004*h);
    });
    g.fillStyle=ink;fit(g,"Dr. Carter",w*.08,h*.921,w*.82,h*.053,SERIF,"italic");
  };
}

export const intake=patientFile("Patient information",["Name","Date of birth","Reason for visit","Medications","Allergies","Preferred pharmacy"]);
export const visit=patientFile("Patient chart",["Date of birth","Temperature   °F","Blood pressure","Pain scale    1–10","Allergy check    •    Penicillin","Ibuprofen    /    Acetaminophen"]);
export const prescription=patientFile("Prescription",["Harbor Pharmacy","Main Street  •  Maple Harbor","One pill twice a day","After meals","For five days"]);
export const workNote=patientFile("Note for work",["Date of visit","Please excuse my patient","from work for three days.","Signature"]);

export function supplies(R:RoomSet,x:number,y:number) {
  const k=R.k;
  for(const [i,t] of ["S","M","L"].entries()){
    const Y=y+i*.142;
    const c=["#5b83a6","#578882","#986187"][i];
    const pic=R.pic(.24,.125,(g,w,h)=>{
      g.fillStyle="#f4f6f4";g.fillRect(0,0,w,h);
      g.fillStyle=c;g.fillRect(0,0,w,h*.3);g.fillRect(w*.76,0,w*.24,h);
      g.textAlign="center";g.textBaseline="middle";g.fillStyle="#fff";
      fit(g,t,w*.88,h*.55,w*.17,h*.4,SANS,"900");
      fit(g,"Gloves",w*.38,h*.16,w*.5,h*.2,SANS,"800");
      g.fillStyle="#3a4a52";fit(g,"Nitrile • 100",w*.38,h*.86,w*.6,h*.12,SANS,"700");
      g.fillStyle="#20282c";g.beginPath();g.ellipse(w*.38,h*.56,w*.2,h*.14,0,0,7);g.fill();
    },660);
    k.box("painted",x,Y,.043,.24,.125,.085,{tint:[.92,.93,.92],lm:4,skip:"n"});
    k.rect("pic",[x-.12,Y,.0865],[.24,0,0],[0,.125,0],{pic,lm:6,noCast:true});
    const s=i===1?1:.55;
    soft(k,"linen",x-.03,Y+.055-.03*s,.084,.07*s,.05*s,.05*s,{tint:hex("#6297c1"),lm:2,e:.8,seg:10,rows:6});
  }
}

// The taller stems in the middle still have blue flowers. Those near the rim are turning pink.
export function border(k:Kit,x:number,y:number,z:number,seed:number,tint:RGB){
  const r=rng(seed*311);
  const leaf=hex("#466040");
  for(let i=0;i<8;i++){
    const a=2.4*i+seed,b=.135+.074*Math.sqrt(i),h=.41+.28*r()-.02*i;
    const px=x+Math.sin(a)*b,pz=z+Math.cos(a)*b;
    k.tube("leafy",[[x,y,z],[x+(px-x)*.43,y+h*.63,z+(pz-z)*.43],[px,y+h,pz]],.006,5,{tint:leaf,lm:3});
    for(let j=0;j<5;j++){
      const t=a+j*2.35,v=.186+j*.164;
      const X=x+(px-x)*v*v,Y=y+h*v,Z=z+(pz-z)*v*v;
      const blade=(u:number):V3[]=>[0,.25,.6,1].map((s):V3=>{
        const w=Math.sin(s*Math.PI)*u*.089;
        return [X+Math.cos(t)*s*.256-w*Math.sin(t),Y+Math.sin(s*3)*.087+s*.066-Math.abs(w)*.36,Z+Math.sin(t)*s*.256+w*Math.cos(t)];
      });
      k.grid("leafy",[blade(-1),blade(0),blade(1)],{tint:mul(leaf,.77+r()*.86),lm:4,pc:j===2,noCast:true});
    }
    const tone=mul(tint,.68+r()*.68),size=.202+r()*.074;
    soft(k,"paper",px,y+h-.365*size,pz,size,size*.75,size,{e:1,seg:9,rows:6,lm:7,tint:mul(tone,.49)});
    for(let j=0;j<51;j++){
      const u=j*2.4,co=Math.cos(u),si=Math.sin(u),v=1-(j+.48)*1.51/51,t=Math.sqrt(1-v*v);
      const outline:[number,number][]=Array.from({length:12},(_,i)=>{
        const a=i*Math.PI/6+u,l=size*(i%3===0?.077:.174);
        return [Math.cos(a)*l,Math.sin(a)*l];
      });
      const d=.493*size;
      k.poly("linen",[px+co*t*d,y+h+.01*size+v*d*.75,pz+si*t*d],[-si,0,co],[co*v,-t*.75,si*v],outline,[],
        {tint:mul(tone,.56+r()*1.08),lm:2,pc:j%2===1,noCast:true});
    }
  }
}

export function thermometer(R:RoomSet,x:number,y:number,z:number) {
  const k=R.k;
  k.box("lacquer",x,y,.046,.091,.192,.09,{tint:hex("#ebeee9"),lm:6,bevel:.01});
  k.box("lacquer",x,y+.023,z,.065,.192,.05,{tint:hex("#325673"),lm:4,bevel:.011,skip:""});
  k.box("lacquer",x,y+.214,z,.019,.066,.019,{tint:hex("#f1f2eb"),lm:3,bevel:.003});
  k.rect("pic-lit",[x-.029,y+.117,z+.0259],[.058,0,0],[0,.043,0],{lm:.4,noCast:true,pic:R.pic(.058,.043,(g,w,h)=>{
    g.fillStyle="#dcf5dc";g.fillRect(0,0,w,h);g.fillStyle="#204235";g.textBaseline="middle";g.textAlign="center";
    fit(g,"°F",w/2,h/2,.83*w,.77*h,SANS,"700");
  },1400)});
  k.box("lacquer",x,y+.059,z+.026,.019,.021,.007,{tint:hex("#d9e7ea"),lm:3,bevel:.002});
}
