import { Box3, CapsuleGeometry, LatheGeometry, Quaternion, SphereGeometry, Vector2, Vector3, type BufferGeometry, type ColorRepresentation, type Object3D } from "three";

export const HAND = 0.27;
export const WRIST = 0.2;
export interface HandSurface { x0: number; x1: number; z0: number; z1: number; top: number; rest?: boolean }
export interface HandTarget { point: Vector3; grip?: boolean }
type Part = { geometry: BufferGeometry; color: ColorRepresentation };

/** The sleeve tapers into an exposed wrist. Every piece is baked onto the forearm's existing bone. */
export function handGeometry(height: number, build: number, side: number, skin: ColorRepresentation, sleeve: ColorRepresentation, long: boolean, detail = 1): Part[] {
  const width = build * Math.sqrt(height), segments = Math.max(4, Math.round(8 * detail));
  const profile = (rows: number[][]) => new LatheGeometry(rows.map(([radius, y]) => new Vector2(radius * width, y * height)), segments);
  const forearm = profile([[0, 0.025], [0.071, 0.01], [0.064, -0.11], [0.053, -0.175], [0.048, -WRIST], [0, -WRIST]]);
  const wrist = profile([[0, -0.165], [0.044, -0.165], [0.046, -0.235], [0, -0.235]]);
  const palm = new SphereGeometry(1, Math.max(5, Math.round(7 * detail)), Math.max(4, Math.round(5 * detail)))
    .scale(0.066 * width, 0.09 * height, 0.038 * width).rotateX(0.06).rotateZ(side * 0.045)
    .translate(0, -HAND * height, 0.008 * width);
  const thumb = new CapsuleGeometry(0.022 * width, 0.042 * height, 1, Math.max(4, Math.round(5 * detail)))
    .rotateX(0.45).rotateZ(-side * 0.35).translate(-side * 0.047 * width, -(HAND - 0.02) * height, 0.066 * width);
  const parts: Part[] = [{ geometry: forearm, color: long ? sleeve : skin }, { geometry: wrist, color: skin }, { geometry: palm, color: skin }, { geometry: thumb, color: skin }];
  return parts;
}

const down = new Vector3(0, -1, 0);
/** Two-bone reaches and surface clearance share the real palm centre, rather than the offset prop socket. */
export class HandRig {
  private point = new Vector3();
  private direction = new Vector3();
  private elbow = new Vector3();
  private pole = new Vector3();
  private aim = new Quaternion();
  private offset = new Vector3();
  private world = new Vector3();
  private shoulder = new Vector3();

  constructor(private root: Object3D, private upperL: Object3D, private foreL: Object3D,
    private upperR: Object3D, private foreR: Object3D, readonly length: number, private width: number) {}

  center(side: "L" | "R", out: Vector3) {
    const fore = side === "L" ? this.foreL : this.foreR;
    return fore.localToWorld(out.set(0, -this.length, 0.008 * this.width));
  }

  reach(side: "L" | "R", target: Vector3, weight = 1, grip = false) {
    const upper = side === "L" ? this.upperL : this.upperR, fore = side === "L" ? this.foreL : this.foreR;
    upper.parent!.updateWorldMatrix(true, false);
    this.point.copy(target);
    upper.parent!.worldToLocal(this.point).sub(upper.position);
    const a = fore.position.length();
    this.offset.set(0, -this.length, (grip ? 0.079 : 0.008) * this.width);
    const b = this.offset.length(), distance = Math.max(0.01, Math.min(this.point.length(), a + b - 0.001));
    this.direction.copy(this.point).normalize();
    const along = (a * a + distance * distance - b * b) / (2 * distance);
    const bend = Math.sqrt(Math.max(0, a * a - along * along));
    // Elbows stay out from the chest and above a work surface during the reach.
    this.pole.set(side === "L" ? -0.8 : 0.8, 0.7, -0.2);
    this.pole.addScaledVector(this.direction, -this.pole.dot(this.direction)).normalize();
    this.elbow.copy(this.direction).multiplyScalar(along).addScaledVector(this.pole, bend);
    upper.quaternion.slerp(this.aim.setFromUnitVectors(down, this.world.copy(this.elbow).normalize()), weight);
    this.point.copy(this.direction).multiplyScalar(distance).sub(this.elbow).applyQuaternion(this.aim.copy(upper.quaternion).invert()).normalize();
    fore.quaternion.slerp(this.aim.setFromUnitVectors(this.offset.normalize(), this.point), weight);
    upper.updateWorldMatrix(false, true);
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
      this.reach(side, this.point.clone());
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

/** The cue's -0.61 m mark is pinched between the palm and thumb, closer than a thick cup/mic socket. */
export function seatCueGrip(socket: Object3D, cue: Object3D) {
  const width = socket.position.z / 0.079;
  cue.position.set(-0.03 * width, 0, -0.034 * width)
    .applyQuaternion(socket.quaternion.clone().invert()).add(new Vector3(0, 0.61, 0));
  cue.rotation.set(0, 0, 0);
}
