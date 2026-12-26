// A road map, the guide to the lot and the papers at the counter.
import { rng } from "@/game/real/kit";
import { fit, SANS, SERIF } from "@/game/real/rooms/letters";
import type { Draw } from "@/game/real/rooms/set";

const ink="#213931",red="#a34a34",cream="#faf0d7",blue="#244660";
type Pt=[number,number];

/** The coast from Rhode Island to the Bay of Fundy. Small inlets are drawn in pen. */
export const coast:Draw=(g,w,h)=>{
  const r=rng(257);
  g.save();g.scale(w/1000,h/670);
  // Positions on the paper in a simple cylindrical projection.
  const at=(a:number,b:number):Pt=>[70+(a+73)*98,588-(b-41.3)*131];
  const shore:Pt[]=[[1070,70],[810,92],[771,79],[745,111],[736,92],[698,119],[684,155],[640,165],[616,178],[596,172],[584,193],[569,186],[559,210],[543,192],[530,218],[510,209],[502,198],[491,228],[487,196],[471,207],[457,241],[454,218],[439,241],[441,188],[422,208],[420,233],[408,244],[414,270],[397,259],[384,248],[380,269],[364,279],[352,269],[345,299],[335,266],[328,287],[316,267],[309,298],[294,319],[291,302],[281,324],[261,319],[273,343],[254,361],[244,373],[239,397],[228,414],[234,432],[224,446],[242,457],[235,483],[250,486],[252,499],[225,510],[216,505],[198,529],[186,530],[206,537],[207,559],[223,564],[225,581],[248,599],[254,611],[273,610],[296,599],[305,607],[303,584],[289,567],[279,570],[293,561],[311,576],[317,607],[310,624],[294,615],[271,620],[255,619],[238,641],[238,624],[247,614],[232,610],[213,583],[212,607],[188,621],[177,594],[160,619],[157,580],[148,584],[141,618],[121,627],[95,625],[72,630],[-10,633]];
  g.fillStyle="#a6c1c3";g.fillRect(0,0,1000,670);
  function stroke(col:string,b:number,p:Pt[]){
    g.beginPath();p.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));
    g.strokeStyle=col;g.lineWidth=b;g.stroke();
  }
  g.lineJoin="round";
  const coastLine:Pt[]=[];
  for(let i=1;i<shore.length;i++){
    const [x,y]=shore[i-1],[a,b]=shore[i],n=Math.ceil(Math.hypot(a-x,b-y)/3);
    for(let j=0;j<n;j++)coastLine.push([x+(a-x)*j/n+r()*3,y+(b-y)*j/n+r()*3]);
  }
  for(const [j,c] of ["#9ab5bd","#adc9cb","#c5d5cd","#e2dfc0"].entries())stroke(c,[76,52,29,12][j],coastLine);
  stroke("#4d5543",2.5,[...coastLine,[-15,-15],[1050,-15]]);
  g.closePath();g.fillStyle="#e1cfaa";g.fill();
  for(let i=0;i<1300;i++){
    const x=r()*685,y=r()*430;
    if(x>620-y*1.14)continue;
    g.globalAlpha=.13+r()*.13;stroke("#786640",1,[[x-5,y+4],[x,y-3],[x+5,y+4]]);
  }
  g.globalAlpha=1;
  for(const [x,y,a,l] of [[251,215,5,14],[366,102,12,17],[162,371,5,13],[294,249,3,7],[227,317,4,10],[323,106,5,8],[391,104,4,9],[563,124,3,11]]){
    g.fillStyle="#8fa9a9";g.beginPath();g.ellipse(x,y,a,l,.72,0,7);g.fill();
  }
  for(let i=0;i<182;i++){
    const [x,y]=shore[7+i%36];
    g.fillStyle=i%3?"#8f8765":"#e7d2ab";g.beginPath();g.ellipse(x+r()*25-4,y+r()*23+3,.6+r()*2,1.1+r()*5,r()*.7,0,7);g.fill();
  }
  for(const [x,y,a,b] of [[230,648,17,5],[272,657,11,4],[505,228,7,10],[441,251,4,10]]){
    g.beginPath();g.ellipse(x,y,a,b,-.32,0,7);g.fillStyle="#d0bc93";g.fill();g.strokeStyle=ink;g.lineWidth=.9;g.stroke();
  }
  g.globalAlpha=.32;
  for(let x=70;x<1000;x+=98)stroke(ink,.7,[[x,0],[x,670]]);
  for(let y=64;y<670;y+=131)stroke(ink,.7,[[0,y],[1000,y]]);
  g.globalAlpha=1;
  stroke("#6f7965",1.3,[[18,479],[220,481],[207,439],[212,372],[195,348],[195,38]]);
  stroke("#6f7965",1.1,[[61,635],[61,548],[170,548],[180,594]]);
  for(const a of [[[310,77],[343,139],[364,179],[329,241],[337,298]],[[446,13],[451,92],[468,134],[441,188]],[[246,179],[270,242],[278,287],[302,305]]] as Pt[][])stroke("#758e92",2,a);
  const routes:Pt[][]=[
    [[14,613],[117,593],[154,568],[166,544],[190,527],[217,459],[224,427],[241,393],[269,339],[288,311],[305,288],[333,252],[364,248],[404,242],[405,213],[428,187],[443,180],[489,177],[532,166],[617,155],[687,124],[753,81]],
    [[2,552],[65,532],[120,525],[190,527],[213,572],[250,615],[309,610]],
    [[124,526],[168,454],[182,418],[166,357],[149,305],[156,232],[135,126]],
    [[224,427],[191,358],[216,297],[270,260],[305,288],[325,204],[386,165],[428,187],[438,144],[427,66],[472,7]]
  ];
  routes.forEach((v,i)=>{stroke("#efe4c7",5,v);stroke(i?"#966943":red,i?1.8:3.1,v);});
  function name(t:string,x:number,y:number,n:number,c=ink,align:CanvasTextAlign="left"){
    g.textBaseline="middle";g.textAlign=align;g.fillStyle=c;g.font="bold "+n+"px "+SERIF;
    g.lineWidth=n*.175;g.strokeStyle="#f1e4c9ad";g.strokeText(t,x,y);g.fillText(t,x,y);
  }
  for(const [t,x,y,dx,dy] of [
    ["Providence",154,568,-11,6],["Boston",190,527,14,7],["Cape Cod",309,610,13,7],
    ["Portsmouth",224,427,12,8],["Portland",288,311,17,22],["Camden",405,213,-16,-8],
    ["Bar Harbor",505,219,16,19],["Eastport",722,106,21,23],["Bangor",438,144,-11,-13],
    ["Concord",182,418,-15,-11],["Maple Harbor",364,257,17,47]
  ] as [string,number,number,number,number][]){
    const pin=t==="Maple Harbor";
    g.beginPath();g.arc(x,y,pin?8:4,0,7);g.fillStyle=pin?red:ink;g.fill();
    if(pin)stroke(red,2,[[x,y],[x+dx-5,y+dy-4]]);
    name(t,x+dx,y+dy,pin?22:17,pin?red:ink,dx<0?"right":"left");
  }
  name("M A I N E",207,151,23,"#735e42");
  name("N.H.",93,348,22,"#735e42");name("M A S S.",33,510,18,"#735e42");
  name("G u l f   o f   M a i n e",533,371,22,"#506c75","center");
  name("A T L A N T I C   O C E A N",495,560,16,"#557a82","center");
  const [u,v]=at(-65.65,42.22);
  for(const radius of [53,64]){g.beginPath();g.arc(u,v,radius,0,7);g.lineWidth=1;g.strokeStyle="#536466";g.stroke();}
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,l=i%4?i%2?34:48:78, b=Math.sin(a), c=Math.cos(a);
    stroke("#526663",1,[[u-6*b,v+6*c],[u+c*l,v+b*l],[u+6*b,v-6*c],[u-6*b,v+6*c]]);
    g.fillStyle=i%4?"#62797b":ink;g.fill();
  }
  name("N",u,v-92,21,red,"center");
  g.fillStyle="#efe1c0";g.fillRect(18,19,337,75);g.strokeStyle="#856747";g.lineWidth=2;g.strokeRect(21,22,331,69);
  name("New England Coast",186,49,32,ink,"center");name("R O A D   M A P",186,77,14,red,"center");
  g.textAlign="left";g.textBaseline="middle";
  g.fillStyle="#f1e7cc";g.fillRect(706,555,252,89);
  g.lineWidth=1.6;g.strokeStyle=ink;g.strokeRect(711,560,242,79);
  for(const [i,t] of ["Coastal route","Inland roads","Maple Harbor"].entries()){
    const y=576+i*23;
    if(i===2){g.fillStyle=red;g.beginPath();g.arc(743,y,5,0,7);g.fill();}
    else stroke(i?"#966943":red,i?2:4,[[722,y],[765,y]]);
    name(t,777,y,17,ink);
  }
  for(let i=0;i<2400;i++){
    g.fillStyle=i%2?"#fff5ce2a":"#49301916";g.fillRect(r()*1000,r()*670,1+2*r(),r()*2);
  }
  for(const x of [251,502,751]) {g.fillStyle="#4a371717";g.fillRect(x,0,2,670);g.fillStyle="#fff6ca51";g.fillRect(x+2,0,2,670);}
  g.strokeStyle="#68573b";g.strokeRect(6,6,988,658);g.restore();
};

const cars=[
  ["Economy","Red","B2","$39","#b34233"],["Compact","Silver","B4","$45","#9ba6af"],
  ["Midsize","Blue","C2","$55","#305b85"],["SUV","Black","D1","$75","#272d35"],["Minivan","White","D3","$85","#fffdf1"]
];

/** The daily rates beside the contract. */
export const rates:Draw=(g,w,h)=>{
  g.fillStyle=cream;g.fillRect(0,0,w,h);g.fillStyle=ink;g.fillRect(0,0,w,h*.153);
  g.textAlign="center";g.textBaseline="middle";g.fillStyle=cream;
  fit(g,"Daily rates",w*.5,h*.081,w*.89,h*.105,SERIF,"700");
  const text=(s:string,x:number,y:number,b:number,n:number,c=ink)=>{
    g.fillStyle=c;fit(g,s,w*x,h*y,w*b,h*n,SANS,"700");
  };
  ["Class","Color","Spot","Per day"].forEach((t,i)=>text(t,[.197,.48,.694,.872][i],.206,.202,.04,red));
  for(const [i,[name,color,spot,price,tint]] of cars.entries()){
    const y=.297+i*.09;
    if(i===1){g.fillStyle="#dfdab7";g.fillRect(.026*w,(y-.042)*h,w*.948,.084*h);}
    text(name,.2,y,.29,.05);text(color,.496,y,.182,.047);text(spot,.694,y,.116,.048);text(price,.875,y,.158,.054,red);
    g.fillStyle=tint;g.strokeStyle="#55574e";g.lineWidth=.002*w;g.beginPath();g.arc(w*.371,y*h,.021*w,0,7);g.fill();g.stroke();
  }
  g.fillStyle=ink;g.fillRect(.04*w,.72*h,.92*w,.005*h);
  text("Automatic   •   Unlimited mileage",.5,.779,.92,.043);
  text("Basic liability included",.5,.842,.91,.047);
  text("GPS $12   •   Child seat $10",.5,.938,.91,.046,red);
};

export const agreement:Draw=(g,w,h)=>{
  g.fillStyle="#fffefa";g.fillRect(0,0,w,h);g.textAlign="left";g.textBaseline="middle";
  const text=(s:string,x:number,y:number,b:number,n:number,c=ink)=>{
    g.fillStyle=c;fit(g,s,w*x,h*y,w*b,h*n,SANS,"700");
  };
  g.fillStyle=ink;g.fillRect(0,0,w,h*.118);text("Rental agreement",.055,.063,.9,.068,cream);
  text("Harbor Car Rental    /    B4",.06,.166,.9,.044,red);
  for(const [j,[a,b]] of [
    ["Compact","Silver   •   Automatic"],["Rental","3 days at $45   •   $135"],
    ["Return","Friday by 5 p.m."],["Card hold","$300"],["Liability","Included"],["Full coverage","Optional   •   $25 a day"],
    ["Fuel","Return full or prepay"]
  ].entries()){
    const y=.245+.075*j;
    g.fillStyle="#c7c7b9";g.fillRect(.053*w,(y+.035)*h,w*.894,.003*h);
    text(a,.056,y,.319,.033);text(b,.404,y,.54,.035,blue);
  }
  text("Initial here",.058,.782,.36,.035,red);text("Coverage signature",.491,.782,.462,.035,red);
  text("Driver’s signature",.058,.916,.53,.037,red);
  g.fillStyle=ink;for(const [x,y,b] of [[.055,.858,.34],[.5,.858,.442],[.055,.983,.887]])g.fillRect(w*x,h*y,w*b,h*.005);
};
export const terms:Draw=(g,w,h)=>{
  g.fillStyle=cream;g.fillRect(0,0,w,h);g.fillStyle=ink;g.fillRect(0,0,w,h*.135);
  g.textBaseline="middle";g.textAlign="center";g.fillStyle=cream;
  fit(g,"Before you drive",w*.5,h*.069,w*.92,h*.08,SERIF,"700");
  [
    "Lot outside on the left","Photograph any scratches","Show us when you return","Gas station on this street",
    "Full coverage   $25 per day","Midsize upgrade   $10 per day","Airport drop-off   $50",
    "30-minute grace period","After that, one extra day","$300 hold released in","3–5 business days after return"
  ].forEach((t,i)=>{
    g.fillStyle=[0,4,7,9].includes(i)?red:ink;
    fit(g,t,w*.5,h*(.202+i*.074),w*.904,h*.044,SANS,"700");
  });
};

// A pair of roadside pictures with a different car in each.
export const drive=(north:boolean):Draw=>(g,w,h)=>{
  g.save();g.scale(w/400,h/490);
  const c=north?"#244c64":"#a54a32",paint=north?"#99382d":"#276587",dark="#252d32";
  const shape=(color:string,...points:number[])=>{
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.closePath();g.fillStyle=color;g.fill();
  };
  const oval=(color:string,x:number,y:number,a:number,b:number)=>{
    g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fillStyle=color;g.fill();
  };
  g.fillStyle=c;g.fillRect(0,0,400,490);
  g.fillStyle=north?"#94b8be":"#db9862";g.fillRect(14,86,372,315);
  oval(cream,north?281:123,173,55,55);
  if(north){
    shape("#72857a",14,218,58,143,128,203,195,131,271,216,386,141,386,333,14,333);
    shape("#36584f",14,166,97,253,189,183,233,196,281,163,386,232,386,339,14,329);
    for(const [x,y,a] of [[43,153,22],[334,198,25],[368,125,18],[64,211,12]])for(let j=0;j<3;j++)
      shape(ink,x,y+j*42,x-a,y+j*42+76,x+a,y+j*42+76);
  } else {
    shape("#59838c",14,219,386,219,386,378,14,378);
    shape("#8d7454",14,163,95,214,178,226,257,280,386,243,386,359,14,360);
    shape(cream,250,169,278,169,289,267,241,269);shape(c,243,170,264,151,284,170);
    g.fillStyle=dark;g.fillRect(254,171,20,12);
    shape(c,246,211,283,198,285,218,244,232);
  }
  g.fillStyle="#c6b082";g.fillRect(14,298,372,104);
  shape(dark,14,344,386,322,386,388,14,401);
  shape(cream,14,383,386,355,386,361,14,390);
  oval("#111a1c",197,356,135,13);
  shape(paint,59,314,117,302,161,256,244,256,289,297,330,303,343,333,337,345,60,345,48,330);
  shape(cream,130,299,168,265,197,265,197,299);shape(cream,206,265,241,265,276,297,206,299);
  g.fillStyle=cream;g.fillRect(52,325,289,4);oval(cream,333,315,7,9);
  for(const x of [105,289]){oval(dark,x,340,28,28);oval(cream,x,340,17,17);oval("#818981",x,340,10,10);}
  g.fillStyle=cream;g.textAlign="center";g.textBaseline="middle";
  fit(g,north?"Foliage drives":"Coastal drives",200,47,349,47,SERIF,"700");
  fit(g,north?"White Mountains":"Maine lighthouses",200,444,350,28,SANS,"700");
  const wear=rng(north?22:14);
  for(let i=0;i<1800;i++){
    g.fillStyle=i%2?"#ede0ba36":"#36291821";
    g.fillRect(wear()*400,wear()*490,.35+wear()*1.7,.52+wear()*1.3);
  }
  g.restore();
};

export const card=(license:boolean):Draw=>(g,w,h)=>{
  g.save();g.scale(w/240,h/150);
  const rect=(c:string,x:number,y:number,a:number,b:number)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};
  const oval=(c:string,x:number,y:number,a:number,b:number)=>{
    g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  g.textAlign="left";g.textBaseline="middle";
  if(license){
    rect("#e7e5d6",0,0,240,150);rect(blue,0,0,240,36);
    g.fillStyle=cream;fit(g,"Driver’s license",13,19,213,24,SANS,"700");
    rect("#a9c2c7",12,46,74,93);oval("#564333",49,86,26,34);
    oval("#e5b28a",49,84,20,24);oval("#564333",48,65,21,9);
    oval("#352d23",41,83,2,2);oval("#352d23",57,83,2,2);
    rect("#955339",44,95,10,2);rect("#deac83",41,104,16,15);
    oval("#314958",49,137,37,23);rect("#e7e5d6",0,139,92,12);
    g.fillStyle=ink;fit(g,"SAMPLE",97,65,132,22,SANS,"800");
    fit(g,"Passenger car",97,91,129,16,SANS,"600");
    for(let i=0;i<32;i++)rect("#4c6069",98+i*4,111,1+i%3,19);
  }else{
    const marine=g.createLinearGradient(0,0,240,150);
    marine.addColorStop(0,"#193349");marine.addColorStop(1,"#396874");
    g.fillStyle=marine;g.fillRect(0,0,240,150);
    for(let i=0;i<7;i++){
      g.beginPath();g.strokeStyle="#699092";g.lineWidth=1.5;
      g.moveTo(0,50+5*i);g.bezierCurveTo(133,105+5*i,159,-2+5*i,240,65+5*i);g.stroke();
    }
    g.fillStyle=cream;fit(g,"Harbor Bank",14,23,145,22,SERIF,"bold");
    fit(g,"CREDIT",174,22,55,14,SANS,"bold");
    rect("#d8b576",18,51,43,35);
    for(const x of [30,48])rect("#92733e",x,51,2,35);
    for(const y of [62,73]){rect("#92733e",18,y,13,2);rect("#92733e",48,y,13,2)}
    g.fillStyle=cream;fit(g,"••••  ••••  ••••  0124",16,117,209,21,"monospace","bold");
  }
  g.restore();
};

// A route near the harbor. Each demo unit is on a different section of the road.
export function route(i:number):Draw {
  return (g,w,h)=>{
    g.save();g.scale(w/240,h/140);
    g.fillStyle="#7da6b6";g.fillRect(0,0,240,140);
    g.save();g.translate(120,76);g.rotate([-.28,.14,.56][i]);
    g.beginPath();g.moveTo(-210,-210);g.lineTo(114,-210);
    for(let j=-16;j<=16;j++)g.lineTo(68+Math.sin(j*.52+i)*22+Math.cos(j*2.7)*6,j*14);
    g.lineTo(-210,210);g.closePath();g.clip();g.fillStyle="#eacfa5";g.fillRect(-210,-210,420,420);
    g.fillStyle="#a5bb8c";g.fillRect(-175,-42+i*19,113,87);g.fillRect(21,-167,120,112);
    g.strokeStyle="#fff6d8";g.lineWidth=4;
    for(let j=-6;j<=6;j++){
      g.beginPath();g.moveTo(-154,j*34);g.lineTo(105,j*34-29);
      g.moveTo(j*43,-152);g.lineTo(j*43,180);g.stroke();
    }
    g.beginPath();g.moveTo(-31,92);g.lineTo(0,18);g.lineTo(0,-24);g.lineTo(i===1?-31:28,-57);g.lineTo(14,-163);
    g.lineJoin="round";g.lineWidth=15;g.stroke();g.strokeStyle="#275692";g.lineWidth=9;g.stroke();
    g.beginPath();g.moveTo(0,-6);g.lineTo(14,32);g.lineTo(0,24);g.lineTo(-14,32);g.closePath();
    g.strokeStyle="#fff7eb";g.lineWidth=4;g.stroke();g.fillStyle=red;g.fill();g.restore();
    g.fillStyle=ink;g.fillRect(0,0,240,33);g.fillStyle=cream;g.textAlign="left";g.textBaseline="middle";
    fit(g,["↰   Main Street","↑   Town Pier","↱   Route 1"][i],10,17,220,23,SANS,"700");
    g.restore();
  };
}

// The rows correspond to the hooks behind the agent. The map faces the bay door.
export const parking:Draw=(g,w,h)=>{
  g.fillStyle=cream;g.fillRect(0,0,w,h);
  g.fillStyle=ink;g.fillRect(0,0,w,h*.155);
  g.fillStyle=cream;g.textAlign="center";g.textBaseline="middle";
  fit(g,"Find your car",w*.5,h*.084,w*.93,h*.099,SERIF,"bold");
  for(let j=0;j<4;j++){
    const y=h*(.239+j*.168);
    for(let i=0;i<8;i++){
      const code="ABCD"[j]+(i+1),x=w*(.123+.108*i),car=cars.find(c=>c[2]===code);
      g.fillStyle=car?code==="B4"?red:ink:"#ddd6c1";
      g.fillRect(x-w*.05,y-h*.052,w*.1,h*.104);
      g.fillStyle=car?cream:ink;
      fit(g,code,x,y,w*.086,h*.044,SANS,"700");
    }
    g.fillStyle="#a79877";for(let i=0;i<14;i++)g.fillRect(w*(.071+.062*i),y+h*.082,w*.033,h*.005);
  }
  g.fillStyle=red;fit(g,"←  Lot outside on the left",w*.5,h*.9,w*.84,h*.054,SANS,"700");
  g.strokeStyle=ink;g.lineWidth=.004*w;g.strokeRect(.021*w,.171*h,.958*w,.81*h);
};
export const returns:Draw=(g,w,h)=>{
  g.fillStyle="#284838";g.fillRect(0,0,w,h);
  g.fillStyle=cream;g.textAlign="center";g.textBaseline="middle";
  fit(g,"Car returns",w*.5,h*.094,w*.88,h*.093,SERIF,"bold");
  g.strokeStyle="#cbac72";g.lineWidth=w*.004;g.strokeRect(.028*w,.024*h,.944*w,.952*h);
  const items=[["01   Fill the tank","Gas station on this street","Skip if you prepaid"],
    ["02   Check the car","Take all personal items","Show us any scratches"],
    ["03   Bring in the keys","Return to this office","or ask about airport drop-off"]];
  items.forEach((lines,i)=>{
    const y=h*(.182+i*.254);
    g.fillStyle="#c8aa73";g.fillRect(.088*w,y,w*.823,h*.003);
    g.fillStyle="#efd095";fit(g,lines[0],w*.5,y+h*.061,w*.861,h*.055,SANS,"700");
    g.fillStyle=cream;for(let j=1;j<=2;j++)fit(g,lines[j],w*.5,y+h*(.081+.058*j),w*.827,h*.042,SANS,"600");
  });
};
