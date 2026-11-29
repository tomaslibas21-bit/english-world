import { Box3, LatheGeometry, Quaternion, Vector2, Vector3, type BufferGeometry, type ColorRepresentation, type Object3D } from "three";

export const HAND = 0.27;
export const WRIST = 0.205;
export type HandSide = "L" | "R";
export type HandGrip = boolean | number;
export type HandGripAxis = "across" | "along";
export interface HandSurface { x0: number; x1: number; z0: number; z1: number; top: number; rest?: boolean }
export interface HandTarget { point: Vector3; grip?: HandGrip; normal?: Vector3 }
export const handWidth = (height: number, build: number, long: boolean) => build * Math.sqrt(long ? Math.max(0.85, height) : height);

type Part = { geometry: BufferGeometry; color: ColorRepresentation; role: "forearm" | "mitten" | "thumb" };
type Ring = readonly [y: number, rx: number, rz: number];

// Ascending profiles are essential: reversing them turns LatheGeometry inside out.
const forearmRings: Ring[] = [[-0.225,0,0],[-0.213,0.031,0.031],[-0.197,0.046,0.046],[-0.115,0.062,0.062],[-0.010,0.071,0.071],[0.040,0,0]];
const mittenRings: Ring[] = [[-0.320,0,0],[-0.312,0.022,0.031],[-0.264,0.032,0.056],[-0.234,0.034,0.052],[-0.210,0.040,0.043],[-0.195,0.041,0.041],[-0.188,0,0]];
const bareRings: Ring[] = [...mittenRings.slice(0,6),[-0.165,0.051,0.051],...forearmRings.slice(3)];

function roundedProfile(rows: Ring[], height: number, width: number, segments: number) {
  const geometry = new LatheGeometry(rows.map(([y,rx]) => new Vector2(rx * width,y * height)),segments);
  const p=geometry.getAttribute("position");
  for(let i=0;i<p.count;i++) {
    const [,rx,rz]=rows[i % rows.length];
    p.setZ(i,rx ? p.getZ(i) * rz/rx : 0);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A closed rounded sleeve, one centred wrist/mitten, and a deeply buried rounded thumb wedge. */
export function handGeometry(height: number, build: number, side: number, skin: ColorRepresentation, sleeve: ColorRepresentation, long: boolean, detail=1, paper=false, gatheredCuffs=false): Part[] {
  const width=paper ? build*Math.sqrt(height) : handWidth(height,build,long), segments=Math.max(6,Math.round(8*detail));
  // A sleeve stops at the wrist heel, rather than swallowing the palm on short builds.
  const cloth=forearmRings.map(([y,rx,rz]) => {
    // Gather the distal half as one closed sleeve, rather than leaving a broad lip over the palm.
    const fitted=gatheredCuffs ? (y===-0.115 ? 0.046 : y===-0.197 ? 0.038 : y===-0.213 ? 0.027 : rx) : rx;
    return [y < -0.20 ? y+0.008 : y,fitted,gatheredCuffs ? fitted : rz] as Ring;
  });
  const fingerLength=height<0.85 ? 0.028*Math.max(0,width-height)*Math.min(1,(0.85-height)/0.35) : 0;
  const palm=mittenRings.map(([y,rx,rz]) => [
    (y < -0.234 ? y-(1-Math.min(1,height))*0.014 : y)-Math.max(0,(-y-0.264)/0.056)*fingerLength/height,
    rx < 0.04 ? rx*1.12 : rx,rz] as Ring);
  const forearm=roundedProfile(long ? paper ? forearmRings : cloth : bareRings,height,width,segments);
  const parts: Part[]=[{geometry:forearm,color:long?sleeve:skin,role:"forearm"}];
  if(long) parts.push({geometry:roundedProfile(paper ? mittenRings : palm,height,width,segments),color:skin,role:"mitten"});
  // Sections run across the palm, so every grip advances outwards without folding the root inside out.
  let thumb: LatheGeometry;
  if(paper) {
    const path=[[-0.010,0,-0.247,0,0],[0,0,-0.247,0.022,0.018],[0.035,-0.002,-0.250,0.018,0.016],[0.065,-0.040,-0.285,0.020,0.016],[0.077,-0.050,-0.297,0,0]];
    thumb=new LatheGeometry(path.map(([z,,,rx])=>new Vector2(rx*width,z*width)),Math.max(5,Math.round(6*detail)));
    const p=thumb.attributes.position;
    for(let i=0;i<p.count;i++) {
      const [z,x,y,rx,ry]=path[i%5], radialZ=p.getZ(i);
      p.setXYZ(i,p.getX(i)+side*x*width,y*height-(rx?radialZ*ry/rx*height/width:0),z*width);
    }
  } else {
    const path=[[-0.032,-0.233,0,0,0],[0,-0.247,0.016,0.016,0.020],[0.014,-0.250,0.020,0.012,0.012],[0.040,-0.230,0.055,0.016,0.020],[0.058,-0.297,0.015,0,0]];
    thumb=new LatheGeometry(path.map(([x,,,ry])=>new Vector2(ry*height,x*width)),Math.max(5,Math.round(6*detail)));
    const p=thumb.attributes.position;
    for(let i=0;i<p.count;i++) {
      const [x,y,z,ry,rz]=path[i%5], radialY=p.getX(i), radialZ=p.getZ(i);
      p.setXYZ(i,-side*x*width,y*height+radialY,z*width+(ry?side*radialZ*rz*width/(ry*height):0));
    }
  }
  thumb.computeVertexNormals();
  parts.push({geometry:thumb,color:skin,role:"thumb"});
  return parts;
}

/** The prop axis sits beside the palm. Radius is in metres; true uses a general 25 mm grip. */
export function handGripOffset(side: HandSide, height: number, width: number, grip: HandGrip=true, out=new Vector3()) {
  const radius=typeof grip === "number" ? grip : 0.025*width;
  // Thin paper keeps its proven margin pinch; round props sit against the middle of the palm.
  return out.set((side==="L" ? 1:-1)*((radius===0 ? 0.025:0.034)*width+radius),-HAND*height,radius===0 ? 0.032*width : 0);
}

const down = new Vector3(0, -1, 0);
/** Two-bone reaches and surface clearance share the real palm centre, rather than the offset prop socket. */
export class HandRig {
  private point = new Vector3();
  private direction = new Vector3();
  private elbow = new Vector3();
  private pole = new Vector3();
  private preferredPole = new Vector3();
  private aim = new Quaternion();
  private offset = new Vector3();
  private world = new Vector3();
  private shoulder = new Vector3();
  private normal = new Vector3();
  private requestedNormal = new Vector3();
  private facing = new Vector3();
  private cross = new Vector3();
  private roll = new Quaternion();
  private grips = {L:new Vector3(),R:new Vector3()};
  private thumbs?: Record<HandSide,Object3D>;
  private tip=new Vector3();

  bindThumbs(thumbs: Record<HandSide,Object3D>) { this.thumbs=thumbs; }

  /** Only the distal thumb moves; its buried root stays weighted to the forearm. */
  curl(side: HandSide, radius: number | false, axis: HandGripAxis="across") {
    const thumb=this.thumbs?.[side]; if(!thumb) return;
    const sign=side==="L"?1:-1, h=this.length/HAND, w=this.width, alongWrist=axis==="along";
    thumb.quaternion.identity(); thumb.scale.setScalar(1);
    if(radius===0) thumb.position.set(0,0,0); // thin margin pinch
    else if(radius===false) thumb.position.set(-sign*0.032*w,-0.008*h,0);
    else {
      // Positive per-axis scales keep all transverse sections ordered and outward-facing.
      this.tip.set(sign*(0.034*w+2*radius),-HAND*h,0);
      const knuckleX=sign*(0.034*w+radius), knuckleY=-HAND*h+1.5*radius+0.016*w, knuckleZ=2*radius+0.008*w;
      thumb.scale.x=(this.tip.x-(knuckleX-sign*0.04*w*0.25)/0.75)/(sign*0.018*w);
      thumb.scale.y=alongWrist?1:(this.tip.y-(knuckleY+0.23*h*0.25)/0.75)/(-0.067*h);
      thumb.scale.z=alongWrist?(0-(knuckleZ-0.055*w*0.25)/0.75)/(-0.04*w):1;
      thumb.position.copy(this.tip).sub(this.point.set(sign*0.058*w,-0.297*h,0.015*w).multiply(thumb.scale));
    }
  }

  constructor(private root: Object3D, private upperL: Object3D, private foreL: Object3D,
    private upperR: Object3D, private foreR: Object3D, readonly length: number, private width: number, private socket?: Object3D) { this.resetGrips(); }

  resetGrips() {
    for(const side of ["L","R"] as const) handGripOffset(side,this.length/HAND,this.width,true,this.grips[side]);
    this.socket?.position.copy(this.grips.R);
    // Keep the socket's established z as a width marker for external props.
    if(this.socket) this.socket.position.z=0.032*this.width;
    for(const side of ["L","R"] as const) this.curl(side,false);
  }

  gripCenter(side: HandSide,out:Vector3,radius?:number) {
    const fore=side==="L"?this.foreL:this.foreR;
    return fore.localToWorld(radius===undefined ? out.copy(this.grips[side]) : handGripOffset(side,this.length/HAND,this.width,radius,out));
  }

  center(side: "L" | "R", out: Vector3) {
    const fore = side === "L" ? this.foreL : this.foreR;
    return fore.localToWorld(out.set(0, -this.length, 0));
  }

  reach(side: "L" | "R", target: Vector3, weight = 1, grip: HandGrip = false, normal?: Vector3, minElbowY?: number, elbowPole?: Vector3) {
    const upper = side === "L" ? this.upperL : this.upperR, fore = side === "L" ? this.foreL : this.foreR;
    if(normal) this.requestedNormal.copy(normal);
    upper.parent!.updateWorldMatrix(true, false);
    this.point.copy(target);
    upper.parent!.worldToLocal(this.point).sub(upper.position);
    const a = fore.position.length();
    if (grip !== false) {
      handGripOffset(side,this.length/HAND,this.width,grip,this.offset);
      this.grips[side].copy(this.offset);
      if(side==="R") this.socket?.position.copy(this.offset);
    } else this.offset.set(0,-this.length,0);
    const b = this.offset.length(), distance = Math.max(0.01, Math.min(this.point.length(), a + b - 0.001));
    this.direction.copy(this.point).normalize();
    const along = (a * a + distance * distance - b * b) / (2 * distance);
    const bend = Math.sqrt(Math.max(0, a * a - along * along));
    // Elbows stay out from the chest and above a work surface during the reach.
    if(elbowPole) this.pole.copy(elbowPole).transformDirection(upper.parent!.matrixWorld.clone().invert());
    else this.pole.set(side === "L" ? -0.8 : 0.8, 0.7, -0.2);
    this.pole.addScaledVector(this.direction, -this.pole.dot(this.direction)).normalize();
    this.preferredPole.copy(this.pole);
    if(normal && bend>1e-5) {
      // Choose the elbow on its bend circle so the palm can face the prop, instead of reaching tip-first.
      this.normal.copy(this.requestedNormal).transformDirection(upper.parent!.matrixWorld.clone().invert());
      const alongNormal=this.normal.dot(this.direction);
      this.facing.copy(this.normal).addScaledVector(this.direction,-alongNormal);
      const span=this.facing.length();
      if(span>1e-5) {
        const pad=grip===false ? 0 : ((grip===0?0.025:0.034)*this.width)+(typeof grip==="number"?grip:0.025*this.width);
        const amount=Math.max(-1,Math.min(1,((distance-along)*alongNormal-pad)/(bend*span)));
        this.facing.multiplyScalar(1/span);
        this.cross.crossVectors(this.direction,this.facing).normalize();
        const sign=(minElbowY===undefined ? this.cross.dot(this.pole) : this.world.copy(this.cross).transformDirection(upper.parent!.matrixWorld).y)<0?-1:1;
        this.pole.copy(this.facing).multiplyScalar(amount).addScaledVector(this.cross,sign*Math.sqrt(1-amount*amount));
      }
    }
    this.elbow.copy(this.direction).multiplyScalar(along).addScaledVector(this.pole, bend);
    if(minElbowY!==undefined) {
      upper.parent!.localToWorld(this.world.copy(this.elbow).add(upper.position));
      if(this.world.y<minElbowY) {
        this.elbow.copy(this.direction).multiplyScalar(along).addScaledVector(this.preferredPole,bend);
        upper.parent!.localToWorld(this.world.copy(this.elbow).add(upper.position));
        if(this.world.y<minElbowY) {
          // A mode's outward pole must not defeat an explicit surface-clearance floor.
          this.pole.set(0,1,0).transformDirection(upper.parent!.matrixWorld.clone().invert());
          this.pole.addScaledVector(this.direction,-this.pole.dot(this.direction)).normalize();
          this.elbow.copy(this.direction).multiplyScalar(along).addScaledVector(this.pole,bend);
        }
      }
    }
    upper.quaternion.slerp(this.aim.setFromUnitVectors(down, this.world.copy(this.elbow).normalize()), weight);
    this.point.copy(this.direction).multiplyScalar(distance).sub(this.elbow).applyQuaternion(this.aim.copy(upper.quaternion).invert()).normalize();
    this.aim.setFromUnitVectors(this.offset.normalize(),this.point);
    if(normal) {
      upper.updateWorldMatrix(false,false);
      this.normal.copy(this.requestedNormal).transformDirection(upper.matrixWorld.clone().invert());
      this.normal.addScaledVector(this.point,-this.normal.dot(this.point));
      this.facing.set(side==="L"?1:-1,0,0).applyQuaternion(this.aim);
      this.facing.addScaledVector(this.point,-this.facing.dot(this.point));
      if(this.normal.lengthSq()>1e-8 && this.facing.lengthSq()>1e-8) {
        this.normal.normalize(); this.facing.normalize();
        const angle=Math.atan2(this.point.dot(this.cross.crossVectors(this.facing,this.normal)),this.facing.dot(this.normal));
        this.aim.premultiply(this.roll.setFromAxisAngle(this.point,angle));
      }
    }
    fore.quaternion.slerp(this.aim,weight);
    upper.updateWorldMatrix(false, true);
    if(grip!==false) this.curl(side,typeof grip==="number"?grip:0.025*this.width);
  }

  /** Keep a gesture's palm outside the authored torso, including a lean or recline. */
  clearBody(body: Object3D, radiusAt: (y: number) => number, height: number) {
    for (const side of ["L", "R"] as const) {
      this.center(side, this.world);
      body.worldToLocal(this.world);
      if (this.world.y < 0.62 * height || this.world.y > 1.32 * height) continue;
      const radius = radiusAt(this.world.y) + 0.025 * this.width;
      const x = this.world.x / radius, z = this.world.z / (radius * 0.78);
      if (x * x + z * z >= 1) continue;
      this.world.z = radius * 0.78 * Math.sqrt(Math.max(0, 1 - x * x)) + 0.045 * this.width;
      body.localToWorld(this.world);
      this.reach(side, this.world);
    }
  }

  clear(surface: HandSurface) {
    this.root.updateWorldMatrix(true, true);
    this.root.getWorldPosition(this.world);
    // A mode may walk a clerk away from the worktop that was assigned on spawn.
    if (Math.hypot(Math.max(0, surface.x0 - this.world.x, this.world.x - surface.x1),
      Math.max(0, surface.z0 - this.world.z, this.world.z - surface.z1)) > 0.85) return;
    for (const side of ["L", "R"] as const) {
      const upper = side === "L" ? this.upperL : this.upperR, fore = side === "L" ? this.foreL : this.foreR;
      this.center(side, this.world);
      fore.getWorldPosition(this.elbow);
      const radius = Math.max(0.065 * this.width, 0.09 * this.length / HAND);
      const contains = (p: Vector3) => p.x >= surface.x0 - radius && p.x <= surface.x1 + radius && p.z >= surface.z0 - radius && p.z <= surface.z1 + radius;
      const low = this.world.y < surface.top + radius;
      const crosses = contains(this.world) || contains(this.elbow) || contains(this.point.copy(this.world).lerp(this.elbow, 0.5));
      if (!(low && (surface.rest || crosses) || crosses && this.elbow.y < surface.top + radius)) continue;
      this.point.copy(this.world);
      if (surface.rest) {
        this.point.x = Math.max(surface.x0 + 0.045, Math.min(surface.x1 - 0.045, this.point.x));
        this.point.z = Math.max(surface.z0 + 0.045, Math.min(surface.z1 - 0.045, this.point.z));
      }
      this.point.y = Math.max(this.world.y, surface.top + radius + 0.015);
      upper.getWorldPosition(this.shoulder);
      // An unreachable point stays on the person's side of the edge, above the same top plane.
      const horizontal = Math.hypot(this.point.x - this.shoulder.x, this.point.z - this.shoulder.z);
      const reach = Math.sqrt(Math.max(0.01, (fore.position.length() + this.length - 0.005) ** 2 - (this.point.y - this.shoulder.y) ** 2));
      if (horizontal > reach) {
        this.point.x = this.shoulder.x + (this.point.x - this.shoulder.x) * reach / horizontal;
        this.point.z = this.shoulder.z + (this.point.z - this.shoulder.z) * reach / horizontal;
      }
      this.normal.set(side==="L" ? 0.18 : -0.12,-1,0.12).normalize();
      this.reach(side, this.point.clone(),1,false,this.normal);
    }
  }
}

/** Resolve an authored top in scene coordinates, including a room's placement. */
export function handSurface(frame: Object3D, x: number, z: number, width: number, depth: number, top: number, rest = true): HandSurface {
  frame.updateWorldMatrix(true, false);
  const box = new Box3(new Vector3(x - width / 2, top, z - depth / 2), new Vector3(x + width / 2, top, z + depth / 2)).applyMatrix4(frame.matrixWorld);
  return { x0: box.min.x, x1: box.max.x, z0: box.min.z, z1: box.max.z, top: box.max.y, rest };
}

/** Choose a nearby authored worktop once when an actor is placed. */
export function nearbyHandSurface(frame: Object3D, root: Object3D): HandSurface | undefined {
  const surfaces = frame.userData.handSurfaces as HandSurface[] | undefined;
  if (!surfaces) return;
  const at = frame.worldToLocal(root.getWorldPosition(new Vector3()));
  let nearest: HandSurface | undefined, distance = 0.68;
  for (const surface of surfaces) {
    if (surface.top - at.y < 0.45 || surface.top - at.y > 1.3) continue;
    const dx = Math.max(0, surface.x0 - at.x, at.x - surface.x1);
    const dz = Math.max(0, surface.z0 - at.z, at.z - surface.z1);
    const d = Math.hypot(dx, dz);
    if (d < distance) { distance = d; nearest = surface; }
  }
  if (nearest) return handSurface(frame, (nearest.x0 + nearest.x1) / 2, (nearest.z0 + nearest.z1) / 2,
    nearest.x1 - nearest.x0, nearest.z1 - nearest.z0, nearest.top);
}

/** Position the cue's existing -0.61 m mark at the thin-shaft pinch, with no new mesh or hidden shaft. */
export function seatCueGrip(socket: Object3D,cue: Object3D) {
  const width=socket.userData.handWidth ?? socket.position.z/0.032;
  const grip=handGripOffset("R",-socket.position.y/HAND,width,0.008);
  cue.position.copy(grip).sub(socket.position).applyQuaternion(socket.quaternion.clone().invert()).add(new Vector3(0,0.61,0));
  cue.rotation.set(0,0,0);
  cue.userData.cueGrip=true;
}
