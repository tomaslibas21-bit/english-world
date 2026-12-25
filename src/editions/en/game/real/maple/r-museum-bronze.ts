// A lobsterman in oilskins looking out over the bar. All coordinates here are on the granite base.
import { type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type RGB } from "@/game/real/rooms/set";
import { soft } from "@/game/real/rooms/shapes";

import { SURFACES } from "@/game/real/surfaces";
import { MORE } from "@/game/real/more";

// The foundry left pits in the casting. Wax has worn off the highest spots.
SURFACES.harborBronze = { s:.71,d:.0024,glsl:`
  float a=fbm(p*5.,5.,4), b=fbm(p*23.,23.,4), c=vn(p*161.,161.);
  float pits=smoothstep(.76,.92,c)*smoothstep(.48,.71,b);
  float patina=smoothstep(.53,.71,a*.56+b*.31+c*.13);
  col=mix(vec3(.75,.72,.69)+a*.28+b*.13+c*.16,vec3(.43,.88,.84),patina*.95)-pits*.14;
  h=.38+.25*b+.17*c-.21*pits; r=.37+.21*a+.3*patina;` };
MORE.harborBronze={surf:"harborBronze",special:"in",metal:.86,env:1.04,rough:.91};

const P=Math.PI, coat=hex("#846f57"), high=hex("#b59a74"), dark=hex("#554b3b"), green=hex("#746850");
type Ring = [number,number,number,number,number];

export function keeper(k:Kit) {
  function cast(x:number,y:number,z:number,w:number,h:number,d:number,t:RGB=coat,e=.8) {
    soft(k,"harborBronze",x,y,z,w,h,d,{tint:t,lm:8,e,seg:12,rows:6});
  }
  function ridge(r:number,p:V3[],t:RGB=high) {
    if(r<.03){k.tube("harborBronze",p,r,7,{tint:t,lm:5});return;}
    // Turn the ends of the sleeves under, so the casting closes around the wrist.
    function end(a:V3,b:V3):V3 {return [a[0]+(a[0]-b[0])*.065,a[1]+(a[1]-b[1])*.065,a[2]+(a[2]-b[2])*.065];}
    const m=p.length-1;
    k.tube("harborBronze",[end(p[0],p[1]),...p,end(p[m],p[m-1])],u=>u===0||u===1?0:r,12,{tint:t,lm:6});
  }
  // Sections from the soles up. Let folds twist a little between sections.
  function skin(t:RGB, rows:Ring[], wrinkle=.045,n=18) {
    k.grid("harborBronze",rows.map(([y,x,z,w,d],i)=>Array.from({length:n+1},(_,j):V3=>{
      const a=j*2*P/n, q=1+wrinkle*(Math.sin(a*7+i*.28)+.7*Math.cos(a*3-i*.36));
      const dy=i===0||i===rows.length-1?0:wrinkle*.22*Math.cos(3*a+i*.5);
      return [x+Math.sin(a)*w*q,y+dy,z+Math.cos(a)*d*q];
    })),{tint:t,lm:11});
  }
  k.box("marble",0,0,0,1.22,.19,.77,{tint:hex("#695746"),lm:10,bevel:.025});
  k.box("harborBronze",0,.19,0,1.18,.018,.73,{tint:dark,lm:7});
  k.at(0,.208,0,0,()=>{
    for(const s of [-1,1]){
      const x=.225*s,z=s<0?.065:-.11,b=x*.87;
      k.at(x,0,z,s*.3,()=>{
        cast(0,0,.068,.216,.054,.395,dark,.31);
        cast(0,.034,.084,.202,.123,.36,coat,.67);
        skin(coat,[[.052,0,.048,.101,.142],[.132,0,.046,.09,.13],[.176,0,.004,.094,.084],[.211,0,0,.084,.095],[.28,0,0,.094,.088],[.378,0,0,.11,.105],[.397,0,0,.122,.115],[.45,0,0,.12,.11],[.451,0,0,.078,.084]]);
        ridge(.008,[[-.072,.132,.115],[0,.15,.152],[.069,.132,.118]]);
        ridge(.009,[[-.085,.383,.064],[0,.378,.113],[.088,.384,.073]]);
      });
      const knee=s<0?.108:-.026;
      skin(mul(coat,1.03),[[.37,x,z,.077,.081],[.45,x,z,.1,.104],[.482,x,z,.139,.135],[.51,x,z,.111,.117],
        [.554,b,knee,.14,.132],[.59,b,knee,.112,.128],[.64,b,knee,.125,.141],[.72,b,knee,.127,.146],
        [.815,b,.018,.145,.164],[.994,s*.14,-.024,.158,.172],[1.14,s*.137,-.031,.15,.173]],.077,22);
      ridge(.011,[[b+s*.095,.537,knee+.082],[b,.58,knee+.128],[b-s*.069,.612,knee+.099]],coat);
      ridge(.009,[[b+s*.105,.714,knee+.08],[b,.826,.182],[s*.159,.952,.158]],high);
    }
    skin(coat,[[1.015,0,-.013,.228,.136],[1.018,0,-.021,.319,.208],[1.046,0,-.018,.33,.223],[1.144,0,-.014,.303,.205],
      [1.209,0,-.021,.27,.189],[1.24,0,-.016,.26,.18],[1.273,0,-.024,.288,.202],[1.36,-.01,-.025,.283,.187],
      [1.57,-.012,-.019,.314,.208],[1.724,-.018,-.015,.337,.191],[1.82,-.027,-.03,.319,.16],[1.897,-.04,-.024,.156,.121],[1.9,-.04,-.009,0,0]],.056,32);
    skin(dark,[[1.172,0,-.018,.278,.204],[1.246,0,-.021,.279,.202]],.03,26);
    k.box("harborBronze",0,1.164,.183,.105,.092,.03,{tint:high,lm:7,bevel:.01});
    k.box("harborBronze",0,1.183,.198,.067,.053,.007,{tint:dark,lm:4});
    ridge(.011,[[.057,1.043,.206],[.039,1.14,.186],[.035,1.26,.18],[.038,1.53,.189],[.021,1.718,.171]],high);
    for(const y of [1.108,1.32,1.446,1.59])cast(.004,y,.184,.038,.038,.028,high);
    for(const s of [-1,1]){
      ridge(.018,[[s*.116,1.116,.185],[s*.24,1.18,.121]],dark);
      ridge(.012,[[s*.125,1.135,.19],[s*.24,1.201,.119]]);
      ridge(.013,[[s*.282,1.336,.04],[s*.217,1.35,.116],[s*.145,1.285,.148]],coat);
      ridge(.014,[[s*.19,1.78,.114],[s*.27,1.827,-.002],[s*.204,1.799,-.151]],coat);
    }
    for(const s of [-1,1]){
      ridge(.008,[[s*.064,1.08,.198],[s*.159,1.058,.173],[s*.295,1.055,.084]],high);
      ridge(.011,[[s*.064,1.48,.167],[s*.139,1.525,.157],[s*.202,1.599,.125]],coat);
      ridge(.01,[[s*.243,1.598,.127],[s*.264,1.654,.092],[s*.307,1.72,.078]],coat);
    }
    // Arms bend across the coat. The right fist holds four loops of pot warp.
    skin(coat,[[1.265,.332,.164,.081,.082],[1.313,.359,.116,.108,.107],[1.39,.385,.048,.12,.126],[1.44,.377,.02,.094,.098],[1.476,.38,.015,.129,.117],[1.56,.369,-.017,.11,.128],[1.7,.314,-.032,.121,.121],[1.801,.273,-.041,.103,.086],[1.835,.219,-.046,.044,.058]],.076);
    ridge(.088,[[.35,1.316,.15],[.321,1.251,.194],[.266,1.176,.231]],coat);
    ridge(.098,[[.305,1.239,.2],[.273,1.194,.229]],green);
    cast(.244,1.008,.243,.148,.223,.126,coat,.68);
    cast(.27,1.137,.234,.149,.124,.147,dark);
    skin(coat,[[1.307,-.356,.092,.045,.054],[1.339,-.377,.08,.105,.109],[1.409,-.387,.063,.133,.123],[1.456,-.386,.018,.101,.113],[1.498,-.379,.014,.128,.116],[1.562,-.364,.002,.112,.119],[1.724,-.321,-.014,.132,.126],[1.799,-.282,-.018,.108,.092],[1.85,-.216,-.02,.067,.062]],.073);
    cast(-.38,1.31,.117,.211,.211,.248,coat);
    ridge(.11,[[-.39,1.415,.093],[-.377,1.44,.179],[-.292,1.502,.256],[-.235,1.526,.268]],coat);
    ridge(.111,[[-.302,1.498,.244],[-.254,1.53,.26]],green);
    cast(-.254,1.425,.26,.158,.205,.211,green);
    cast(-.163,1.454,.262,.204,.175,.176,coat);
    for(let i=0;i<4;i++){
      cast(-.14,1.461+i*.038,.32,.117,.044,.068,high);
      cast(.193+i*.031,1.009+i*.012,.292,.034,.119,.047,coat);
    }
    ridge(.033,[[-.195,1.592,.281],[-.153,1.637,.298],[-.076,1.609,.306]],coat);
    ridge(.032,[[.203,1.161,.241],[.158,1.119,.271],[.147,1.069,.293]],high);
    for(let i=0;i<4;i++){
      const loop=Array.from({length:37},(_,j):V3=>{
        const a=P*2*j/36;
        return [-.144-(1-Math.cos(a))*.086+Math.sin(a)*(.111+i*.012),1.546-(1-Math.cos(a))*(.354+i*.036),.317-i*.022-.095*Math.sin(a)+.082*(1-Math.cos(a))];
      });
      ridge(.015,loop,mul(high,1-i*.093));
    }
    ridge(.019,[[-.13,1.566,.284],[-.104,1.378,.268],[.036,1.166,.259],[.239,1.082,.27],[.324,1.016,.244],[.36,.91,.168],[.366,.78,.105],[.375,.735,.108]],high);

    for(let i=0;i<5;i++){
      const r=.084+i*.007;
      ridge(.012,[[-.032-r,1.81+i*.019,.062],[-.03,1.788+i*.022,.119],[r-.031,1.826+i*.016,.049]],i===2?high:green);
    }
    // High collar, head turned a little to the light and a windblown brim.
    cast(-.033,1.794,0,.233,.267,.218,dark);
    for(const s of [-1,1]){
      ridge(.046,[[-.036,1.606,.17],[s*.155-.031,1.808,.127],[s*.137-.032,1.934,-.025],[-.04,1.939,-.129]],coat);
      ridge(.018,[[-.033,1.634,.205],[s*.174-.029,1.796,.171],[s*.179-.033,1.915,.017]],high);
    }
    k.at(-.035,1.884,.036,.57,()=>{
      skin(coat,[[.038,0,.061,.063,.069],[.082,0,.021,.111,.121],[.134,0,.01,.124,.144],[.181,0,-.002,.135,.148],[.221,0,-.013,.129,.134],[.28,0,-.023,.139,.143],[.363,0,-.033,.132,.143],[.41,0,-.021,.04,.063]],.016,24);
      cast(0,-.008,.117,.153,.136,.122,dark);
      for(let j=-4;j<=4;j++)ridge(.012,[[.018*j,.079,.164-.0016*j*j],[.014*j,.032,.17-.0019*j*j],[.01*j,.001,.141-.0012*j*j]],j%2?coat:dark);
      for(const s of [-1,1]){
        cast(.129*s,.111,-.026,.047,.093,.062,coat);
        cast(.066*s,.195,.111,.07,.029,.03,dark);
        cast(.059*s,.203,.127,.04,.012,.014,high);
        ridge(.017,[[s*.012,.216,.135],[s*.064,.237,.117],[s*.105,.225,.083]],high);
        ridge(.019,[[0,.106,.165],[s*.05,.094,.157],[s*.089,.071,.11]],high);
        ridge(.023,[[s*.109,.151,.07],[s*.101,.074,.071],[s*.055,.034,.116]],dark);
      }
      ridge(.022,[[0,.228,.125],[0,.149,.174],[0,.14,.15]],high);
      ridge(.008,[[-.038,.075,.165],[0,.071,.177],[.039,.078,.166]],coat);
      const brim=(rad:number,side:number)=>Array.from({length:33},(_,j):V3=>{
        const a=P*j/16;
        return [rad*Math.sin(a),.285+.49*(rad-.126)*Math.cos(a)+.008*side+.012*Math.sin(a*3),rad*Math.cos(a)-.028];
      });
      for(const side of [-1,1])k.grid("harborBronze",(side<0?[.126,.21,.252]:[.252,.21,.126]).map(rad=>brim(rad,side)),{tint:side<0?dark:coat,lm:9});
      k.grid("harborBronze",[brim(.252,-1),brim(.252,1)],{tint:high,lm:6});
      k.lathe("harborBronze",0,.257,-.025,[[.142,.022],[.17,.064],[.142,.166],[.1,.19],[0,.195]],24,{tint:coat,lm:9});
      k.lathe("harborBronze",0,.314,-.025,[[.176,0],[.168,.021]],24,{tint:high,lm:5});
    });
    // Wooden slats of a half-round trap, cast with the boots.
    k.at(-.425,0,-.064,-.09,()=>{
      k.box("harborBronze",0,0,0,.303,.032,.471,{tint:green,lm:5});
      const trap=(a:number,z:number):V3=>[.145*Math.cos(a),.206*Math.sin(a)+.034,z];
      for(const z of [-.222,0,.222])ridge(.014,Array.from({length:13},(_,i)=>trap(i*P/12,z)),dark);
      for(let i=0;i<10;i++)ridge(.011,[trap(i*P/9,-.232),trap(i*P/9,.232)],coat);
      for(let i=-3;i<=3;i++)ridge(.006,[[.034*i,.031,.221],[.034*i,.228-i*i*.006,.221]],coat);
    });
  });
}
