import { rng } from "@/game/real/kit";
import type { Sort } from "@/game/real/green/sorts";
import type { Bed } from "@/game/real/plants";

// Soft growth only. The mown strip beside the kerb, the field gate and
// the garage and barn approaches stay clear. Separate seeds per stand so
// the phone can omit a few secondary stems without moving the others.
export function verges(groups:Map<string,Sort>,pc:boolean,beds:Bed[]) {
  function drift(x:number,z:number,length:number,depth:number,y=.1,flowers="harbor-aster",turn=false) {
    const r=rng(Math.round(1021*x+73*z));
    for(let i=0;i<length*1.31;i++) {
      const t=r(), a=(t-.5)*length, b=(.26*Math.sin(t*7)+.4*(r()-.5))*depth;
      const tall=(.21+.31*r()+Math.sin(Math.PI*t)*.24)*(.86+.14*Math.sin(x+z));
      for(let j=0;j<4;j++) {
        const u=a+.39*(r()-.5),v=b+.49*depth*(r()-.5);
        const X=x+(turn?v:u),Z=z+(turn?u:v);
        const name=j===0 && i%3===0 ? (i%12===6?"white":flowers) : "grass";
        const s=(.74+.45*r())*tall,w=.45+s*.86,yaw=6.28*r(),light=.59+r()*.47;
        if(!pc && j===3) continue;
        groups.get(name)!.places.push({p:[X,y-.006,Z],yaw,
          s:name==="grass"?[w,s,w*.81]:[.79+s*.31,.58+s,.68+s*.42],
          near:name==="grass"?.93:.67,tint:[light,name==="grass"?.035:-.064]});
      }
    }
  }

  // Sweep up from the shoulder to the foot of the split fieldstone.
  for(const [x,z,len,d] of [
    [-105,82.64,8,2],[-91,83.37,11,2.1],[-83,81.89,4,.72],[-74.48,83.1,3,1.8],
    [-67.5,86.29,8,.8],[-64.4,82.08,3.8,1.12],[-52.8,86.46,9,.66],
    [-51.67,82.72,6,1.96],[-36.2,86.32,9.3,.8],[-33,82.77,6,1.06],
    [-29.78,81.45,2,.75],[-8.23,82.69,2.84,1.15],[-7.54,87.33,2.94,1.25],
    [7.28,84.12,3,1.9],[16.27,82.7,9.1,1.8],[22,86.23,10,1.1],
    [25.84,81.87,2.41,.63],[39.9,86.22,10,1.04],[38.1,82.42,4.8,1.1],
    [45.7,82.83,4.2,1.82],[65.4,82.18,2.87,.91],[71.94,83.83,2.68,.56],
    [81.44,83.81,5.71,.66],[88,82.12,4.86,.89],[94.38,85.45,12,2.7],
    [102,82.46,5.32,1.36],[110.3,83.04,3.61,1.71],[120.7,82.08,6.51,.64],
  ]) drift(x,z,len,d);
  // Asters run down both sides of the gravel. Low at the mouth of a
  // drive, taller where the mower cannot get between the apron and wall.
  for(const [x,z] of [[-28.54,81.48],[-9.87,81.34],[47.62,81.25],[64.37,81.42],
    [35.34,81.24],[26.85,83.17],[-41.03,84.84],[-48.57,83.19],[80.69,82.04]]) {
    drift(x,z,1.21,.52);
    for(let i=0;i<3;i++) {
      groups.get("harbor-aster")!.places.push({p:[x+.24*(i-1),.096,z+.21*Math.sin(x+i)],
        s:.83+.22*i,yaw:i*2.7+x,near:.73,tint:[.91+.14*i,-.028]});
    }
  }
  for(const [x,z,len] of [[-30.03,88.25,8.48],[-8.12,88.71,7],[47.81,88.65,8.23],
    [64.45,88.19,7.44],[84.99,89.41,6],[110.93,90.13,9.52],[-5.72,94.46,7],[6.68,94.39,5]]) {
    drift(x,z,len,.72,.1,"harbor-aster",true);
  }
  for(const [x,z,s] of [[-72.3,86.14,1.2],[-53.36,86.03,.96],[-30.33,89.5,1.31],
    [-7.93,89,1.17],[16.8,86.28,1.33],[17.71,85.95,.77],[46.92,86.64,1.25],
    [65.5,91.92,1.38],[85.8,86.12,.87],[90,87,1.53],[91.11,87.23,1.17],[110,93,1.23]]) {
    groups.get("rhody")!.places.push({p:[x,.096,z],s,yaw:x,near:.67});
  }

  // The cut by the playing field, with gaps at both goals, the bleachers
  // and the two open doors of the workshop.
  for(const [x,z,len,d] of [[133.21,70.54,10,.89],[149,69.72,7.3,1.2],[165.2,70.11,9.42,1.42],
    [177.54,69.7,5.53,1.4],[134.74,48.66,4,.55],[146,47.78,8.94,.97],[172.77,47.2,7.25,1.36],
    [151.14,83.5,12,1.53],[166.76,82.08,4.27,1.4],[175.63,84.86,7,2.1]]) drift(x,z,len,d);
  drift(138.11,54.64,6,.83,.1,"white",true);
  drift(178.25,62.76,8,1.42,.1,"harbor-aster",true);

  // A low fringe inside the airport fence. Run some right up the side of
  // the terminal but leave the centre of the grass walk and the sightline
  // over the runway open.
  for(const [x,z,n,d] of [[171.05,-26.91,4,.78],[171.09,-14,8,.84],[171.37,3,7,1.01],
    [179.1,-21.56,6.12,1.14],[179.76,-4,9.8,1.63],[179.78,11.31,7.3,1.72]]) {
    drift(x,z,n,d,.14,"white",true);
  }
  for(const [x,z,n,d] of [[138.83,-30.79,4.45,.59],[151.41,-30.86,8.09,.77],
    [165.77,-30.67,4.61,.39],[140.11,15.14,9.53,.81],[162,15.42,10,1.03],
    [127.37,27.23,9.37,2.1],[146.43,28.29,11,1.4],[171.04,27.23,8,1.74],
    [116.54,23.89,6.92,1.63],[82.2,26.29,7.43,.95],[89.76,28.39,3,1.17]]) {
    drift(x,z,n,d,.14);
  }
  drift(102.26,3.8,3.71,.31,.14,"white",true);
  drift(96.3,13.43,3.57,.32,.14,"white");
  drift(100.9,13.13,3.15,.85,.14);
  drift(93.76,12.33,1.76,.66,.14,"harbor-fern",true);
  drift(94.46,10.05,2.4,.28,.14);
  drift(88.77,26.37,4.46,.75,.14,"white");
  drift(105.4,26.69,3.56,.75,.14,"harbor-aster",true);
  for(const [x,z,n,d] of [[163.12,-61.41,7.1,1.22],[176.31,-59.76,7.25,1.33],
    [169.3,-52.38,11.98,2.67],[161.23,-48.17,4.41,1.64]]) drift(x,z,n,d);

  // Two sides of the short brick path from the pond. Leave sight of
  // the mill and room for the picnic table and chairs on the far side.
  drift(116.02,-46.17,1.72,.69,.14,"white");
  drift(120.33,-45.26,2.04,.73,.14,"harbor-fern");
  drift(126.63,-47.18,3.98,.86,.14,"white");
  // A mulched border beside the bike rack. Keep the full width of
  // Sproutly's doorway clear right across the grass to the pond.
  beds.push([131.72,-58.06,1.74,.94,-.13]);
  drift(131.32,-58.14,1.86,.68,.14);
  groups.get("harbor-hydrangea")!.places.push({p:[132.42,.136,-57.84],s:.93,yaw:.7,near:.56,tint:[.83,-.04]});

  // Shrubs by the foundation, ferns under the paling. No stems in front
  // of gates or along the path to the party.
  for(const [x,z,n,d] of [[-90.52,66,8.9,.86],[-79.87,66.61,4.93,1.25],[-54.9,60.68,6.8,.85],
    [-26.53,68.07,2.71,.29],[-12.25,68,4.76,.36],[12.12,58.21,4.97,.78],[21,61.34,8.3,1.39],
    [32.74,66.82,5.98,.65],[53.34,66.94,2.32,.89],[61.05,66.81,2.81,.61],
    [89.72,67.86,8.6,.68],[100.75,67.55,5.36,.74],[111.07,67.79,4.37,.64],
    [117.98,47.51,5.92,1.08],[119.02,65.76,8.11,1.52]]) drift(x,z,n,d,.14,"white");
  drift(38.56,67.17,2.78,.44,.14);
  drift(48.78,67.36,5.84,.77,.14);
  drift(-62.43,64.28,7.03,.22,.14,"harbor-fern",true);
  drift(-45.56,65.82,4.92,.31,.14,"white",true);
  drift(-50.35,68.12,6.17,.56,.14);
  // The fences stand almost on the walk. Train a few shoots up the
  // boards from the grass seam and stop short of the gate and top rail.
  for(const [x,z,w,h] of [[-35.64,68.76,.86,.37],[-34.82,68.76,.61,.22],
    [-26.84,68.76,.81,.26],[-17.18,68.76,.97,.4],[-15.98,68.76,.8,.29],
    [86.32,68.81,.81,.3],[101.44,68.81,1,.36],[102.11,68.81,.68,.23],[111.91,68.81,.74,.38]]) {
    groups.get("harbor-vine")!.places.push({p:[x,.14,z],yaw:0,s:[w,h,.6],near:.69,tint:[.68,.041]});
  }
  for(const [x,z,n] of [[-99.31,50.9,7.1],[-99.15,61.26,4.3],[-62.41,52.89,7.16],
    [-37.31,63.27,4.39],[63.77,61,6.7],[64.12,52.64,4.07]]) drift(x,z,n,.73,.14,"harbor-fern",true);
  for(const [x,z,s] of [[-99,48.67,.96],[-99.55,49.29,1.26],[-99.39,59.74,1.03],
    [-96.36,66.18,1.27],[-82.51,66.45,1.13],[-62.49,57.16,.85],[23.36,61.12,1.33],
    [25.32,61.65,.86],[63.96,63.24,1.02],[64.29,52,1.33],[89.13,67.57,1.11],[112.66,67.67,1.09],
    [120.48,-44.86,.94],[126.54,-46.73,1.23],
    [-62.38,66.85,.78],[-45.41,64.92,1.12],[-49.82,67.82,1.18],
    [116.54,49.64,1.34],[83.91,26.87,.86],[128.54,27.05,1.19],[150,15.33,1.36],
    [163.7,15.56,1.43],[144,-30.78,.74],[152.1,-30.79,.93],[171.25,3,1.1],[171.31,-24.83,1.24]]) {
    groups.get("harbor-hydrangea")!.places.push({p:[x,.136,z],s,yaw:x,near:.56,tint:[.83,-.04]});
  }
}
