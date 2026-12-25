// The first floor collection. Draw the oils once, including the marks left by the brush.
import { rng } from "@/game/real/kit";
import { hex, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { fit, SANS, SERIF } from "@/game/real/rooms/letters";

const works = [
  ["Breakers at the Light", "1889"], ["Running Before the Wind", "1903"], ["The Inlet in Fog", "1919"],
  ["Captain of the Rose", "1876"], ["Red Lobster and Pewter", "1898"], ["September in the Hills", "1915"],
  ["Along the Shoals", "1867"], ["One More Crossing", "1885"], ["West Pier, Low Tide", "1905"],
  ["The Shipwright’s Daughter", "1880"], ["Moon over the Sound", "1921"], ["Last Light on the Water", "1913"],
  ["October, Mill Pond", "1907"], ["Returning to Port", "1904"], ["The Squall", "1897"],
] as const;
const portrait = (n: number) => n === 3 || n === 9;
const PI = Math.PI;

export function oil(n: number): Draw {
  return (ctx, w, h) => {
    const W = portrait(n) ? 550 : 1000, H = 700, r = rng(2417 + n * 117);
    const canvas = document.createElement("canvas"), scale = Math.min(1, ctx.getTransform().a);
    canvas.width = Math.ceil(w * scale); canvas.height = Math.ceil(h * scale);
    const g = canvas.getContext("2d", { willReadFrequently: true })!;
    g.scale(canvas.width / W, canvas.height / H);
    const wash = (y:number, bottom:number, colors:string[]) => {
      const q = g.createLinearGradient(0,y,0,bottom);
      colors.forEach((c,i) => q.addColorStop(i / (colors.length - 1),c));
      g.fillStyle = q; g.fillRect(0,y,W,bottom-y);
    };
    function form(c:string, path:string) { g.fillStyle = c; g.fill(new Path2D(path)); }
    function edge(c:string, t:number, path:string) { g.lineWidth=t; g.strokeStyle=c; g.stroke(new Path2D(path)); }
    function oval(c:string,x:number,y:number,a:number,b:number,turn=0) {
      g.fillStyle=c; g.beginPath(); g.ellipse(x,y,a,b,turn,0,PI*2); g.fill();
    }
    function line(c:string,t:number,...points:number[]) {
      g.lineWidth=t; g.strokeStyle=c; g.beginPath(); g.moveTo(points[0],points[1]);
      for(let j=2;j<points.length;j+=2)g.lineTo(points[j],points[j+1]); g.stroke();
    }
    g.lineCap="round";
    // The light from the studio window catches one cheek and the turned collar.
    if (portrait(n)) {
      const man = n===3;
      wash(0,H,man?["#39332c","#756448","#35251e"]:["#262520","#66513b","#251b17"]);
      if(!man){g.translate(W,0);g.scale(-1,1);}
      for(let j=0;j<210;j++)oval(r()<.7?"#c6925420":"#34241928",340+r()*200,90+r()*425,r()*92+6,r()*35+8,-.98);
      form("#131515","M12 700 Q24 499 110 469 L223 394 L328 396 Q438 414 493 700Z");
      form("#472820","M178 467 L201 278 Q136 184 210 141 Q320 83 389 148 L407 245 L425 277 L402 288 Q411 339 380 354 L327 350 L304 447Z");
      form("#ae6741","M232 146 Q342 68 391 167 L400 215 L390 231 L397 249 L425 276 L397 284 L405 299 L394 308 L400 328 L384 349 L350 351 L268 300 L230 317Z");
      form("#e8a267","M277 156 Q362 107 390 163 L397 207 L359 211 L328 227 L344 245 L312 260 L276 222Z");
      form("#f3c089","M362 165 L387 169 L397 204 L367 198 L332 204Z M398 242 L424 275 L401 270Z M382 244 Q392 257 381 282 L336 263Z");
      form("#8d432a","M277 246 L337 274 L372 275 L357 301 L303 302Z");
      form("#512c1b","M335 222 Q367 200 390 219 L378 222 L360 218Z M366 238 L383 251 L357 241Z");
      oval("#e2af7e",371,231,15,4); oval("#241e16",378,230,6,6); oval("#fff4d2",380,228,1.8,1.6);
      edge("#321b13",3,"M352 234 Q370 223 388 230 M390 280 L400 276 M368 303 L400 300");
      line("#e7a572",4,372,308,397,306);
      oval("#a35c38",245,244,25,42,-.45); oval("#6c3929",247,247,11,29,-.45);
      edge("#f6ac6b",4,"M229 235 Q223 197 261 234 L251 257");
      if(man){
        form("#31241b","M193 298 L159 246 Q129 174 214 133 L314 132 L247 218 L220 225 L228 282Z");
        form("#121617","M150 211 L107 146 Q61 60 313 65 Q414 53 416 124 L395 154 L254 176Z");
        form("#373837","M116 132 Q78 80 255 74 L378 80 L210 96 L152 139Z");
        form("#1c1b19","M240 163 Q359 111 478 138 L428 165 L355 152 L257 181Z");
        edge("#a2834c",4,"M155 181 Q237 135 373 122 M320 146 L416 140");
        oval("#9b7539",355,107,19,15); line("#e4c078",4,354,96,358,119,343,112);
        form("#625140","M230 274 L266 227 L291 276 L337 304 L357 286 L385 290 L402 311 Q376 301 368 313 L406 321 Q410 398 360 431 L292 386 L258 341Z");
        form("#c3a77c","M272 258 L303 287 L345 309 L358 323 L392 331 L378 388 L359 411 L350 371 L301 338Z");
        for(let i=0;i<130;i++){
          const x=268+r()*115,y=258+(x-268)*.54+r()*52;
          line(r()<.5?"#fff1c37a":"#4d372cb0",1+r()*4,x,y,x+10,y+23+r()*24);
        }
        edge("#eddaa9",8,"M329 301 Q369 273 405 309");
        form("#3e433f","M134 700 L203 568 L142 557 L218 421 L333 625 L243 525Z");
        form("#dfcba2","M230 373 L328 433 L357 550 L267 451Z");
        form("#211d19","M290 431 L334 464 L349 436 L337 538Z");
        for(let i=0;i<3;i++){oval("#98713e",333+i*15,572+i*47,8,7);oval("#ffe192",335+i*15,570+i*47,4,3);}
      }else{
        form("#241913","M134 324 Q68 213 157 125 Q286 41 378 144 L368 156 L322 173 L275 239 L254 216 L222 239 L237 315 L185 365Z");
        oval("#352116",134,228,73,87,-.25);
        for(let i=0;i<42;i++){
          const x=75+r()*152,y=139+r()*127;
          edge(r()<.6?"#98613c58":"#0e1114ab",2+r()*4,`M${x} ${y} q-18 25 8 37 t49 -20`);
        }
        form("#d89062","M241 302 L312 359 L356 443 L319 521 L194 414Z");
        form("#ebe0cb","M156 402 L202 356 L254 410 L364 449 L358 522 L243 490Z");
        form("#393239","M133 443 L281 510 L325 670 L229 551 L80 508Z");
        for(let i=0;i<21;i++)oval("#fff2d6c9",182+i*9,399+i*4,11,19,-.4);
        oval("#e7be88",251,277,5,8);oval("#fef6db",252,286,6,7);
        line("#783a2d",4,369,301,399,299);
      }
    } else if(n===4){
      wash(0,700,["#1b2019","#67503a","#282219"]);
      form("#815337","M0 437 L1000 359 L1000 700 L0 700Z");
      form("#d1bc9a","M0 483 L295 409 L799 568 L585 700 L157 700 L85 559Z");
      form("#8c785f","M176 562 L490 605 L318 642 L459 633 L273 682Z");
      oval("#362419",535,493,406,113,.03);
      // The soft pewter reflections echo the rim of the platter.
      form("#7b7662","M217 183 Q141 185 104 146 L184 254 Q95 360 181 440 L323 431 Q405 346 302 248 L340 153Z");
      edge("#b2ad8c",18,"M323 203 C429 138 446 333 337 354");
      form("#393829","M248 188 L338 155 L299 249 Q389 387 309 419 L230 433 L274 360Z");
      edge("#eeddaa",14,"M119 157 Q215 187 337 155 M172 380 L164 310 L195 260 L173 208");
      line("#fff1cc",7,186,291,174,352); line("#e0c596",9,174,432,317,421);
      oval("#ded4b3",567,490,347,92,-.06); oval("#8d856b",561,486,301,74,-.06);
      for(let i=0;i<6;i++){
        const x=635+i*34,y=422+i*i*3;
        oval("#682319",x,y,46-i*2,76-i*6,-.65);
        oval("#c64a21",x+5,y-9,35-i*2,61-i*6,-.65);
        oval("#ffa45d",x-3,y-45+i*6,7,17,-.87);
        line("#6c2615",9,489+i*28,441,524+i*29,500,481+i*30,536-i);
        line("#e56c39",5,485+i*28,442,518+i*29,495,480+i*30,534-i);
      }
      form("#ad3010","M802 469 Q898 489 915 535 L868 539 L908 568 Q827 573 800 513Z");
      form("#892617","M436 332 L522 352 Q681 298 672 446 L563 471 L440 418Z");
      oval("#d34a1d",549,391,123,53,.21); oval("#ff843b",561,368,81,23,.16);
      edge("#fa5925",25,"M485 369 L401 329 L344 345 M488 418 L432 500 L324 508");
      form("#b7250f","M380 365 Q278 417 182 333 L277 359 L202 302 Q326 274 380 337Z M384 507 Q293 599 105 552 L254 522 L160 510 Q324 425 384 507Z");
      edge("#fa6130",13,"M221 312 Q294 291 358 337 M183 511 Q296 456 348 493 M203 551 L304 532");
      edge("#f9a974",6,"M255 307 L305 318 M261 486 L316 481 M525 356 L602 370");
      edge("#d65f2a",4,"M462 373 Q554 169 890 72 M455 390 Q462 283 108 280");
      oval("#29261c",460,381,12,10); oval("#fffdd8",455,379,4,3);
      for(let i=0;i<34;i++)oval("#fad48876",486+r()*143,370+r()*38,1+r()*3,2);
      for(const [x,y,a] of [[803,351,.1],[912,392,-.44],[756,594,.3]]){
        oval("#92621c",x,y,61,46,a);oval("#e5b03d",x-6,y-9,51,39,a);oval("#ffe493",x-17,y-24,24,12,a);
      }
    } else {
      const fog=n===2, night=n===10||n===11, trees=n===5||n===12, storm=n===14, town=fog||n===8||n===13;
      const horizon=trees?455:town?449:storm?371:418;
      if(n===7||n===12||n===11||n===13){g.translate(W,0);g.scale(-1,1);}
      wash(0,horizon+2,n===11?["#141c38","#5e5a80","#e39767"]:night?["#0c182d","#26456a","#8598a2"]:storm?["#292e36","#506069","#ddcba0"]:fog?["#7b939b","#c1c3ba","#dddaca"]:n===7||n===13?["#536b80","#daa97f","#ffe0a2"]:["#4d7894","#94adbb","#f4ddb5"]);
      const cloud = night?"#52647a":storm?"#434958":fog?"#bcbdb3":"#eadcbc";
      for(let j=0;j<20;j++){
        const x=r()*1010,y=24+r()*311,s=.22+r()*.94;
        for(let i=0;i<36;i++){
          const a=r()*2-1,t=s*(1-a*a);
          oval((i<14?cloud:night?"#243652":storm?"#222d34":i<24?"#c9b9a6":"#fff7dd")+(fog?"34":"6a"),
            x+a*172*s,y-t*(i<24?10:48)+r()*21,25+r()*84*t,3+r()*t*46,-.08);
        }
      }
      if(night||n===7) {
        const x=n===10?690:332,y=n===10?128:n===11?360:290;
        for(let i=0;i<9;i++)oval("#ffedc10d",x,y,128-i*12,128-i*12);
        oval(n===11?"#ffbb6e":"#fff4d8",x,y,36,36);
      }
      wash(horizon,700,night?["#455574","#101d37","#070f1c"]:fog?["#abb5ae","#99adae","#556773"]:trees?["#b6b9a5","#544d34"]:["#536b76","#507984","#203441"]);
      const ridge=(bottom:number, high:number,offset:number,color:string) => {
        g.beginPath(); g.moveTo(-2,bottom);
        for(let x=-2;x<=1002;x+=4)g.lineTo(x,bottom-high*(.53+.25*Math.sin(x*.012+offset)+.19*Math.sin(x*.007+offset)+.06*Math.sin(x*.065)+r()*.07));
        g.lineTo(1002,bottom);g.fillStyle=color;g.fill();
      };
      ridge(horizon,n===12?126:trees?257:town?127:42,n,night?"#1a283c":fog?"#97a5a2":trees?"#707985":"#767980");
      ridge(horizon,n===12?86:trees?198:town?98:22,n+2,night?"#121f2b":fog?"#838f8b":trees?"#7c7953":"#3f5054");
      if(trees||town){
        // Birch trunks between irregular clumps of maple and spruce.
        for(let i=0;i<240;i++){
          const x=r()*1000,y=horizon-5-r()*(trees?106+57*Math.cos(x*.006):45),a=r()*22+13;
          const c=trees?["#686431","#ad5826","#a6371f","#d88d29","#daa544","#454730","#2b3c2a"][i%7]:fog?"#65736e":"#4e4934";
          line("#363825",3,x,y,x+4,y+a*2);
          for(let j=0;j<8;j++)oval(c+(j>2?"d1":"77"),x+r()*a*.96,y+r()*a,a*(.2+.49*r()),a*(.4+r()*.55),-.34);
          if(trees){
            line("#eee0b990",2,x+7,y+a*.5,x+9,y+a*1.6);
            for(let j=0;j<10;j++)line("#ffce753d",1+r()*6,x+2,y+j,x+a*r(),y+j+5);
            oval(c+"82",x,2*horizon-y,13+r()*18,a*1.6);
          }
        }
      }
      if(town||trees){
        for(let j=0;j<(n===12?0:trees?3:n===8?15:21);j++){
          const x=trees?440+j*74:n===8?58+j*54+r()*17:50+j*45+r()*24,y=horizon-3+r()*16, s=.58+r()*.7;
          g.save();g.translate(x,y);g.scale(s,s);
          const c=j%3===0?"#8b4730":"#ecd5ae";
          form("#655345","M-30 0V-56H34V0Z");form(c,"M-36 0V-40L-15 -68L6 -40V0Z");
          form("#342f2b","M-20 -66 L21 -70 L45 -39 L5 -38Z");
          line("#f6dcb1",3,-39,-38,-16,-69,5,-39);
          g.fillStyle="#423735";for(let k=0;k<3;k++)g.fillRect(-32+k*13,-32,7,13);
          line("#93704b",7,24,-58,24,-78);
          if(j===8){line("#fff0cf",22,-5,-63,-5,-110);form("#433e32","M-22 -110 L-4 -182 L11 -110Z");}
          oval(c+"69",0,23,29,25);
          g.restore();
        }
      }
      for(let j=0;j<1080;j++){
        const x=r()*1004,y=horizon+r()*(700-horizon),dist=(y-horizon)/280;
        const shine=night&&Math.abs(x-(n===10?690:332))<r()*(50+102*dist);
        const c=shine?"#fbe7b399":r()<.4?"#18222b69":night?"#abbac445":"#f5e1b665";
        line(c,1+r()*dist*7,x,y,x+(4+r()*52)*(.35+dist),y+(r()-.53)*10*dist);
      }
      if(n===0||n===10||storm||n===6) {
        const scale=n===0?1:night?.47:.35;
        g.save();g.translate(0,horizon+24);g.scale(scale,scale);
        form("#3e3a32","M0 -155 L243 -142 L318 -99 L353 -39 L512 -1 L0 74Z");
        for(let j=0;j<126;j++){
          const x=r()*424, y=-131+x*.33+28*r();
          const c=r()<.5?"#4c4540":r()<.7?"#746345":"#b98d52";
          g.fillStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(x+r()*41,y-14);g.lineTo(x+55,y+7);
          g.lineTo(x+23,y+24);g.lineTo(x-15,y+9);g.closePath();g.fill();
          line("#d9b470a8",2+r()*3,x,y,x+23,y-8);
        }
        if(n!==6){
          form("#d9ceb2","M155 -145 L173 -307 H217 L236 -142Z");
          form("#ffedc4","M198 -300 H217 L236 -142 H203Z");
          form("#53606a","M154 -141 L173 -302 H195 L179 -140Z");
          form("#352923","M148 -301 L153 -315 H231 L236 -301Z M159 -350 L193 -370 L225 -349Z");
          line("#312e2c",4,193,-367,193,-392);
          for(const x of [165,184,200,219])line("#2d2925",6,x,-315,x,-351);
          oval("#ffdf88",193,-331,10,14);
          for(const y of [-266,-216,-165])line("#363029",7,198,y,198,y+13);
          form("#f3deb7","M34 -130 V-183 L99 -203 L146 -183 V-132Z");
          form("#914734","M15 -179 L60 -224 L133 -220 L156 -182Z");
          for(let j=0;j<3;j++)line("#393633",12,55+j*31,-166,55+j*31,-149);
        }
        g.restore();
      }
      function sail(x:number,y:number,s:number,flip=1){
        g.save();g.translate(x,y);g.scale(s*flip,s);
        line("#564330",7,-258,-75,102,-20,227,-31);
        for(const [u,v] of [[-101,-291],[80,-352]]) {
          line("#433224",7,u,-16,u,v);
          line("#f0cd8b",2,u-2,-38,u-2,v);
          line("#4f3d2c",2,-263,-78,u,v,221,-35);
          line("#4a3831",2,u,-29,u+144,v+51,u,v+109);
          form("#9c4525",`M${u} ${v}l64 -7 -12 12 23 5 -72 0Z`);
        }
        form("#cfb27e","M-100 -259 L-143 -59 L-255 -82Z M-95 -228 L36 -265 L48 -53 L-104 -57Z M85 -262 L204 -310 L224 -47 L75 -55Z");
        form("#f9e9c4","M-105 -253 Q-179 -111 -146 -63 L-236 -89Z M-89 -221 L24 -257 Q-2 -157 38 -65 L-93 -71Z M88 -254 L195 -301 Q158 -192 211 -55 L82 -66Z M-85 -235 L-94 -286 L19 -268Z M84 -275 L83 -344 L176 -312Z");
        for(let j=0;j<9;j++){
          const u=j*13;
          edge("#89613766",2,`M${85+u} ${-250-u*.39}q-19 107 3 ${188+u*.44} M${-95+u} ${-222-u*.29}q-18 83 11 ${162+u*.29}`);
        }
        form("#231e1a","M-231 -56 Q-29 -15 233 -44 L203 0 L-184 4Z");
        edge("#a34924",12,"M-201 -10 L207 -9");
        edge("#d5aa64",5,"M-227 -50 Q-40 -11 224 -37");
        for(let j=0;j<12;j++)line("#f3ce8e",4,-146+j*29,-20,-141+j*29,-20);
        for(let j=0;j<36;j++){const a=r()*420-218;line("#f7f6d2a8",1+r()*7,a,r()*12,a+r()*81,r()*19);}
        g.restore();
      }
      if(storm){
        edge("#f6f3d9b8",3,"M695 -20 L641 80 L681 107 L578 178 L622 184 L486 328");
        edge("#fffbe665",2,"M585 174 L520 203 L492 291 L436 310");
        g.save();g.translate(291,477);g.rotate(-.223);sail(0,0,.837,-1);g.restore();
        for(let i=0;i<240;i++){
          const x=r()*1120,y=r()*630;
          line("#d7e1d11e",1+r()*3,x,y,x-46,y+105);
        }
      } else if(n===11){
        sail(627,489,.874,-1);
        for(let i=0;i<12;i++){
          const x=753+i*32;
          line("#0f171c",17,x,641,x-3,452+r()*26);line("#a7764e",3,x-10,591,x-13,492);
        }
        line("#161b1f",41,732,472,1000,434);
      } else if(n===12){
        for(let i=0;i<77;i++){
          const x=r()*568,y=555+149*r(),h=142*r();
          line("#352f1fb3",4,x,y,x-13,y-h*.78,x-21,y-h);
          line("#ebbd6e99",3,x,y,x+12,y-h*.7);
        }
        form("#a23a1c","M546 526 Q705 561 853 519 L803 553 Q636 583 567 553Z");
        edge("#f7ca96",6,"M546 524 Q706 559 853 517");
        edge("#302317",6,"M658 486 L786 604");line("#5d4531",18,754,579,787,607);
      } else if(n===8){
        for(let i=0;i<8;i++){
          const x=i*33+701;
          line("#493124",10,x,503,x,401-r()*41);
          line("#f6dcb1",2,x-4,470,x-4,390);
        }
        line("#593a28",17,697,441,953,441);
        sail(275,533,.683,-1);sail(909,475,.38);
      } else if([1,7,13].includes(n)){
        if(n===1)sail(784,445,.39,-1);
        sail(n===13?577:413,n===7?485:511,n===13?.73:n===7?1.18:1.32);
      }
      else if(n===6){sail(535,422,.35);sail(805,428,.18);}
      else if(!trees) sail(town?623:781,town?496:457,town?.36:.2);
      if(fog)wash(80,590,["#ece5db00","#d9d7c284","#e3e3d48f","#bbc4bb00"]);
      if([0,1,6,14].includes(n)){
        for(let j=0;j<7;j++){
          const x=r()*1190-130,y=(storm?452:520)+j*35,a=74+64*r();
          edge("#182f3c8a",a*.51,`M${x-300} ${y+50} q265 ${-a} 612 -9`);
          for(let i=0;i<145;i++){
            const t=r()*2-1,f=1-Math.abs(t);
            const left=x+t*269,top=y-t*18-f*f*a*(.2+r()*.77);
            oval(r()<.62?"#eaeaddba":"#97bcbd86",left,top,r()*21+2,2+r()*8,-.4+t*.9);
          }
        }
      }
      for(let i=0;i<5;i++){
        const x=573+r()*312,y=79+r()*165;
        edge(night?"#e6d9ac":"#4e4c40",2,`M${x} ${y}q10 -4 19 6 q6 -11 18 -10`);
      }
    }
    // Break the contours into flecks of the nearby pigment, in the direction of the stroke.
    const a=canvas.width,b=canvas.height,im=g.getImageData(0,0,a,b), out=im.data, paint=out.slice();
    for(let i=0;i<a*b/54;i++){
      const x=Math.floor(r()*a),y=Math.floor(r()*b),p=(y*a+x)*4;
      const dx=portrait(n)?r()*9-4:4+r()*14,dy=portrait(n)?r()*15-4:y>b*.56?r()*6-3:r()*10-7;
      const s=.26+r()*.43;
      for(let j=0;j<13;j++){
        const u=Math.round(x+j*dx/13),v=Math.round(y+j*dy/13);
        if(u<0||u>=a||v<0||v+3>=b)continue;
        for(let k=0;k<4;k++){
          const l=((v+k)*a+u)*4, light=k===0?11:k===3?-6:0;
          for(let c=0;c<3;c++)out[l+c]=out[l+c]*(1-s)+paint[p+c]*s+light;
        }
      }
    }
    for(let p=0;p<out.length;p+=4){
      const t=r()*13-6.5+((p/4)%2)*2;
      out[p]+=t;out[p+1]+=t;out[p+2]+=t;
    }
    g.putImageData(im,0,0);
    // Fine branching cracks in the varnish, most apparent in the sky.
    for(let i=0;i<115;i++){
      let x=r()*W,y=r()*H,dir=r()*PI*2;
      g.beginPath();g.moveTo(x,y);
      for(let j=0;j<9;j++){
        dir+=r()*1.34-.67;x+=Math.cos(dir)*11;y+=Math.sin(dir)*11;g.lineTo(x,y);
        if(j===5){g.lineTo(x-12*Math.sin(dir),y+17*Math.cos(dir));g.moveTo(x,y);}
      }
      g.strokeStyle="#2d1f1642";g.lineWidth=.8;g.stroke();
    }
    const shade=g.createRadialGradient(W*.5,350,175,W*.5,360,W*.67);
    shade.addColorStop(0,"#321c0900");shade.addColorStop(1,"#24130080");
    g.fillStyle=shade;g.fillRect(0,0,W,H);
    ctx.drawImage(canvas,0,0,w,h);
  };
}

// Reserve the big pictures together so labels and postcards fit in the shorter rows.
function painting(R: RoomSet,n:number) {
  const size=portrait(n)?[512,651]:[750,525];
  return R.pic(size[0],size[1],oil(n),1,"harbor-oil-"+n);
}
export function collection(R:RoomSet) {
  for(const n of [3,9,0,1,2,4,5,6,7,8,10,11,12,13,14])painting(R,n);
}

export function print(R:RoomSet,n:number,x:number,y:number,z:number,w:number,h:number) {
  R.k.rect("pic",[x-w/2,y,z],[w,0,0],[0,h,0],{pic:painting(R,n),lm:8,noCast:true});
}

export function caption(R:RoomSet,x:number,y:number,z:number,title:string,detail:string,num:number,w=.33) {
  const h=w*.44;
  R.k.box("oak",x,y,z+.006,w,h,.012,{tint:hex("#6b4932"),lm:5,skip:"n"});
  R.k.rect("pic",[x-w/2,y,z+.0127],[w,0,0],[0,h,0],{pic:R.pic(w,h,(g,W,H)=>{
    g.fillStyle="#ede2c9";g.fillRect(0,0,W,H);g.fillStyle="#2b2521";
    g.textBaseline="middle";g.textAlign="left";
    fit(g,title,W*.067,H*.32,W*.88,H*.235,SERIF,"700");
    fit(g,detail,W*.067,H*.69,W*.62,H*.154,SANS,"600");
    g.beginPath();g.arc(W*.76,H*.69,H*.105,Math.PI,2*Math.PI);
    g.strokeStyle="#2b2521";g.lineWidth=H*.02;g.stroke();
    for(const s of [-1,1])g.fillRect(W*.76+s*H*.097-H*.024,H*.678,H*.048,H*.103);
    g.textAlign="right";fit(g,String(num),W*.941,H*.694,W*.125,H*.207,SANS,"900");
  },620),lm:8,noCast:true});
}

// Four mitres, a burnished bead and a dark hollow under the lip of the gilt.
export function exhibit(R:RoomSet,n:number,x:number,y:number,w:number,h:number) {
  const k=R.k,f=Math.min(.132,w*.092,h*.097);
  k.at(x,y,0,0,()=>{
    k.box("oak",0,-h/2-f, .019,w+2*f,h+2*f,.038,{tint:hex("#5e422c"),lm:7,skip:"n"});
    const profile:[number,number,string][]=[[0,.046,"#edc16c"],[.11,.064,"#966332"],[.23,.049,"#412715"],[.33,.047,"#a97540"],[.48,.065,"#d8a458"],[.7,.084,"#ffe29a"],[.83,.08,"#69401d"],[.89,.058,"#dca459"],[1,.052,"#59321a"],[1,.038,""]];
    const ring=(u:number,z:number):[number,number,number][]=>{
      const a=w/2+u*f,b=h/2+u*f;
      return [[-a,-b,z],[-a,b,z],[a,b,z],[a,-b,z],[-a,-b,z]];
    };
    for(let i=0;i<profile.length-1;i++){
      const [u,z,c]=profile[i],[v,t]=profile[i+1];
      k.grid("brass",[ring(u,z),ring(v,t)],{tint:hex(c),lm:8});
    }
    print(R,n,0,-h/2,.046,w,h);
  });
  const [title,date]=works[n];
  caption(R,x-w/2,y-h/2-f-.21,0,title,"Oil on canvas · "+date,n+1);
}
