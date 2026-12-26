// Three inks, paper and a second pass of blue. The rear of the museum faces
// the water, so the prints need to read across Shore Road as well as close up.
import type { Sign } from "@/game/real/town/parts";

export function coastalPrint(g: CanvasRenderingContext2D, s: Pick<Sign, "text">, w: number, h: number) {
  const light=s.text==="First Light", boat=s.text==="Working Water";
  if(!light && !boat && s.text!=="Home Tide") return false;
  const paper="#f3e5bf", ink="#203442", blue="#447177", red="#a64029";
  const width=boat?176:86, cx=width/2;
  g.save();
  g.scale(w/width,h/108);
  const rect=(color:string,x:number,y:number,a:number,b:number)=>{
    g.fillStyle=color;
    g.fillRect(x,y,a,b);
  };
  const cut=(color:string,d:string)=>{
    g.fillStyle=color;
    g.fill(new Path2D(d));
  };
  rect(ink,0,0,width,108);
  rect(paper,1,1,width-2,106);
  g.save();
  g.beginPath();
  g.rect(3,3,width-6,75);
  g.clip();
  rect(light?"#d39054":boat?"#d9b677":"#72949c",2,2,width,62);
  g.fillStyle=boat?red:paper;
  g.beginPath();
  g.arc(boat?128:light?28:61,boat?33:30,boat?21:15,0,Math.PI*2);
  g.fill();
  cut(blue,"M0 47L16 43 23 44 31 42 46 46 73 38 95 43 119 42 133 47 166 37 178 39V61H0Z");
  rect(ink,0,54,width,28);
  // Broken cuts in the water, including the column of reflected light.
  for(let i=0;i<87;i++){
    const x=(i*59.7)%width,y=55+i*7.37%22, len=3+i*7%11;
    const color=Math.abs(x-(boat?121:light?22:54))<13?(i%3?paper:"#cc8742"):blue;
    cut(color,`M${x} ${y}l${len} -.6 -1.5 1.2 -${len+2} .2Z`);
  }
  if(light) {
    cut(ink,"M16 66L19 58 31 54 44 53 60 49 84 54V70L59 64 45 68Z");
    cut(paper,"M37 53L40 23H50L54 53ZM56 51V40L65 34 74 40V51Z");
    cut(red,"M54 41L65 31 77 41H73L65 35 58 41Z");
    cut(ink,"M35 23H55L51 27H39ZM37 15L45 8 53 15 51 16V23H39V16Z");
    rect(paper,42,16,6,6);
    rect(ink,41,43,4,10);
    rect(ink,45,30,2,4);
    rect(ink,62,42,4,5);
  } else if(boat) {
    cut(ink,"M13 44L119 48 155 43 152 58 44 65 26 60Z");
    cut(red,"M25 57L146 55 130 61 39 64Z");
    cut(paper,"M13 43L68 38 144 43 155 42 153 48 81 49 22 51Z");
    cut(paper,"M42 42L50 22H89L95 45Z");
    cut(ink,"M45 25L47 20 112 22 115 24ZM47 36L52 26H61V36ZM64 26H74V36H64ZM77 26H87L90 36H77Z");
    rect(ink,72,8,2,14);
    rect(ink,68,12,10,1);
    rect(ink,108,22,1.3,21);
    for(let i=0;i<3;i++) rect(red,116+i*9,37-i%2*4,8,6+i%2*4);
    cut(ink,"M17 44L26 30 25 44ZM73 11L135 42 131 42Z");
  } else {
    cut(ink,"M6 48Q40 57 81 49L65 60H20ZM31 52L32 16 34 52ZM53 53L54 8 56 53Z");
    cut(paper,"M8 47L30 20 27 49ZM35 48L35 25 51 45ZM57 48V11Q63 34 77 46Z");
    cut(red,"M27 58L70 55 64 59H29Z");
  }
  for(const [x,y] of [[10,16],[19,12],[13,22]]) {
    g.save();
    g.translate(x,y);
    cut(ink,"M0 0Q3 -1 5 1Q7 -2 11 -1Q7 0 5 3Z");
    g.restore();
  }
  g.restore();
  g.fillStyle=ink;
  g.textAlign="center";
  g.font="bold "+(boat?17:10)+"px Georgia, serif";
  g.fillText(s.text.toUpperCase(),cx,94,width-11);
  g.fillStyle=red;
  g.font="bold 6px Arial, sans-serif";
  g.fillText(boat?"MAPLE HARBOR  •  MUSEUM OF ART":"COASTAL PRINTS",cx,103,width-12);
  g.restore();
  return true;
}
