// The stalls on the west and north sides sell syrup and comb honey by the jar.
import type { Kit } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { SIGNS } from "@/game/real/town/lists";

export function preserves(k:Kit,x:number,y:number,z:number,syrup:boolean,r:()=>number) {
  k.at(x,y,z,0,()=>{
    const size=syrup?.19:.134;
    const glass=hex((syrup?["#995120","#793515","#532b18"]:["#d69a37","#da7917","#a35421"])[1+Math.sign(x)]);
    const paper=hex(x<0?"#f0dfab":x>0?"#c7af84":"#e0c58d");
    for(const j of [0,1]) {
      const row=.129-.307*j, rise=(x>0?.068:x<0?.145:.113)*j;
      if(j) k.box("wood",0,0,row,.96,rise,.273,{lm:3,tint:hex("#98724b")});
      const n=j?(x>0?2:4):x<0?3:5;
      for(let i=0;i<n;i++) {
        const a=(i-(n-1)/2)*size+(r()-.5)*.021;
        k.at(a,rise,row+r()*.034,r()*.32-.16,()=>{
          const c=mul(glass,.82+r()*.27),h=syrup?.224:.149;
          k.lathe("gloss",0,0,0,syrup?[[.044,0],[.056,.009],[.057,.128],[.052,.158],[.024,.192],[.02,h]]:
            [[.043,0],[.052,.009],[.051,.117],[.043,.128],[.043,h]],9,{lm:2,tint:c,fine:true});
          const d=syrup?.026:.048;
          k.lathe("lampBrass",0,h,0,[[d,0],[d,.017],[0,.018]],9,{lm:1,tint:hex("#bd8c3d"),fine:true});
          k.lathe("cloth",0,.039,0,[[syrup?.058:.052,0],[syrup?.058:.052,syrup?.084:.057]],9,
            {lm:2,tint:paper,fine:true,noCast:true});
          if(!j) SIGNS.push({...k.place([0,syrup?.082:.068,syrup?.061:.055]),w:.069,h:.034,
            text:syrup?"MAPLE":"HONEY",font:"serif",bg:"#e0c58d",fg:"#592718",edge:"#e0c58d"});
          if(syrup) k.tube("gloss",[[.027,.179,0],[.053,.206,0],[.049,.229,0],[.019,.22,0]],.007,5,
            {tint:c,lm:1,fine:true,pc:true});
        });
      }
    }
  });
}
