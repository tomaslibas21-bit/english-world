// The newsstand. Broad shapes and short headlines still read on the smaller sheet.
import type { Sign } from "@/game/real/town/parts";

const covers=new Set(["The Harbor Post","TIDELINE","Outboard","The Galley","Yarn","Cut & Sew",
  "Orchard","Pine Woods","Extra Innings","Crosswords","North Star","Pebbles"]);

export function cover(g:CanvasRenderingContext2D,s:Sign,w:number,h:number) {
  const title=s.text;
  if(!covers.has(title) || !s.sub || w>h) return false;
  const ivory="#f8eccb",navy="#18324a",red="#b53629",gold="#eab051",pine="#1e473b";
  g.save(); g.scale(w/100,h/140);
  const box=(x:number,y:number,a:number,b:number,c:string)=>{g.fillStyle=c; g.fillRect(x,y,a,b);};
  const paint=(path:string,c:string)=>{g.fillStyle=c; g.fill(new Path2D(path));};
  const disc=(x:number,y:number,r:number,c:string)=>{
    g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill();
  };
  const print=(t:string,y:number,size:number,c:string,face:string)=>{
    g.font="bold "+size+"px "+face;
    g.fillStyle=c; g.textAlign="center"; g.textBaseline="middle";
    g.fillText(t,50,y,92);
  };
  box(0,0,100,140,s.bg);
  if(title==="The Harbor Post") {
    print(title,16,19,s.fg,"Georgia, serif"); box(4,28,92,2,s.fg);
    print(s.sub,38,12,s.fg,"Georgia, serif");
    box(5,49,60,48,"#657a83");
    paint("M6 97 L30 72 L44 83 L51 79 L65 91 V97Z",navy);
    for(let i=0;i<14;i++) for(let j=0;j<3;j++)
      if(i>8 || j===2) box(5+j*31,49+i*6,28,1.9,"#74695b");
  } else {
    if(title==="Outboard" || title==="TIDELINE") {
      box(0,36,100,75,"#86b6bc"); disc(71,58,14,ivory);
      paint("M0 94 Q28 78 46 90 T100 83 V112 H0Z",navy);
      if(title==="Outboard") {
        paint("M9 81 L93 74 L76 95 H24Z",red);
        paint("M32 79 L39 58 H62 L73 76Z",ivory);
        box(41,63,18,8,navy);
      } else {
        paint("M17 86 L26 51 H37 L45 86Z",ivory);
        box(23,49,17,7,red); box(26,41,11,8,navy);
        paint("M21 42 L31 35 L42 42Z",red);
        paint("M0 81 L21 75 L57 93 L0 105Z",pine);
      }
    } else if(title==="Pine Woods" || title==="North Star") {
      if(title==="Pine Woods") {
        box(0,36,100,75,"#d4cc9d"); disc(26,56,17,gold);
      } else {
        for(let i=0;i<19;i++) disc((i*33)%100,38+(i*19)%45,i%4?.9:1.55,ivory);
        paint("M62 36 L65 51 L84 54 L66 57 L62 73 L58 57 L41 54 L58 51Z",ivory);
      }
      paint("M0 104 L29 69 L46 88 L79 60 L100 84 V112 H0Z","#497269");
      for(const x of [3,20,35,63,83,98]) {
        const y=47+(x*19)%48; g.beginPath(); g.moveTo(x,y); g.lineTo(x+19,112); g.lineTo(x-17,112);
        g.fillStyle=pine; g.fill();
      }
    } else if(title==="Crosswords") {
      box(10,36,80,74,navy);
      for(let j=0;j<8;j++) for(let i=0;i<8;i++)
        if((i*5+j*3+i*j)%7>1) box(11+i*10,37+j*9,8,7,ivory);
    } else if(title==="Pebbles") {
      for(let i=0;i<17;i++) disc(i*27%100,47+i*23%54,8+i%6,[navy,ivory,"#508791",gold][i%4]);
      paint("M48 40 L57 62 L81 58 L62 75 L74 98 L50 84 L25 102 L34 76 L15 60 L40 62Z",red);
    } else if(title==="The Galley") {
      disc(50,74,36,ivory); disc(50,74,29,gold);
      for(let i=0;i<9;i++) disc(35+i*17%32,55+i*11%38,4,[ivory,pine,red][i%3]);
      paint("M61 68 L84 38 L89 42 L65 71Z","#a5aaad"); disc(60,71,8,"#bfcdcf");
    } else if(title==="Cut & Sew") {
      for(let j=0;j<4;j++) for(let i=0;i<5;i++) {
        const x=i*20,y=34+j*19;
        box(x,y,20,19,[gold,ivory,"#407473"][(i+j)%3]);
        paint("M"+x+" "+y+" h20 l-20 19Z",(i+j)%2?red:navy);
      }
    } else if(title==="Orchard") {
      disc(40,79,25,"#d15231"); disc(62,78,25,red);
      paint("M50 63 Q11 49 17 38 Q42 35 50 63Z","#adba63");
      paint("M48 64 L54 42 L61 39 L53 64Z",ivory); disc(27,71,4,gold);
    } else if(title==="Yarn") {
      paint("M20 93 Q21 46 50 45 Q79 45 80 93Z","#ac4040"); disc(50,45,10,ivory);
      for(let i=0;i<7;i++) box(22+i*8,78,6,20,s.fg);
    } else {
      disc(51,74,34,ivory);
      g.strokeStyle=red; g.lineWidth=3.5; g.setLineDash([6,3]);
      g.stroke(new Path2D("M31 48 Q57 73 32 102 M72 48 Q47 73 71 102"));
    }
    const serif=title==="Yarn" || title==="The Galley" || title==="Orchard";
    print(title,18,serif?28:23,s.fg,serif?"Georgia, serif":"Arial, sans-serif");
    // A little strip of print above the cover line.
    box(74,98,22,11,ivory);
    for(let i=0;i<7;i++) box(76+i*2.7,99,1+(i%3===0?.8:0),9,navy);
    box(0,111,100,29,s.bg);
    print(s.sub,125,15,s.fg,"Georgia, serif");
  }
  // The cover turns into shadow at the spine.
  box(0,0,2.4,140,"rgba(31,22,19,.32)");
  box(2.4,0,1.3,140,"rgba(255,244,227,.31)");
  box(98.4,0,1.6,140,"rgba(31,22,19,.24)");
  g.restore();
  return true;
}
