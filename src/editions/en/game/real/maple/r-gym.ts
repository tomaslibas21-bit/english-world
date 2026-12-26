// The painted boards in the mill, the desk and the equipment along the windows.
import { rng, type V3 } from "@/game/real/kit";
import { hex, mul, type RGB, type RoomSet, type Draw } from "@/game/real/rooms/set";
import { fit, plaque, SERIF, SANS } from "@/game/real/rooms/letters";
import { label, labels } from "@/game/real/rooms/goods";
import { framed, shelf } from "@/game/real/rooms/furniture";
import { hanging } from "@/game/real/rooms/store";
import { board as tubeFrame, soft, turned } from "@/game/real/rooms/shapes";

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
export const rates = board("Membership",["Open daily   5 a.m. – 11 p.m.","Monthly membership|$35","Day pass|$10","No sign-up fee • Cancel anytime","First session with a trainer free","Free parking & Wi-Fi"]);
const pay = plaque("Payment\nCash • Card • Phone",navy,ivory,{font:SERIF,border:null,size:.49,sub:.191,worn:0});

export const application:Draw = (g,w,h)=>{
  g.fillStyle="#fffaf0"; g.fillRect(0,0,w,h);
  g.fillStyle=navy; g.fillRect(0,0,w,h*.16);
  g.textAlign="center"; g.textBaseline="middle"; g.fillStyle=ivory;
  fit(g,"Harbor Fitness",w/2,h*.084,w*.84,h*.09,SERIF,"700");
  g.fillStyle=navy;
  fit(g,"MEMBERSHIP FORM",w/2,h*.236,w*.84,h*.05,SANS,"800");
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
    g.fillStyle=ivory; fit(g,s,x,y,w*.222,h*.278,SANS,"800");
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
    k.box("lacquer",16.33,1.277,.338,.658,.189,.008,{tint:iron,lm:4,skip:""});
    k.at(0,0,.331,0,()=>sign(16.33,1.37,.632,.149,enamel("Free towels"),660));
  });
  // Center the calls on the mat so the last column fits on a tall phone.
  R.wall("back",()=>sign(3.6,3.748,5.86,.636,drills,337));
  R.wall("right",()=>sign(6,3.41,4.2,.51,enamel("Boxing   •   Weights   •   Cardio   •   Yoga")));
  hanging(R,6.4,2.45,4.35,2.3,.46,enamel("Front desk"),{ frame:ink,px:420 });
}


// The day bands and the small card reader face the customer.
export function welcome(R:RoomSet,T:number){
  const k=R.k;
  const price = R.pic(.416,.414,rates,1120);
  k.at(5.151,T,4.59,-.18,()=>{
    k.box("oak",0,0,0,.444,.027,.097,{tint:wood,lm:8,bevel:.005});
    k.box("lacquer",0,.027,0,.43,.423,.013,{tint:iron,lm:8,skip:"b"});
    for(const s of [-1,1]) k.rect("pic",[-.208*s,.031,.0073*s],[.416*s,0,0],[0,.414,0],{pic:price,lm:12});
  });
  // The till faces the clerk. The receipt and reader face the next person in line.
  k.rect("pic-lit",[6.958,T+.0231,4.22],[.064,0,0],[0,0,-.04],{
    pic:R.pic(.064,.04,plaque("Tap here","#194646","#fafaf2",{font:SANS,border:null,size:.412,worn:0}),2100),
    tint:[.68,.74,.77],noCast:true,lm:.4
  });
  const receipt:Draw=(g,w,h)=>{
    g.fillStyle="#fffdf3"; g.fillRect(0,0,w,h);
    g.fillStyle=navy; g.textBaseline="middle"; g.textAlign="center";
    fit(g,"Harbor Fitness",.5*w,.19*h,.897*w,h*.214,SERIF,"700");
    g.fillRect(w*.08,h*.34,w*.84,h*.014);
    fit(g,"Day pass   $10.00",.5*w,.517*h,.87*w,h*.191,SANS,"700");
    fit(g,"Thank you!",.5*w,.808*h,.816*w,h*.182,SANS,"700");
  };
  k.rect("pic",[6.442,T+.12,4.1566],[.076,0,0],[0,.047,0],{pic:R.pic(.076,.047,receipt,2320),lm:8,noCast:true});
  k.at(6.75,T,4.2,P,()=>{
    k.rect("pic-lit",[-.12,.102,.052],[.24,0,0],[0,.153,-.094],{pic:R.pic(.24,.18,pay,1100),lm:.4,tint:[.72,.74,.78],noCast:true});
  });
  // The small stack of membership cards and the blank paper bands.
  const card:Draw = (g,w,h)=>{
    g.fillStyle=navy; g.fillRect(0,0,w,h); g.textBaseline="middle"; g.textAlign="center"; g.fillStyle=ivory;
    fit(g,"Harbor Fitness",.5*w,.24*h,.92*w,.25*h,SERIF,"700");
    fit(g,"MEMBERSHIP CARD",.5*w,.5*h,.92*w,.147*h,SANS,"800");
    g.fillRect(w*.08,h*.64,w*.84,h*.27);
    g.fillStyle=navy; for(let i=0;i<34;i++) g.fillRect(w*(.109+i*.023),h*.66,w*(i%3 ? .007:.014),h*.23);
  };
  k.at(6.67,T,4.51,.155,()=>{
    k.box("linen",0,0,0,.097,.022,.063,{tint:ink,lm:6,bevel:.002});
    k.rect("pic",[-.048,.0225,.031],[.096,0,0],[0,0,-.062],{pic:R.pic(.096,.062,card,2048),lm:8});
    for (let i=0;i<2;i++) {
      const t=hex(i ? "#e1a533":"#ba5034"), z=-.079;
      k.lathe("linen",-.031+i*.062,0,z,[[.027,0],[.029,.006],[.029,.022],[.027,.023],[.026,.022],[.026,0]],18,{tint:t,lm:4});
    }
  });
  // Padlocks for sale.
  for(let i=0;i<3;i++){
    const x=6.985+i*.078;
    k.box("brass",x,T,4.416,.062,.063,.029,{tint:hex(["#a85440","#deae61","#729397"][i]),lm:5,bevel:.004});
    k.tube("chrome",[[x-.02,T+.063,4.416],[x-.02,T+.095,4.416],[x-.014,T+.108,4.416],[x,T+.112,4.416],[x+.014,T+.108,4.416],[x+.02,T+.095,4.416],[x+.02,T+.063,4.416]],.005,7,{tint:silver,lm:2});
    k.box("lacquer",x,T+.023,4.431,.007,.018,.002,{tint:iron,lm:2,skip:"n"});
  }
  R.wall("front",()=>{
    // The scanner clamps to the hinge stile. The open door is behind it.
    k.box("steel",11.257,1.195,.106,.099,.238,.082,{tint:iron,lm:5,skip:"n"});
    k.box("rubber",11.257,1.176,.17,.216,.279,.05,{tint:iron,lm:6,bevel:.009,skip:"n"});
    k.rect("pic-lit",[11.167,1.277,.196],[.18,0,0],[0,.15,0],{pic:R.pic(.18,.15,plaque("Scan\nmember card",navy,ivory,{font:SERIF,border:null,size:.49,sub:.195,worn:0}),1170),tint:[.72,.8,.82],lm:.4,noCast:true});
    k.box("glow",11.257,1.22,.196,.157,.007,.002,{tint:[.38,.8,.39],lm:.4,noCast:true});
  });
}


// The same decal stays on the housing even when both machines work.
const service:Draw=(g,w,h)=>{
  g.fillStyle=ivory; g.fillRect(0,0,w,h); g.textAlign="center"; g.textBaseline="middle";
  g.fillStyle=red; g.fillRect(0,0,w,.49*h);
  g.fillStyle="#fff6de"; fit(g,"OUT OF",w*.5,h*.145,w*.88,h*.196,SANS,"900");
  fit(g,"ORDER?",w*.5,h*.352,w*.896,h*.19,SANS,"900");
  g.fillStyle=navy;
  fit(g,"Please tell",w*.5,h*.638,w*.9,h*.144,SANS,"800");
  fit(g,"the front desk",w*.5,h*.837,w*.922,h*.144,SANS,"800");
};

// Both stations have a folding footplate and high handles. One can switch to arms without changing seats.
function press(R:RoomSet,z:number,used:boolean){
  const k=R.k, frame={tint:iron,lm:6}, C={tint:silver,lm:5}, pad=used ? leather:ink;
  const sets = R.pic(.58,.226,(g,w,h)=>{
    g.fillStyle=navy; g.fillRect(0,0,w,h); g.textAlign="center"; g.textBaseline="middle";
    g.fillStyle=ivory; fit(g,"Leg press  /  Chest press",w*.5,h*.222,w*.95,h*.208,SANS,"800");
    g.fillStyle=straw; fit(g,"50 lb    •    3 sets of 10 reps",w*.5,h*.536,w*.93,h*.189,SANS,"800");
    g.fillStyle=ivory; fit(g,"Rest 1 minute between sets",w*.5,h*.828,w*.89,h*.144,SANS,"700");
  },812,"press");
  const plate = R.pic(.236,.686,(g,w,h)=>{
    g.fillStyle="#202428"; g.fillRect(0,0,w,h); g.textBaseline="middle";
    for(let i=0;i<10;i++){
      const y=h*i/10;
      g.fillStyle="#455057";g.fillRect(0,y,w,h*.009);
      g.fillStyle="#0d1315";g.fillRect(0,y+h*.09,w,h*.01);
      g.fillStyle=i===4?straw:ivory; g.textAlign="left";
      fit(g,(i+1)*10+" lb",.11*w,y+h*.05,.48*w,h*.055,SANS,"800");
      g.fillStyle="#121419";g.beginPath(); g.arc(.736*w,y+h*.05,w*.06,0,P*2); g.fill();
    }
  },680,"press-lb");
  k.at(-9.01,0,z,P/2,()=>{
    k.box("rubber",0,0,.008,1.276,.014,1.782,{tint:iron,lm:7,skip:"b"});
    for(const a of [-.655,.72]) k.box("steel",0,.014,a,.836,.071,.089,{...frame,skip:"b"});
    k.box("steel",0,.085,.03,.127,.1,1.46,frame);
    k.box("steel",0,.185,-.214,.11,.292,.11,C);
    k.box("steel",0,.46,-.26,.28,.036,.33,frame);
    k.box("steel",0,.014,-.674,.4,1.76,.215,{...frame,bevel:.025});
    for(const s of [-1,1]){
      k.rect("pic",[s*.201,1.021,-.674+s*.075],[0,0,-s*.15],[0,.197,0],{pic:R.pic(.15,.197,service,920,"service"),lm:6,noCast:true});
      k.box("chrome",s*.168,.122,-.539,.025,1.45,.052,C);
      k.box("steel",s*.26,.085,.08,.056,.076,1.342,C);
    }
    k.box("rubber",0,.117,-.488,.245,.701,.137,frame);
    k.rect("pic",[-.118,.125,-.418],[.236,0,0],[0,.686,0],{pic:plate,lm:6});
    k.tube("lacquer",[[.056,.502,-.418],[.056,.502,-.392],[.117,.502,-.392]],.011,8,{tint:hex("#faaf3b"),lm:3});
    k.box("lacquer",0,1.464,-.54,.616,.258,.081,{...frame,bevel:.017});
    k.rect("pic",[-.29,1.48,-.498],[.58,0,0],[0,.226,0],{pic:sets,lm:7});
    k.tube("steel",[[0,.54,-.307],[0,1.28,-.401]],.035,8,frame);
    // A slight slope under the shoulders.
    k.box("leather",0,.496,-.104,.46,.085,.47,{tint:pad,lm:9,bevel:.025});
    tubeFrame(k,"leather",[[0,.586,-.301],[0,.909,-.338],[0,1.262,-.381]],[1,0,0],.366,.089,{tint:pad,lm:8});
    turned(k,"steel",[-.441,1.39,-.64],[.441,1.39,-.64],[[0,0],[.039,0],[.039,1],[0,1]],12,frame);
    for(const s of [-1,1]){
      const x=s*.375;
      k.tube("steel",[[x,1.39,-.64],[x,1.32,-.33],[x,.885,-.038],[x,.885,.111],[s*.27,.885,.111]],.03,8,frame);
      k.tube("rubber",[[s*.27,.856,.111],[s*.27,1.077,.111]],.023,10,{tint:mul(iron,.54),lm:6});
      k.lathe("chrome",s*.27,1.077,.111,[[.024,0],[.024,.009],[.021,.012],[0,.012]],12,C);
      k.tube("steel",[[s*.203,.125,.72],[s*.203,.494,.548]],.041,8,frame);
      turned(k,"chrome",[s*.309,.125,.72],[s*.197,.125,.72],[[.001,0],[.043,0],[.043,1],[.001,1]],10,C);
    }
    k.box("steel",0,.286,.552,.668,.389,.072,{...frame,bevel:.011});
    for(const s of [-1,1]){
      k.box("rubber",s*.16,.306,.51,.245,.329,.024,{tint:mul(iron,.5),lm:7});
      for(let j=0;j<7;j++) k.box("rubber",s*.16,.324+j*.047,.495,.212,.011,.007,{tint:iron,lm:2,skip:"s"});
    }
    // Brass pivot covers, collars and stops.
    for(const s of [-1,1]){
      const x=s*.375;
      turned(k,"brass",[s*.439,1.39,-.64],[s*.462,1.39,-.64],[[.038,0],[.035,.804],[.028,1],[0,1]],12,{tint:wood,lm:3});
      k.tube("brass",[[x,.972,-.097],[x,.984,-.106]],.031,9,{tint:wood,lm:4});
      k.box("rubber",s*.26,.161,.72,.07,.043,.043,{tint:iron,lm:4,bevel:.006});
    }
    if(used){
      k.box("wool",-.095,.581,-.05,.178,.044,.32,{tint:hex("#ebe5d6"),lm:7,bevel:.015});
      k.lathe("gloss",.1,.581,.04,[[0,0],[.045,0],[.047,.015],[.047,.18],[.03,.208],[.022,.215],[.022,.233],[0,.233]],14,{tint:ink,lm:6});
      k.lathe("steel",.1,.814,.04,[[.022,0],[.023,.022],[0,.022]],10,C);
    }
  });
  R.solids.push([-9.91,z-.62,-8.12,z+.62]);
  R.tall.push([-9.85,z-.37,-9.41,z+.37,1.78]);
}


// Flywheels in black enamel casings, silver cranks and a little brass on the hubs.
function cycle(R:RoomSet,x:number,long:boolean){
  const k=R.k, dark={tint:iron,lm:6}, C={tint:silver,lm:4}, w=long?.766:.51, z=long?.522:-.306;
  const wheel=(cx:number,y:number,cz:number,r:number,deep:number,t:RGB)=>{
    turned(k,"lacquer",[cx-deep/2,y,cz],[cx+deep/2,y,cz],[[0,0],[r*.9,0],[r,.12],[r,.88],[r*.9,1],[0,1]],20,{tint:t,lm:7});
  };
  const path=(p:V3[],d=.03)=>tubeFrame(k,"steel",p,[1,0,0],d*2,d*1.6,dark);
  k.at(x,.0045,-4.92,0,()=>{
    for(const s of [-1,1]){
      k.box("steel",0,.017,w*s,.633,.06,.062,dark);
      for(const e of [-1,1]) k.box("rubber",e*.297,0,w*s,.077,.081,.09,{...dark,bevel:.01,skip:"b"});
    }
    path([[0,.067,-w],[0,.067,w]],.045);
    const y=long?.43:.357;
    wheel(0,y,z,long?.296:.245,.147,iron);
    for(const s of [-1,1]){
      wheel(s*.078,y,z,long?.197:.196,.014,long?ink:leather);
      wheel(s*.088,y,z,.067,.013,silver);
      path([[s*.105,.078,z+.026],[s*.105,y,z]],.022);
    }
    if(long){
      path([[0,.087,-.68],[0,.25,-.68],[0,1.07,-.405],[0,1.36,-.448]],.04);
      turned(k,"chrome",[-.354,1.055,-.41],[.354,1.055,-.41],[[0,0],[.035,0],[.035,1],[0,1]],12,C);
      for(const s of [-1,1]){
        const X=s*.296, yr=y+s*.126, yf=.275+s*.08, a=-.453+s*.067;
        // The pivot travels across the axle. Its beam is flat in the same plane as the wheel.
        tubeFrame(k,"steel",[[s*.108,y,z],[s*.167,yr,z],[X,yr,z]],[0,0,1],.046,.043,dark);
        path([[X,yr,z],[X,yf+.01,.115],[X,yf+.01,a]],.028);
        k.box("rubber",X,yf+.031,-.102,.171,.042,.426,{...dark,bevel:.011,skip:""});
        for(let i=0;i<6;i++) k.box("rubber",X,yf+.073,.049-i*.056,.139,.005,.014,{tint:mul(iron,.54),lm:2});
        // Stops for the toes, and the two axle nuts.
        k.box("rubber",X,yf+.073,-.282,.146,.028,.033,{tint:ink,lm:3,bevel:.005});
        for (const [cy,cz] of [[yr,z],[yf+.01,a]]) turned(k,"brass",[X+s*.017,cy,cz],[X+s*.04,cy,cz],[[.022,0],[.022,.8],[.018,1],[0,1]],8,{tint:wood,lm:4});
        k.tube("steel",[[X,yf,a],[X,1.055,-.41],[X,1.282,-.44],[X,1.44,-.36-s*.043]],.022,10,dark);
        k.tube("rubber",[[X,1.338,-.418],[X,1.438,-.36-s*.043],[X,1.611,-.33-s*.053],[X,1.615,-.33-s*.053]],t=>t===1?.0001:.029,10,{tint:ink,lm:6});
      }
    } else {
      path([[0,.085,.444],[0,.291,.052],[0,.798,.227]],.043);
      path([[0,.291,.052],[0,.73,-.348],[0,1.115,-.24]],.04);
      path([[0,.714,-.342],[0,.673,.155]],.035);
      k.tube("chrome",[[0,.736,.203],[0,.951,.249]],.028,9,C);
      soft(k,"leather",0,.928,.274,.249,.075,.216,{tint:iron,lm:6,e:.65,seg:13,rows:5});
      k.box("leather",0,.94,.131,.098,.056,.152,{...dark,bevel:.02});
      wheel(0,.29,.052,.109,.213,iron);
      k.tube("rubber",[[-.251,1.103,-.24],[.251,1.103,-.24]],.026,9,dark);
      for(const s of [-1,1]){
        const ys=.291+s*.147;
        k.tube("chrome",[[s*.108,.291,.052],[s*.146,.291,.052],[s*.146,ys,.073],[s*.206,ys,.073]],.016,8,C);
        k.box("rubber",s*.206,ys-.018,.073,.136,.036,.105,{...dark,bevel:.007});
        k.tube("rubber",[[s*.249,1.103,-.24],[s*.248,1.121,-.159],[s*.205,1.208,-.451],[s*.128,1.251,-.508],[s*.125,1.251,-.509]],t=>t===1?.0001:.025,10,dark);
      }
      k.tube("steel",[[0,1.1,-.242],[0,1.221,-.434]],.026,9,dark);
    }
    const Y=long?1.328:1.209, Z=long?-.45:-.415;
    k.box("lacquer",0,Y,Z,.28,.189,.072,{...dark,bevel:.014});
    k.rect("pic-lit",[-.124,Y+.02,Z+.037],[.248,0,0],[0,.149,0],{pic:R.pic(.248,.149,plaque(long ? "Elliptical\n5 MIN  •  WARM UP":"Bike\n5 MIN  •  WARM UP",navy,ivory,{font:SERIF,border:null,size:.454,sub:.165,worn:0}),890),tint:[.68,.74,.77],noCast:true,lm:.4});
  });
  R.solids.push([x-.37,-5-w,x+.37,-4.84+w]);
  R.tall.push([x-.33,-5.56,x+.33,-5.02,long?1.62:1.41]);
}

export function stations(R:RoomSet){
  cycle(R,-4.18,false); cycle(R,-2.94,true);
  press(R,-.91,true); press(R,-2.62,false);
}


// Paint directly on the four folds of the skirt. The lettering follows the cloth even on phones.
export function apron(R:RoomSet,from:number){
  const skirt = (front:boolean) => R.pic(3.6,.38,(g,w,h)=>{
    const r=rng(784);
    g.fillStyle="#152740"; g.fillRect(0,0,w,h);
    g.fillStyle=ivory; g.textAlign="center"; g.textBaseline="middle";
    // The boxers sit to the left of the steps. Leave their side clear.
    fit(g,"Harbor Fitness",w*(front?.616:.5),.471*h,w*(front?.328:.687),h*(front?.504:.612),SERIF,"700");
    for (let i=0;i<4600;i++){
      g.fillStyle = i%2 ? "rgba(241,223,195,.081)":"rgba(5,16,20,.103)";
      g.fillRect(w*r(),h*r(),w*(.001+r()*.004),h*(.002+r()*.013));
    }
    const a=g.createLinearGradient(0,0,0,h);
    a.addColorStop(0,"#ffffff2e");a.addColorStop(.14,"#ffffff00");a.addColorStop(.76,"#00000000");a.addColorStop(1,"#00000053");
    g.fillStyle=a;g.fillRect(0,0,w,h);
    for(const j of [.056,.949]){
      g.strokeStyle="#bcb3a283"; g.lineWidth=h*.005; g.setLineDash([h*.02,h*.015]);
      g.beginPath(); g.moveTo(0,h*j);g.lineTo(w,h*j); g.stroke();
      for(let i=0;i<15;i++){
        const x=(i+.5)*w/15;
        g.fillStyle="#a89878";g.beginPath();g.arc(x,h*j,.021*h,0,2*P);g.fill();
        g.fillStyle="#181917";g.beginPath();g.arc(x,h*(j+.004),.012*h,0,2*P);g.fill();
      }
    }
  },front?410:335);
  const a=skirt(true), b=skirt(false);
  for(const p of R.k.pieces.slice(from)){
    if (p.mat!=="leather" || p.w<3) continue;
    const pic=p.nor[2]>.9 ? a : b, [u,v,U,V]=pic;
    p.mat="pic"; p.o={...p.o,tint:[1,1,1],pic};
    p.uv=p.st.map((s,i)=>i%2 ? v+(V-v)*s : u+(U-u)*s);
  }
}

// A decal above the racking holes. The bar is unloaded for a first session.
export function benchTags(R:RoomSet){
  const pic=R.pic(.058,.148,plaque("45\nlb",navy,ivory,{font:SERIF,border:null,size:.396,sub:.227}),1500);
  for(const x of [2.65,3.75]) R.k.rect("pic",[x-.029,.758,-4.1648],[.058,0,0],[0,.148,0],{pic,lm:8});
}


// The glass case keeps its shelves and rows. Only the cider, water and lemonade belong here.
export function drinks(R:RoomSet,from:number){
  const bottles=labels("bottle"), order=[4,7,3,6,4];
  const colors=[hex("#aec7cc"),hex("#98b6cc"),hex("#ad5520"),hex("#dfb559"),hex("#d0dcdf")];
  for(const p of R.k.pieces.slice(from)){
    const row=Math.min(4,Math.max(0,Math.floor((p.pos[1]-.175)/.3)));
    if(p.mat==="gloss") p.o.tint=colors[row];
    if(p.mat!=="goods-gloss") continue;
    const pic=label(bottles[order[row]],0,.05,1,.95), [u,v,U,V]=pic;
    p.o.pic=pic; p.uv=p.st.map((s,i)=>i%2 ? v+(V-v)*s : u+(U-u)*s);
  }
}

export const deskScreen:Draw=(g,w,h)=>{
  g.fillStyle="#ece7df";g.fillRect(0,0,w,h);
  g.fillStyle=navy;g.fillRect(0,0,w,h*.26);
  g.textAlign="left";g.textBaseline="middle";
  g.fillStyle=ivory;fit(g,"Member check-in",.052*w,.139*h,.89*w,.155*h,SERIF,"700");
  g.fillStyle="#37444e";fit(g,"Search by name or scan a card",w*.088,h*.406,w*.8,h*.102,SANS,"700");
  g.fillStyle="#a8a398";g.fillRect(w*.07,h*.508,w*.86,h*.009);
  for(const [i,t] of ["Membership","Day pass"].entries()){
    const x=(.069+i*.448)*w;
    g.fillStyle=i?red:"#3e6867";g.fillRect(x,.609*h,.414*w,h*.265);
    g.fillStyle=ivory;g.textAlign="center";fit(g,t,x+.207*w,.745*h,w*.372,h*.114,SANS,"800");
  }
};

// A steel stand holds the tire clear of the mirror.
export function trainingTire(R: RoomSet) {
  const k=R.k, c=Math.cos(.2), s=Math.sin(.2), N=32, rubber=hex("#38393e");
  const point=(r:number,u:number,a:number):V3=>{
    const y=r*Math.sin(a);
    return [u*c+y*s,y*c-u*s,r*Math.cos(a)];
  };
  k.at(9.55,.502455,-3.55,0,()=>{
    const section=[
      [.27,-.1],[.284,-.112],[.296,-.106],[.38,-.119],[.389,-.124],[.42,-.125],
      [.48,-.1],[.5,0],[.48,.1],[.42,.125],[.27,.1],[.25,0],[.27,-.1]
    ];
    k.grid("rubber",section.map(([r,u])=>Array.from({length:N+1},(_,i)=>point(r,u,2*P*i/N))),
      {tint:rubber,lm:8,flip:true});
    // Each lug wraps around the crown and tapers into the sidewall.
    for(let i=0;i<N;i++) {
      k.grid("rubber",[-.094,-.062,0,.062,.094].map(u=>[-.068,-.049,.049,.068].map(v=>{
        const edge=Math.abs(u)>.09 || Math.abs(v)>.06;
        return point(.5-Math.abs(u)*.2+(edge?-.0045:.008),u,i*2*P/N+v+Math.abs(u)*.49);
      })),{tint:mul(rubber,.69),lm:3,flip:true});
    }
  });
  const chock={tint:iron,lm:4,bevel:.005};
  for(const z of [-3.86,-3.24]) k.box("rubber",9.571,.0045,z,.518,.072,.089,chock);
  k.box("steel",9.79,.0045,-3.55,.058,.056,.531,{tint:iron,lm:3,skip:"bns"});
  k.box("steel",9.79,.0605,-3.55,.05,.694,.055,{tint:iron,lm:3,skip:"tb"});
  k.box("steel",9.817,.7545,-3.55,.078,.124,.099,{...chock,skip:""});
  k.box("rubber",9.766,.746,-3.55,.025,.144,.123,{...chock,skip:""});
  R.solids.push([9.3,-4.1,10,-3]);
}
