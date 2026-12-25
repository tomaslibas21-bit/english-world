// The English theme has no overrides for these two boards. Fill them from the same till as the conversation.
import { DRINKS, FOODS, cafe, itemPrice } from "@/content/situations/s72-cafe";
import { boardText, fit, HAND, SCRIPT, slate } from "@/game/real/rooms/letters";
import { framed } from "@/game/real/rooms/furniture";
import { rng } from "@/game/real/kit";
import { type Draw, type RoomSet } from "@/game/real/rooms/set";
import { HARBOR as C } from "./in-parts";

const entities = [...DRINKS,...FOODS];
const nameOf = (id: string)=>entities.find(e=>e.id===id)!.en.replaceAll(" | "," ").replace(/^./, c=>c.toUpperCase());
const dollars=(p: number)=>"$"+(p/100).toFixed(2);
export function cafePrice(id: string,size?:string) {
  return itemPrice({cat:FOODS.some(f=>f.id===id)?"food":"drink",id,qty:1,size});
}
export function cupBoard(key:"SUNNY CUP · DRINKS"|"FOOD") {
  const given=boardText(key);
  if (given.length>1) return given;
  if (key==="FOOD") return [given[0],...FOODS.filter(e=>!e.attrs?.generic).map(e=>nameOf(e.id)+"|"+dollars(cafePrice(e.id)))];
  const sizes=cafe.entities!.size, extras=cafe.entities!.milk.filter(e=>e.attrs?.extra);
  const rows=DRINKS.filter(e=>e.attrs?.sized&&!e.attrs.generic).map(e=>nameOf(e.id)+"|"+sizes.map(s=>dollars(cafePrice(e.id,s.id))).join(" · "));
  const tea=DRINKS.filter(e=>e.id.endsWith("_tea")).map(e=>e.en.split(" | ")[0]);
  return [given[0],"|"+sizes.map(e=>e.en).join(" · "),...rows,
    ["espresso","flat_white"].map(nameOf).join(" · ")+"|"+["espresso","flat_white"].map(id=>dollars(cafePrice(id))).join(" · "),
    nameOf("tea")+" ("+tea.join(", ")+")|"+dollars(cafePrice("tea")),
    extras.map(e=>e.en.split(" | ")[0]).join(", ").replace(/, ([^,]+)$/," or $1").replace(/^./,c=>c.toUpperCase())+" milk|+"+dollars(extras[0].attrs!.extra),
    "Iced drinks|+"+dollars(itemPrice({cat:"drink",id:"latte",qty:1,temp:"iced"})-cafePrice("latte"))];
}

// Chalk sizes and dollars in columns. Wipe marks and chalk dust come from the room's usual slate.
function writeBoard(words: string[],drinks: boolean): Draw {
  const [title,...rows]=words;
  const chalk=slate("",[],{bg:"#1e2021",accent:"transparent",seed:drinks?18:32});
  return (g,w,h)=>{
    chalk(g,w,h); const q=rng(14);
    g.textBaseline="middle";g.textAlign="center";g.fillStyle="#fff6e3";
    const text=title.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
    fit(g,text,.5*w,.116*h,.8*w,h*.127,SCRIPT);
    g.lineWidth=.003*h;g.lineCap="round";g.strokeStyle="#d8bb8e";
    for (const s of [-1,1]){
      g.beginPath();g.moveTo(w*(.5+s*.026),h*.21);g.bezierCurveTo(w*(.5+s*.113),h*.17,w*(.5+s*.205),h*.238,w*(.5+s*.3),h*.201);g.stroke();
    }
    const step=h*.73/rows.length;
    rows.forEach((row,i)=>{
      const [a, b] = row.split("|"),y=h*.232+step*(i+.48)+q()*.001*h,px=step*(drinks ? .985 : .85);
      const cols=b?.split(" · ")??[];
      g.fillStyle="#f5f2e7";g.textAlign="left";
      if (a) fit(g,a,w*.053,y,w*(cols.length===3 ? .42 : cols.length===2 ? .55 : .694),px,HAND);
      const end=g.measureText(a).width+w*.067;
      let start=w*.94;
      g.fillStyle=a?"#f5dab0":"#cddccf";
      if (cols.length===3){
        g.textAlign="center";
        cols.forEach((v,j)=>fit(g,v,w*(.556+j*.16),y,w*.148,a?px:px*.91,HAND));
        start=.48*w;
      }else if (b){
        g.textAlign="right"; fit(g,b,.94*w,y,w*(cols.length===2 ? .316 : .17),px,HAND);start-=g.measureText(b).width;
      }
      if (a&&b){
        g.fillStyle="#eee1c566";
        for (let x=end;x<start-.02*w;x+=w*.014)g.fillRect(x,y+px*.26,h*.0035,h*.0035);
      }
    });
    for (let i=0;i<w*h/89;i++){g.fillStyle=i%2?"#15141648":"#f2ebde08";g.fillRect(w*q(),h*q(),q()*2,1.8);}
  };
}
export function cafeBoard(R: RoomSet,x: number,y: number,w: number,h: number,key:"SUNNY CUP · DRINKS"|"FOOD") {
  framed(R.k,x,y,w,h,R.pic(w,h,writeBoard(cupBoard(key),key!=="FOOD"),430),C.walnut,{f:.058});
}
