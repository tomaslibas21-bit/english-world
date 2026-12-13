import * as T from "three";
import type { BirdPose } from "./puppets";

export function tide() {
  return { dizzy: 0, bank: false, level: 0, crest: -.35, height: 0, width: .22, ride: false, wake: 0,
    ring: 0, ringX: .3, ringY: .45, spray: 0, sprayX: .5, sprayY: .3, streak: 0, shadow: 0 };
}
export type Tide = ReturnType<typeof tide>;

const colors = ["#15b6b9","#89efdf","#fffce9","#0797aa","#c6ffef","#087d90","#e7ae6a","#ffe190","#ff9c26"].map(c => new T.Color(c));

// Opaque ribbons, one draw. The same crest function drives the deck at
// both ends of the leaf, the chalk line of foam, and the trough immediately behind.
export class Water {
  private positions = new T.BufferAttribute(new Float32Array(900*9),3).setUsage(T.DynamicDrawUsage);
  private shades = new T.BufferAttribute(new Float32Array(900*9),3).setUsage(T.DynamicDrawUsage);
  mesh = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  private n = 0;
  constructor() {
    this.mesh.geometry.setAttribute("position", this.positions);
    this.mesh.geometry.setAttribute("color", this.shades);
    this.mesh.frustumCulled = false;
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
  private point(x: number, y: number, z: number, color: number) {
    const { r,g,b } = colors[color];
    this.positions.setXYZ(this.n,x,y,z);
    this.shades.setXYZ(this.n++,r,g,b);
  }
  private dash(x: number,y: number,z: number,rx: number,ry: number,color: number,tilt = 0) {
    const dy = rx*tilt;
    this.point(x-rx,y-dy,z,color); this.point(x,y+ry,z,color); this.point(x+rx,y+dy,z,color);
    this.point(x-rx,y-dy,z,color); this.point(x,y-ry,z,color); this.point(x+rx,y+dy,z,color);
  }
  pose(t: number, aspect: number, water: Tide, bird: BirdPose) {
    this.n = 0;
    const { level, height, crest, width, ring, wake, spray, streak } = water;
    const top = (u: number) => {
      const d = (u - crest) / width;
      const shore = water.bank ? .235 * T.MathUtils.smoothstep(u,.417,.58) : 0;
      return level - shore + height * Math.exp(-d*d*(d < 0 ? 1 : 2.8)) + .009*Math.sin(13*u-3*t);
    };
    if (level > 0) {
      if (water.ride) {
        const d = bird.size * .32 / aspect;
        const l = top(bird.x - d), r = top(bird.x + d);
        bird.y = (l + r) / 2 + bird.size*.048;
        bird.roll = Math.atan2(r-l,2*d*aspect);
      }
      const cols = 66;
      const edge = (i: number, row: number) => {
        const u = (i / cols - .5) * 1.14 + .5;
        const h = top(u), y = h-.009*Math.cos(45*u-4*t);
        const yy = row===0 ? h+.033 : row===1 ? y : row===2 ? y-.016 : row===3 ? y-.062 : -.1;
        const z = row===0 ? -.17 : row===1 ? -.09 : row===2 ? -.06 : row===3 ? .22 : .32;
        this.point((u-.5)*aspect,yy,z,[1,2,4,0,3][row]);
      };
      for(let i=0;i<cols;i++) for(let j=0;j<4;j++) {
        edge(i,j);edge(i+1,j);edge(i,j+1);edge(i,j+1);edge(i+1,j);edge(i+1,j+1);
      }
      for(let i=0;i<35;i++) {
        const u = (i*.391+.056*t)%1;
        const y = top(u)-.092-(i%10)*.029;
        if(y>0) this.dash((u-.5)*aspect,y,.34,.02+.014*(i%5),.004,i%4===0 ? 4 : 0);
      }
    }
    const bx = (bird.x-.5)*aspect;
    if (water.shadow) this.dash(bx,water.shadow,-.15,bird.size*.67,.035,6);
    if (ring>0) {
      for(let i=0;i<60;i++) {
        const a=i*Math.PI/30 + t*1.6;
        if (i%10>7) continue;
        const r = ring*(i%10===7 ? .98 : 1);
        const x = (water.ringX-.5)*aspect+Math.cos(a)*r;
        const y = water.ringY+Math.sin(a)*r*.48;
        this.dash(x,y,-.28,.062*r*Math.abs(Math.sin(a))+.002,.011,i%3 ? 2 : 1,-.48*Math.cos(a)/(Math.sign(Math.sin(a)) * Math.max(.08,Math.abs(Math.sin(a))) || .08));
      }
    }
    if (water.dizzy > 0) {
      // Three glints revolve in depth, trailing the spin.
      for (let i=0; i<3; i++) {
        const a = (t-35.5)*5.82 + i*2*Math.PI/3;
        const x = bx+.184*Math.cos(a), y=.773+.042*Math.sin(a);
        const size = (.032+.008*Math.sin(a))*water.dizzy;
        this.dash(x,y,.19*Math.sin(a),size*.38,size*1.35,8);
        this.dash(x,y,.19*Math.sin(a),size,size*.4,8);
      }
    }
    if(wake>0) for(let i=0;i<18;i++) {
      const u=(i*.373+t*1.86)%1;
      this.dash(bx-bird.size*(.4+u*.58),bird.y-.012+(i%3-1)*u*.064,.14,.083*(1-u)*wake,.009,2);
    }
    if(spray>0 && spray<1) for(let i=0;i<17;i++) {
      const u = (i+.5)/17, dx = Math.cos(u*Math.PI);
      const x = (water.sprayX-.5)*aspect + dx*spray*.57;
      const y = water.sprayY+spray*(1.23+.085*(i%5)-dx*dx*.51)-spray*spray*1.63;
      this.dash(x,y,.38,.012*(1-spray),.03*(1-spray),i%2?2:1,dx*.42);
    }
    if (streak > 0) {
      // Anchor the spray to the launch point. The last ribbons
      // hang for a beat after the board clears the top of the picture.
      const foot = .213 + .87*T.MathUtils.smoothstep(t,43.34,43.87);
      for (let i=0; i<7; i++) {
        const top = bird.y - .03 - (i%3)*.035;
        const span = top - foot - (i%2)*.064;
        if (span <= 0) continue;
        const x = bx + (i-3)*.045, y = top-span;
        const rx = (.008+.005*(i%2))*streak;
        const dx = span*(aspect>1.5?.1:.067)*aspect;
        this.point(x-rx,top,-.14,2); this.point(x+rx,top,-.14,2);
        this.point(x+dx,y,-.14,i%2 ? 1 : 7);
      }
    }
    this.mesh.visible = this.n>0;
    this.mesh.geometry.setDrawRange(0,this.n);
    for(const a of [this.shades,this.positions]) {
      a.clearUpdateRanges(); a.addUpdateRange(0,this.n*3); a.needsUpdate = true;
    }
  }
}
