// The strings stay up through the end of the market season.
import * as THREE from "three";
import type { V3 } from "@/game/real/kit";
import type { Tier } from "@/game/real/materials";
import { GUST_GLSL } from "@/game/real/wind";
import { PAPEL } from "@/game/real/town/props";

/** Something that hangs between two points: `aHang` = how far along (0 to 1), how deep the string sags there (m), its own beat, how far below the string (m); `aAcross` = the way it swings (x, z). */
export const HANG = `${GUST_GLSL} uniform float uTime; attribute vec4 aHang; attribute vec2 aAcross;
  float hangGust, hangLee; vec2 hangTurn(vec3 at){ float t = uTime, s = aHang.z * 6.283, g = gustAt(at.xz, t), lee = dot(aAcross, vec2(.8336, .5524)); hangGust = g; hangLee = lee; float w = 2.7 + .5 * sin(s * 3.);
    float a = lee * .85 * g * g + (.05 + .20 * g) * sin(t * w + s + aHang.x * 1.7) + .07 * g * sin(t * w * 1.9 + aHang.x * 9.4 + s * 2.); return vec2(sin(a), 1. - cos(a)); }
  vec3 hung(vec3 p){ vec2 a = hangTurn(p); return vec3(aAcross.x * a.x, a.y, aAcross.y * a.x) * aHang.y + vec3(0., .010 * sin(uTime * 5.1 + aHang.x * 12.6 + aHang.z * 9.) * hangGust * sin(aHang.x * 3.1416), 0.); }`;

// The glass and sockets share a single small mesh. The fine wire stays one pixel wide.
export function makePapel(tier:Tier, _time:{value:number}) {
  const group=new THREE.Group(), wires:number[]=[], feet:V3[]=[];
  group.name="market-lights";
  for(const {a,b} of PAPEL) {
    const length=Math.hypot(a[0]-b[0],a[2]-b[2]), n=Math.max(2,Math.round(length/1.76));
    const sag=Math.min(.79,Math.max(0,Math.min(a[1],b[1])-2.18),length*.047);
    const at=(t:number):V3=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*t*(1-t)*sag,a[2]+(b[2]-a[2])*t];
    for(let i=0;i<=n;i++) {
      const p=at(i/(n+1));
      wires.push(...p,...at((i+1)/(n+1)));
      if(i) feet.push(p);
    }
  }
  if(!feet.length) return group;
  const wire=new THREE.BufferGeometry();
  wire.setAttribute("position",new THREE.Float32BufferAttribute(wires,3));
  group.add(new THREE.LineSegments(wire,new THREE.LineBasicMaterial({color:"#423c31"})));
  const profile=[[0,-.139],[.037,-.116],[.04,-.085],[.019,-.046],[.022,-.042],[.021,-.007],[0,.004]];
  const glass=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),tier==="pc"?7:4);
  const colors:number[]=[];
  for(let i=0;i<glass.attributes.position.count;i++) {
    const y=glass.attributes.position.getY(i);
    if(y>-.045) colors.push(.035,.031,.023);
    else colors.push(1.37,1.22,1.02);
  }
  glass.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const bulbs=new THREE.InstancedMesh(glass,new THREE.MeshBasicMaterial({vertexColors:true}),feet.length);
  feet.forEach(([x,y,z],i)=>bulbs.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,y,z)));
  group.add(bulbs);
  return group;
}
