// The short step van at the south kerb. Its serving side faces the square.
import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { airs, SIGNS } from "@/game/real/town/parts";

const green=hex("#30584b"), ivory=hex("#efe1bd"), black=hex("#161b1b"), steel=hex("#a7aaa1");
const glass=hex("#375058"), red=hex("#be3c25"), gold=hex("#e2993d");
const enamel={tint:green,lm:5,skip:"",bevel:.034}, trim={tint:ivory,lm:2,skip:""};
const plate={tint:steel,lm:2,skip:""}, seal={tint:black,lm:2,skip:""};

function disk(k:Kit,x:number,y:number,z:number,r:number,d:number,mat:string,tint:RGB,n=10) {
  const ring=(radius:number,b:number)=>Array.from({length:n+1},(_,i):V3=>{
    const a=2*Math.PI*i/n;
    return [x+radius*Math.cos(a),y+radius*Math.sin(a),z+b];
  });
  k.grid(mat,[ring(r,0),ring(r,d*.858),ring(r*.9,d),ring(0,d)],{lm:2,tint});
}

function wheels(k:Kit) {
  for(const x of [-1.108,1.411]) {
    k.tube("steel",[[x,.309,-.676],[x,.309,.676]],.058,7,seal);
    for(const s of [-1,1]) k.at(x,.31,.565*s,s===1?0:Math.PI,()=>{
      disk(k,0,0,0,.31,.221,"rubber",black,16);
      disk(k,0,0,.215,.176,.025,"trim",ivory,16);
      disk(k,0,0,.238,.126,.038,"chrome",steel,12);
      disk(k,0,0,.275,.047,.01,"steel",green);
      k.tube("steel",Array.from({length:11},(_,i):V3=>{
        const a=i*Math.PI/10;
        return [.358*Math.cos(a),.358*Math.sin(a),.176];
      }),.035,6,{lm:2,tint:green});
    });
  }
}

// A little red lobster cut out of sheet metal.
function lobster(k:Kit,y:number,z:number) {
  const opts={tint:red,lm:2,noCast:true};
  const shape=(path:number[][],side=1)=>k.poly("trim",[0,y,z],[side,0,0],[0,1,0],path as [number,number][],[],{...opts,flip:side<0});
  shape([[0,.19],[.075,.136],[.064,-.09],[.038,-.18],[.105,-.238],[0,-.256],[-.105,-.238],[-.038,-.18],[-.064,-.09],[-.075,.136]]);
  for(const s of [-1,1]) {
    shape([[.06,.051],[.172,-.03],[.23,.046],[.207,.117],[.244,.202],[.279,.128],[.326,.203],[.32,.07],[.262,.019],[.17,-.081],[.06,.008]],s);
    for(let i=0;i<3;i++) k.tube("trim",[[.05*s,y-i*.044,z],[.122*s,y-.062-i*.04,z],[.144*s,y-.104-i*.041,z]],.006,4,opts);
    k.tube("trim",[[.028*s,y+.161,z],[.081*s,y+.22,z],[.174*s,y+.25,z]],.005,4,opts);
  }
}

function cab(k:Kit) {
  k.box("steel",1.451,1.05,0,1.034,1.071,1.509,enamel);
  k.box("steel",1.543,.389,0,1.312,.755,1.512,{...enamel,bevel:.084});
  k.box("steel",1.46,2.073,0,1.132,.125,1.568,{...trim,bevel:.044});
  for(const s of [-1,1]) k.at(1.46,0,.754*s,s>0?0:Math.PI,()=>{
    k.box("rubber",0,1.213,0,.835,.762,.014,{...seal,skip:"n"});
    k.box("gloss",0,1.243,.01,.766,.698,.016,{tint:glass,lm:3,skip:"n"});
    k.tube("chrome",[[.384*s,1.175,0],[.439*s,1.194,.182],[.439*s,1.464,.182]],.012,6,plate);
    k.box("steel",.435*s,1.409,.18,.076,.24,.135,{...seal,bevel:.021});
    k.box("chrome",-.821*s,.268,-.045,.698,.055,.225,plate);
    for(const i of [-1,1]) k.box("steel",(-.821+i*.228)*s,.298,-.136,.055,.097,.083,seal);
    k.box("chrome",-.151*s,1.091,.011,.147,.029,.035,plate);
    for(const i of [-1,1]) k.box("steel",i*.428,1.186,.003,.012,.791,.006,seal);
  });
  k.at(2.199,0,0,Math.PI/2,()=>{
    k.box("rubber",0,1.194,-.225,1.396,.799,.018,seal);
    for(const s of [-1,1]) {
      k.box("gloss",.335*s,1.23,-.212,.64,.725,.018,{tint:glass,lm:3,skip:"n"});
      k.tube("rubber",[[s*.21,1.2,-.198],[s*.31,1.364,-.19],[s*.535,1.428,-.19]],.012,5,seal);
      disk(k,.548*s,.862,0,.12,.038,"chrome",steel,12);
      disk(k,.548*s,.862,.037,.087,.013,"milk",ivory,12);
      disk(k,.553*s,.646,0,.045,.02,"gloss",gold);
    }
    k.box("rubber",0,.58,0,.759,.401,.013,seal);
    for(let i=0;i<7;i++) k.box("chrome",0,.612+.053*i,.015,.762,.017,.024,plate);
    k.box("chrome",0,.303,0,1.588,.16,.152,{...plate,bevel:.024});
  });
}

function hatch(k:Kit) {
  // Fold-up awning. The vendor can reach the counter and stand clear of both stays.
  k.box("chrome",0,1.044,-.678,1.85,.042,.493,{...plate,bevel:.012});
  k.box("steel",0,2.065,-1.092,2.169,.055,.692,{...trim,bevel:.016});
  for(const s of [-1,1]) {
    k.tube("steel",[[s*.919,1.591,-.753],[s*.919,2.075,-1.338]],.012,5,plate);
    k.box("chrome",s*.872,1.079,-.758,.044,.989,.054,plate);
  }
  k.lathe("chrome",.51,1.086,-.637,[[.169,0],[.171,.24],[.183,.253],[.178,.269],[.158,.269],[.144,.203],[0,.203]],14,plate);
  airs(k,"pot",[.51,1.331,-.637],.52);
  for(const [i,tint] of [red,gold,ivory].entries()) {
    const x=-.687+i*.125;
    k.lathe("gloss",x,1.086,-.809,[[.044,0],[.048,.151],[.026,.167],[.018,.199],[.006,.22],[0,.222]],7,{lm:1.5,tint});
  }
  for(const x of [-.26,-.134]) k.lathe("cloth",x,1.086,-.638,[[.04,0],[.053,.168],[.045,.169],[.041,.131],[0,.131]],8,trim);
  k.at(0,0,-1.431,Math.PI,()=>{
    k.box("steel",0,2.067,0,2.169,.307,.041,{...enamel,bevel:.013});
    SIGNS.push({...k.place([0,2.223,.024]),w:2.127,h:.251,text:"Harbor Lobster Rolls",bg:"#244b3e",fg:"#fff1cc",edge:"#d3a762",font:"serif"});
  });
  // Stainless backsplash and a rail of paper cups in the back of the hatch.
  k.box("gloss",0,1.07,-.24,1.658,.958,.035,{lm:5,tint:hex("#e3dbc6"),lift:[1.68,1.58,1.47],skip:"s"});
  // A warm strip under the hood catches the rims and the lip of the pot.
  k.box("chrome",0,2.025,-.452,1.545,.059,.127,plate);
  k.box("milk",0,2.005,-.452,1.483,.023,.084,{lm:1,tint:[1.57,1.24,.81],noCast:true,skip:"t"});
  k.box("chrome",-.41,1.578,-.33,.808,.038,.156,plate);
  for(let i=0;i<5;i++) {
    const x=-.707+.149*i;
    k.lathe("cloth",x,1.616,-.335,[[.041,0],[.052,.128],[.052,.164],[0,.164]],8,trim);
    k.lathe("trim",x,1.651,-.335,[[.046,0],[.05,.042]],8,{lm:1,tint:i%2?red:green,pc:true});
  }
  k.at(-.403,0,-.77,Math.PI,()=>{
    SIGNS.push({...k.place([.903,1.592,.004]),w:.648,h:.826,text:"Rolls",sub:"$18",bg:"#1c322a",fg:"#fff4d7",edge:"#e2c692",font:"serif"});
  });
}

export function lobsterTruck(k:Kit) {
  k.at(33.5,.152,-17.118,0,()=>{
    k.box("steel",.062,.353,0,3.719,.702,1.54,enamel);
    k.box("rubber",.061,.257,0,3.714,.13,1.085,seal);
    k.box("steel",-.404,1.05,.272,2.787,1.072,.996,enamel);
    k.box("steel",-1.324,1.05,-.494,.947,1.07,.552,enamel);
    k.box("steel",.935,1.05,-.494,.17,1.07,.552,enamel);
    k.box("steel",-.403,2.083,0,2.788,.414,1.54,enamel);
    k.box("steel",-.412,2.48,0,2.858,.139,1.616,{...trim,bevel:.051});
    k.box("chrome",-.556,2.619,0,.582,.165,.556,{...plate,bevel:.035});
    for(const s of [-1,1]) {
      k.box("steel",.055,.865,.77*s,3.624,.058,.013,trim);
      k.box("steel",.055,.956,.77*s,3.624,.011,.013,trim);
    }
    wheels(k);
    cab(k);
    k.with({lift:[1.34,1.29,1.19]},()=>hatch(k));
    SIGNS.push({...k.place([-.406,1.607,.775]),text:"Harbor",sub:"Lobster Rolls",bg:"#eee0bb",fg:"#285044",edge:"#d9ad64",w:2.232,h:.953,font:"serif"});
    k.at(-1.798,0,0,-Math.PI/2,()=>{
      k.box("chrome",0,.286,0,1.57,.14,.132,{...plate,bevel:.023});
      for(const s of [-1,1]) {
        disk(k,.617*s,.587,0,.065,.028,"gloss",red);
        disk(k,.617*s,.731,0,.049,.028,"gloss",gold);
        for(const y of [1.223,2.042]) k.box("steel",s*.695,y,.008,.113,.083,.045,plate);
      }
      k.box("steel",0,1.077,.002,1.312,1.293,.038,{...trim,bevel:.017});
      k.box("chrome",0,.553,0,.369,.194,.036,plate);
      SIGNS.push({...k.place([0,.65,.021]),w:.354,h:.177,text:"MH 082",bg:"#eee7d6",fg:"#214931",edge:"#e5dabc"});
      k.box("chrome",0,.946,.01,.222,.036,.038,plate);
      lobster(k,2.053,.026);
      SIGNS.push({...k.place([0,1.433,.026]),w:1.25,h:.626,text:"Harbor",sub:"Lobster Rolls",bg:"#eee0bb",fg:"#254739",edge:"#d0a569",font:"serif"});
    });
  });
}
