import { rng, type Kit, type Piece, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";

// Virginia creeper runs between two windows, forks at the floor joists,
// and curls over a sill. Its five pointed leaflets meet at one stalk.
export function creeper(k:Kit,on:Piece,base:number) {
  const start=k.pieces.length, origin=k.place([0,base,0]), right=k.place([1,base,0]);
  const across=right.p.map((v,i)=>v-origin.p[i]),outward=[-across[2],0,across[0]];
  const r=rng(182), bark=hex("#563828");
  const colors=["#762327","#8d2425","#a63023","#af3924","#bc4725","#74352b","#806635"].map(hex);
  function spray(p:V3,length:number,angle:number,shade:number,pc:boolean) {
    const rim:[number,number][]=[[0,0]], axes:number[]=[];
    const point=(a:number,s:number)=>rim.push([Math.cos(a)*s,Math.sin(a)*s]);
    for(let i=-2;i<=2;i++) {
      const a=i*.837+angle+.1*r(), size=length*(1.07-.122*Math.abs(i))*(.85+.246*r());
      axes.push(a);
      point(a-.334,size*.207);
      point(a-.294,size*.612);
      point(a,size);
      point(a+.295,size*.562);
    }
    const lean=.08+.41*r(), roll=(r()-.5)*.68;
    k.poly("buntingCloth",p,[1,0,roll],[0,1,-lean],rim,[],{
      tint:mul(colors[shade],.73+.55*r()),lm:1.6,pc,noCast:pc,fine:pc,
    });
    // The thin sides fold away from the midrib. Turn the tip towards
    // the street so each leaflet catches the sun at a different angle.
    const leaf=k.pieces[k.pieces.length-1];
    for(let i=1;i<rim.length;i++) {
      const a=axes[(i-1)>>2],corner=(i-1)%4;
      const tip=corner===2, side=corner===1?-.389:corner===3?.375:0;
      const bend=tip?.144*Math.sin(3*a+length*21)+.069:side?-.054:0;
      const along=-side*Math.sin(a)-bend*Math.cos(a);
      const up=side*Math.cos(a)-bend*Math.sin(a);
      const at=i*3;
      for(let j=0;j<3;j++) {
        leaf.pos[at+j]+=outward[j]*length*bend;
        leaf.nor[at+j]+=across[j]*along+(j===1?up:0);
      }
      const n=Math.hypot(leaf.nor[at],leaf.nor[at+1],leaf.nor[at+2]);
      for(let j=0;j<3;j++) leaf.nor[at+j]/=n;
    }
  }
  function cane(path:V3[],radius:number,width:number,age:number) {
    k.tube("wood",path,t=>radius*(1-.79*t),5,{tint:bark,lm:2,rot:true});
    for(let j=1;j<path.length;j++) {
      const [x,y,z]=path[j-1], [ex,ey,ez]=path[j], dx=ex-x,dy=ey-y,dz=ez-z;
      const n=Math.ceil(Math.hypot(dx,dy)/.067);
      for(let i=1;i<=n;i++) {
        const t=i/n, a=x+dx*t, b=y+dy*t, c=z+dz*t;
        if(b<.283) continue;
        const side=i%2?1:-1, spread=width*side*(.14+.92*r());
        const h=.025+r()*.13, out=.056+.124*r();
        const p:V3=[a+spread,b+h,c+out], short=i%3===0;
        k.rect("wood",[a,b,c],[spread,h,out],[-.008,.009*side,0],{tint:bark,lm:.7,pc:short,fine:short,noCast:true});
        const shade=r()<(b<1.6?.18:.047)?5+Math.floor(2*r()):Math.floor(Math.min(4,age+3.46*r()));
        spray(p,(.161+.132*r())*(short?.86:1),-1.6+.83*side*r(),shade,short);
      }
    }
  }
  const fork:V3=[4.45,2.38,.118], elbow:V3=[4.36,3.38,.156];
  cane([[4.33,0,.089],[4.4,.51,.077],[4.23,1.27,.082],[4.33,1.94,.104],fork,elbow,
    [4.57,3.91,.121],[4.35,4.48,.136],[4.44,4.79,.129]],.027,.352,0);
  cane([fork,[4.17,2.83,.148],[3.62,3.26,.147],[3.21,4.12,.166],[2.67,4.42,.253],[2.32,4.38,.247]],.019,.282,.3);
  cane([elbow,[3.79,3.68,.22],[3.72,4.45,.175],[3.26,4.92,.17]],.013,.296,.86);
  cane([[4.4,.51,.077],[4.757,1.18,.136],[4.72,1.97,.121],[4.941,2.85,.221],
    [5.57,3.54,.207],[5.551,3.99,.243],[6.084,4.285,.23],[6.542,4.907,.244]],.021,.336,.39);
  cane([fork,[4.691,2.96,.171],[4.76,3.519,.158],[5.18,4.182,.135],[5.084,4.83,.174],[5.52,5.08,.177]],.017,.322,.48);
  cane([[3.62,3.26,.147],[3.25,3.48,.154],[2.94,3.925,.209],[2.59,3.803,.257]],.012,.17,.37);
  cane([[4.76,3.519,.158],[4.97,3.803,.205],[5.53,4.087,.271],[5.966,3.948,.299]],.014,.212,.53);
  cane([[4.23,1.27,.082],[3.96,2.41,.148],[3.59,2.82,.129],[3.28,3.37,.16]],.012,.192,.45);
  cane([[4.72,1.97,.121],[5.23,2.42,.111],[5.418,2.93,.137],[5.79,3.13,.207]],.013,.199,.71);

  // Two old runners, close to the blocks at the foot of the wall.
  for(const s of [-1,1]) {
    const toe:V3=[4.33+s*.327,.165,.099];
    k.tube("wood",[[4.4,.51,.077],[4.39+s*.068,.251,.094],toe,[4.33+s*.505,.094,.09]],.01,5,{tint:bark,lm:1});
    for(let i=0;i<8;i++) {
      const t=i/8,x=4.39+s*(.068+.26*t)-.06*t, y=.251-.086*t;
      const p:V3=[x+.109*s*r(),y+.046+.102*r(),.171+.126*r()];
      k.tube("wood",[[x,y,.097],p],.004,3,{tint:bark,lm:.7,pc:i%2===0,noCast:true});
      spray(p,.142+.058*r(),-1.6+s*r(),i%3,i%2===0);
    }
  }

  // The leaflets lie against the boards. Share the wall's light between
  // the casings instead of baking a patch for each little leaf and stalk.
  for(const p of k.pieces.splice(start)) {
    for(let i=0;i<p.pos.length;i+=3) {
      const along=(p.pos[i]-origin.p[0])*(right.p[0]-origin.p[0])+
        (p.pos[i+2]-origin.p[2])*(right.p[2]-origin.p[2]);
      p.st[i/3*2]=Math.min(5.62,Math.max(3.05,along))/on.w;
      p.st[i/3*2+1]=Math.max(0,p.pos[i+1]-origin.p[1])/on.h;
    }
    k.loose.push({p,on});
  }
}
