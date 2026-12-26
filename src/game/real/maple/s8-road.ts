// Station Road. The apron of each business stops short of the road.
// Keep the two crossings, the field gate and the road to the church open.
import { rng, type Kit } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { patch, type P2 } from "@/game/real/town/ground";
import { ground } from "@/game/real/town/patina";
import { wall } from "./s4-boatyard";

export function stationRoad(k:Kit) {
  const r=rng(843), rock=hex("#c5c2b9");
  for(const [a,b] of [[-111,-80],[-78,-71.8],[-68.2,-62.2],[-58.4,-48],[-41,-28.3],
    [-10,-6.5],[6.5,27.5],[34.5,48.2],[63.8,68.2],[71.8,73.75],[78.25,106],
    [108,114.4],[116.6,125.94]]) {
    const n=Math.ceil((b-a)/1.78);
    let left=a;
    for(let i=1;i<=n;i++) {
      const right=i===n?b:a+(i+.29*(r()-.5))*(b-a)/n, h=.139+r()*.009;
      const shape:P2[]=[[.073,.014],[.07,h-.021],[.046,h],[-.148,h-.003],[-.156,.085]];
      const o={lm:4,tint:mul(rock,.83+r()*.34)};
      k.extrude("granite",[right,0,80],[left,0,80],shape,o);
      for(const x of [left,right]) k.poly("granite",[x,0,80],[0,0,-1],[0,1,0],shape,[],{...o,flip:x===left});
      left=right+.006;
    }
  }

  // The continuation beside the playing field rises 8 cm over the first
  // seven metres. It meets the outer road's own pavement at the town line.
  for(const s of [-1,1]) {
    const z=76+4*s;
    for(const [a,b] of [[126,133],[133,141],[143,156],[156,166],[168,181.98]]) {
      const n=Math.ceil((b-a)/1.94);
      for(let j=0;j<n;j++) {
        const x=a+(b-a)*j/n,u=x+(b-a)/n-.006;
        const h=.143+.081*Math.min(1,((x+u)*.5-126)/7);
        k.box("granite",(x+u)/2,.016,z+s*.068,u-x,h-.016,.232,
          {tint:mul(rock,.81+.32*r()),lm:3,skip:"b"});
      }
    }
  }

  // Wider wheel swing at the road. Taper down to the actual gate posts.
  for(const [x,z,half,flare] of [[-60.2,87.5,1.34,.66],[-44.5,88.51,2.24,1.29],
    [-19.15,82.01,8.35,.76],[31,88.61,2.19,1.33],[56,81.01,7.44,.36],
    [76,84.63,1.42,.84],[115.5,82.81,.76,.35]]) {
    const d=z-80, side=(s:number):P2[]=>Array.from({length:9},(_,i)=>{
      const t=i/8;
      return [x+s*(half+flare*(1-t)**3+.18*(r()-.5)),80+t*d];
    });
    const l=side(-1), u=side(1);
    patch(k,"hammered",[...l,...u.reverse()],.111,3,[.74,.705,.637]);
    // The usual path tint is red dirt. On grey stone the worn centre
    // is cooler, with two narrow tracks running into each bay.
    ground(k,"path",x,80+d/2,2*half,d,{y:.114,seed:x,k:.67,tint:[.91,.924,.941]});
    if(half>1.8) for(const offset of (half>6?[-4.7,2.2]:[0])) {
      const rot=Math.PI/2+.03*r();
      for(const wheel of [-.792,.792]) {
        ground(k,"tyre",x+offset+wheel,80+d*.5,d,.31,{y:.116,seed:x+offset+wheel,rot,k:.83});
      }
    }
    // A few bits of broken granite kicked out of the tracks.
    for(let i=0;i<38;i++) {
      const t=r(), a=x+(i%2?1:-1)*(half+flare*(1-t)**3+r()*.54-.27), size=.018+r()*.057;
      k.at(a,.093-(i%3)*.004,80.11+(d-.19)*t,r()*6,()=>k.box("granite",0,0,0,size,.023+r()*.019,size*.71,
        {lm:1,fine:true,pc:true,tint:mul(rock,.35+r()*.91)}));
    }
  }

  // Remnants of the old field boundary against the solid sides of the
  // boat storage and the service bay. Nothing crosses the space between yards.
  for(const [x,z,len] of [[-29.18,84.55,5.91],[63.73,87.62,5.91]]) {
    k.at(x,0,z,-Math.PI/2,()=>wall(k,0,0,len));
  }
}
