import {
  Box3, BufferGeometry, Color, CylinderGeometry, DynamicDrawUsage, Euler, Float32BufferAttribute, Group, InstancedMesh, MathUtils, Matrix4, MeshLambertMaterial,
  Quaternion, SphereGeometry, TetrahedronGeometry, Vector3, type ColorRepresentation, type PerspectiveCamera,
} from "three";
import { floorY, waterY } from "../water";
import { reducedMotion } from "../quality";
import { colourMerge, rand } from "../world/util";
import type { CenoteRoute } from "../world/cenoteTour";
import { fishSchoolAt, turtleAt } from "./route";

type Part = [BufferGeometry, ColorRepresentation];
interface SwimmingFish {
  scale: number;
  radius: number;
  side: number;
  ahead: number;
  depth: number;
  speedOffset: number;
  timeOffset: number;
  speedPhase: number;
  speedRate: number;
  wanderPhase: number;
  wanderRate: number;
  tailPhase: number;
  tailRate: number;
  x: number;
  z: number;
  yaw: number;
}

const TURN_EASE = 0.6, TURN_HOLD = 0.35;
const SEPARATION_PASSES = 8;
const TAIL_HINGE = 0.273;
const TAU = 2 * Math.PI;

function fishTurns(count: number) {
  const random = rand(45171);
  let at = 0;
  const turns = Array.from({ length: 12 }, () => {
    at += 4 + random() * 5;
    return { at, first: Math.floor(random() * count), group: random() < 0.4,
      angle: (random() < 0.5 ? -1 : 1) * (0.55 + 0.35 * random()) };
  });
  // Cycle the intervals so a school keeps swimming naturally while the tour waits for an answer.
  return { turns, period: at };
}

const up = new Vector3(0, 1, 0);
const eyeColor = "#203735";
const near = (x: number, z: number, eye: Vector3) => (x - eye.x) ** 2 + (z - eye.z) ** 2 <= 14 ** 2;
const egg = (w: number, h: number, l: number, x: number, y: number, z: number, sides: number, rings: number) =>
  new SphereGeometry(1, sides, rings).scale(w, h, l).translate(x, y, z);

function geometry(parts: Part[]) {
  const mesh = colourMerge(parts);
  for (const [part] of parts) part.dispose();
  mesh.computeBoundingBox();
  return mesh;
}

/** A six-sided scute following the shell's ellipsoid, with room for a dark seam around it. */
function scute(x: number, z: number, w: number, l: number) {
  const surface = (px: number, pz: number) => [px, 0.222 * Math.sqrt(Math.max(0, 1 - (px / 0.35) ** 2 - (pz / 0.5) ** 2)) + 0.0015, pz];
  const positions: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, b = (i + 1) * Math.PI / 3;
    positions.push(...surface(x, z), ...surface(x + Math.cos(b) * w, z + Math.sin(b) * l),
      ...surface(x + Math.cos(a) * w, z + Math.sin(a) * l));
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
}

export class CenoteAnimals {
  readonly group = new Group();
  private readonly material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  private readonly fish: InstancedMesh;
  private readonly tails: InstancedMesh;
  private readonly turtles: InstancedMesh;
  private readonly fins: InstancedMesh;
  private readonly meshes: InstancedMesh[];
  private readonly at = new Vector3();
  private readonly side = new Vector3();
  private readonly size = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly euler = new Euler(0, 0, 0, "YXZ");
  private readonly body = new Matrix4();
  private readonly appendage = new Matrix4();
  private readonly matrix = new Matrix4();
  private readonly school = new Vector3();
  private readonly swimmers: SwimmingFish[];
  private readonly turns: ReturnType<typeof fishTurns>;
  private readonly calm = reducedMotion();

  constructor(private route: CenoteRoute) {
    const { fish, turtles } = route;
    this.group.name = "cenote-tour-wildlife";
    this.group.visible = false;
    const fishBody = egg(0.105, 0.122, 0.355, 0, 0, 0.05, 8, 5);
    const bodyVertices = fishBody.index!.count;
    this.fish = this.mesh("cenote-fish", fish.count, [
      [fishBody, fish.side],
      [egg(0.077, 0.064, 0.252, 0, -0.07, 0.09, 6, 3), "#cce0cf"],
      [new TetrahedronGeometry(0.13).scale(0.26, 0.95, 1.15).translate(0, 0.092, -0.04), "#538c77"],
      [egg(0.026, 0.027, 0.024, 0.071, 0.021, 0.272, 4, 2), eyeColor],
      [egg(0.026, 0.027, 0.024, -0.071, 0.021, 0.272, 4, 2), eyeColor],
    ]);
    // Paint the original body facets: a darker back and a warm shoulder stripe. No new surfaces,
    // and the pale belly, eyes, tail hinge and measured swimming envelope keep their old geometry.
    const { position, color } = this.fish.geometry.attributes, ink = new Color();
    for (let i = 0; i < bodyVertices; i += 3) {
      const y = (position.getY(i) + position.getY(i + 1) + position.getY(i + 2)) / 3;
      const z = (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3;
      const shade = z > 0.085 && z < 0.19 && Math.abs(y) < 0.10 ? "#dec88b" : y > 0.065 ? "#42897d" : null;
      if (!shade) continue;
      ink.set(shade);
      for (let j = 0; j < 3; j++) color.setXYZ(i + j, ink.r, ink.g, ink.b);
    }
    this.tails = this.mesh("cenote-fish-tails", fish.count, [
      [new TetrahedronGeometry(0.17).scale(0.22, 1.35, 0.95).rotateX(-0.27).translate(0, 0.07, -0.11), fish.tail],
      [new TetrahedronGeometry(0.16).scale(0.22, 1.25, 0.95).rotateX(0.27).translate(0, -0.065, -0.11), fish.tail],
    ]);
    const bodyBounds = this.fish.geometry.boundingBox!, tailBounds = this.tails.geometry.boundingBox!;
    const baseLength = bodyBounds.max.z - (tailBounds.min.z - TAIL_HINGE);
    // A planar radius bounds both meshes even while the tail is beating and the body is turning.
    const radius = Math.max(Math.hypot(bodyBounds.max.x, Math.max(bodyBounds.max.z, -bodyBounds.min.z)),
      TAIL_HINGE + Math.hypot(tailBounds.max.x, Math.max(tailBounds.max.z, -tailBounds.min.z)));
    this.swimmers = Array.from({ length: fish.count }, (_, i) => {
      const random = rand(68029 + i);
      // Stagger the school in a spiral before separation, so there are no rigid rows.
      const bearing = i * Math.PI * (3 - Math.sqrt(5));
      const distance = 0.145 * Math.sqrt(i + 0.4);
      const fraction = i / Math.max(1, fish.count - 1);
      const scale = MathUtils.lerp(...fish.lengths, ((i * 7) % fish.count) / Math.max(1, fish.count - 1)) / baseLength;
      return {
        scale, radius: scale * radius,
        side: Math.cos(bearing) * distance, ahead: Math.sin(bearing) * distance,
        depth: MathUtils.lerp(...fish.depths, fraction),
        speedOffset: random() * 0.5 - 0.25,
        timeOffset: (random() - 0.5) * 0.32,
        speedPhase: random() * TAU, speedRate: 1.35 + random() * 0.25,
        wanderPhase: random() * TAU, wanderRate: 0.6 + random() * 0.25,
        tailPhase: random() * TAU, tailRate: (1.55 + random() * 0.9) * TAU,
        x: 0, z: 0, yaw: 0,
      };
    });
    this.turns = fishTurns(fish.count);
    this.turtles = this.mesh("cenote-turtles", turtles.paths.length, [
      [new SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.35, 0.222, 0.5), "#425c43"],
      ...[-0.27, 0, 0.27].map((z, i): Part => [scute(0, z, 0.13, 0.14), i === 1 ? "#839969" : turtles.shell]),
      ...[-1, 1].flatMap(side => [-0.155, 0.155].map((z): Part => [scute(side * 0.20, z, 0.105, 0.20), "#789261"])),
      [new CylinderGeometry(0.35 * Math.sin(1.43), 0.35, 0.222 * Math.cos(1.43), 12, 1, true)
        .scale(1, 1, 0.5 / 0.35).translate(0, 0.111 * Math.cos(1.43), 0), "#b8b380"],
      [new SphereGeometry(1, 12, 3, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.35, 0.102, 0.5), turtles.underside],
      [egg(0.121, 0.107, 0.148, 0, -0.005, 0.492, 8, 4), turtles.flipper],
      [egg(0.035, 0.024, 0.029, 0.094, 0.029, 0.552, 4, 3), eyeColor],
      [egg(0.035, 0.024, 0.029, -0.094, 0.029, 0.552, 4, 3), eyeColor],
      [egg(0.074, 0.042, 0.172, 0.24, -0.05, -0.36, 6, 3).rotateY(-0.14), turtles.flipper],
      [egg(0.074, 0.042, 0.172, -0.24, -0.05, -0.36, 6, 3).rotateY(0.14), turtles.flipper],
    ]);
    this.fins = this.mesh("cenote-turtle-flippers", turtles.paths.length * 2, [
      [egg(0.27, 0.035, 0.093, 0.20, 0, 0, 8, 3), turtles.flipper],
    ]);
    this.meshes = [this.fish, this.tails, this.turtles, this.fins];
  }

  private mesh(name: string, count: number, parts: Part[]) {
    const mesh = new InstancedMesh(geometry(parts), this.material, count);
    mesh.name = name;
    mesh.frustumCulled = false; // Their small, moving envelopes are gated by distance to the viewer.
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.visible = false;
    this.group.add(mesh);
    return mesh;
  }

  private swimSchool(time: number) {
    const schoolYaw = fishSchoolAt(this.route, time, this.school);
    const centerX = this.school.x, centerZ = this.school.z;
    const forwardX = Math.sin(schoolYaw), forwardZ = Math.cos(schoolYaw);
    const { turns, period } = this.turns;
    const clock = time % period;
    let turn = turns[0];
    let age = clock - turn.at;
    if (age < 0 && time >= period) {
      turn = turns[turns.length - 1];
      age = clock;
    }
    for (let i = 1; i < turns.length && clock >= turns[i].at; i++) {
      turn = turns[i];
      age = clock - turn.at;
    }
    const easedTurn = this.calm ? 0 : turn.angle * MathUtils.smoothstep(age, 0, TURN_EASE)
      * (1 - MathUtils.smoothstep(age, TURN_EASE + TURN_HOLD, 2 * TURN_EASE + TURN_HOLD));

    for (let i = 0; i < this.swimmers.length; i++) {
      const fish = this.swimmers[i];
      const noise = time * fish.wanderRate + fish.wanderPhase;
      // A bounded phase modulation varies the local swim rate by up to 25% without drift.
      const speedPhase = time * fish.speedRate + fish.speedPhase;
      const sampleTime = time + fish.timeOffset + fish.speedOffset / fish.speedRate * Math.sin(speedPhase);
      const yaw = fishSchoolAt(this.route, sampleTime, this.school);
      const turning = i === turn.first || (turn.group && i % 4 === turn.first % 4) ? easedTurn : 0;
      const side = fish.side + Math.sin(noise * 0.71 + fish.wanderPhase) * 0.05 + turning * 0.08;
      fish.x = MathUtils.lerp(this.school.x, centerX, 0.28) + forwardZ * side + forwardX * fish.ahead;
      fish.z = MathUtils.lerp(this.school.z, centerZ, 0.28) - forwardX * side + forwardZ * fish.ahead;
      fish.yaw = yaw + (this.calm ? 0.08 : 0.19) * Math.sin(noise) + turning;
    }

    // Symmetric pushes keep the centre of the school in place. The margin absorbs the small
    // residual error from nearby pairs sharing a fish, without another draw or a frame allocation.
    for (let pass = 0; pass < SEPARATION_PASSES; pass++) {
      let separated = true;
      for (let i = 0; i < this.swimmers.length; i++) {
        const a = this.swimmers[i];
        for (let j = i + 1; j < this.swimmers.length; j++) {
          const b = this.swimmers[j];
          const dx = b.x - a.x, dz = b.z - a.z, square = dx * dx + dz * dz;
          const gap = a.radius + b.radius + 0.016;
          if (square >= gap * gap) continue;
          const distance = Math.sqrt(square), push = (gap - distance) / 2;
          const x = distance > 1e-6 ? push * dx / distance : push;
          const z = distance > 1e-6 ? push * dz / distance : 0;
          a.x -= x; a.z -= z;
          b.x += x; b.z += z;
          separated = false;
        }
      }
      if (separated) break;
    }
  }

  update(visible: boolean, time: number, worldTime: number, eye: Vector3, elapsed: number, secondPass = 0) {
    const { fish, turtles } = this.route;
    const showFish = visible && elapsed < 46 && near(fish.center[0], fish.center[1], eye);
    const showTurtles = visible && elapsed > 43 && near(turtles.center[0], turtles.center[1], eye);
    this.group.visible = showFish || showTurtles;
    this.fish.visible = this.tails.visible = showFish;
    this.turtles.visible = this.fins.visible = showTurtles;
    if (showFish) {
      this.swimSchool(time);
      for (let i = 0; i < this.swimmers.length; i++) {
        const { x, z, yaw, scale, depth, tailPhase, tailRate } = this.swimmers[i];
        this.at.set(x, waterY(x, z, worldTime)! - depth, z);
        this.rotation.setFromAxisAngle(up, yaw);
        this.body.compose(this.at, this.rotation, this.size.setScalar(scale));
        this.fish.setMatrixAt(i, this.body);
        const beat = Math.sin(time * tailRate + tailPhase) * (this.calm ? 0.10 : 0.17);
        this.appendage.makeRotationY(beat).setPosition(0, 0, -TAIL_HINGE);
        this.tails.setMatrixAt(i, this.matrix.multiplyMatrices(this.body, this.appendage));
      }
      this.fish.instanceMatrix.needsUpdate = this.tails.instanceMatrix.needsUpdate = true;
    }
    if (showTurtles) {
      for (let i = 0; i < turtles.paths.length; i++) {
        const yaw = turtleAt(this.route, time, worldTime, i, this.at, secondPass);
        this.rotation.setFromAxisAngle(up, yaw);
        this.body.compose(this.at, this.rotation, this.size.setScalar(turtles.paths[i].length));
        this.turtles.setMatrixAt(i, this.body);
        const cycle = (time / (2.8 + i * 0.5) + i * 0.22) % 1;
        const stroke = cycle < 0.72 ? Math.sin(cycle / 0.72 * 2 * Math.PI) * 0.262 : 0;
        for (let j = 0; j < 2; j++) {
          const side = j === 0 ? 1 : -1;
          this.euler.set(0, side === 1 ? 0.57 : Math.PI - 0.57, side * stroke);
          this.rotation.setFromEuler(this.euler);
          this.appendage.makeRotationFromQuaternion(this.rotation).setPosition(side * 0.20, -0.027, 0.22);
          this.fins.setMatrixAt(i * 2 + j, this.matrix.multiplyMatrices(this.body, this.appendage));
        }
      }
      this.turtles.instanceMatrix.needsUpdate = this.fins.instanceMatrix.needsUpdate = true;
    }
  }

  get design() {
    return { draws: this.meshes.length, triangles: this.meshes.reduce((sum, mesh) => sum + mesh.count * mesh.geometry.attributes.position.count / 3, 0) };
  }

  inspect(camera: PerspectiveCamera, time: number) {
    const animals: ReturnType<CenoteAnimals["inspectAnimal"]>[] = [];
    if (!this.group.parent || !this.group.visible) return animals;
    this.group.updateWorldMatrix(true, true);
    if (this.fish.visible) for (let i = 0; i < this.fish.count; i++)
      animals.push(this.inspectAnimal(camera, time, "fish", this.fish, i, this.tails, i, 1));
    if (this.turtles.visible) for (let i = 0; i < this.turtles.count; i++)
      animals.push(this.inspectAnimal(camera, time, "turtle", this.turtles, i, this.fins, i * 2, 2));
    return animals;
  }

  private inspectAnimal(camera: PerspectiveCamera, time: number, species: "fish" | "turtle", mesh: InstancedMesh, i: number,
    limb: InstancedMesh, start: number, count: number) {
    mesh.getMatrixAt(i, this.matrix);
    const { x, y, z } = this.at.setFromMatrixPosition(this.matrix.premultiply(mesh.matrixWorld));
    const bounds = new Box3();
    const limbBounds = new Box3();
    const projected = new Box3();
    let radius = 0;
    const measure = (part: InstancedMesh, index: number) => {
      part.getMatrixAt(index, this.matrix);
      this.matrix.premultiply(part.matrixWorld);
      bounds.union(limbBounds.copy(part.geometry.boundingBox!).applyMatrix4(this.matrix));
      const points = part.geometry.attributes.position;
      for (let j = 0; j < points.count; j++) {
        const p = this.side.fromBufferAttribute(points, j).applyMatrix4(this.matrix);
        radius = Math.max(radius, Math.hypot(p.x - x, p.z - z));
        p.project(camera);
        projected.expandByPoint(p.set((p.x + 1) / 2, (1 - p.y) / 2, p.z));
      }
    };
    measure(mesh, i);
    for (let j = 0; j < count; j++) measure(limb, start + j);
    // Round outwards to retain a conservative envelope after Float32 instance transforms.
    const padding = 0.001;
    radius += padding;
    const surfaceY = waterY(x, z, time);
    const bed = floorY(x, z);
    let minSurfaceY = surfaceY, maxFloorY = bed;
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const px = x + Math.cos(angle) * radius, pz = z + Math.sin(angle) * radius;
      const surface = waterY(px, pz, time);
      minSurfaceY = minSurfaceY === null || surface === null ? null : Math.min(minSurfaceY, surface);
      maxFloorY = Math.max(maxFloorY, floorY(px, pz));
    }
    return {
      id: species + "-" + (i + 1), species, x, y, z, visible: true,
      top: bounds.max.y + padding, bottom: bounds.min.y - padding, radius,
      surfaceY, floorY: bed, minSurfaceY, maxFloorY,
      screen: { left: projected.min.x, right: projected.max.x, top: projected.min.y, bottom: projected.max.y, depth: projected.min.z },
    };
  }

  dispose() {
    this.group.removeFromParent();
    for (const mesh of this.meshes) {
      mesh.dispose();
      mesh.geometry.dispose();
    }
    this.material.dispose();
    this.group.clear();
  }
}
