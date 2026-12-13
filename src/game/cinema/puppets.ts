import * as T from "three";
import { colourMerge } from "../world/util";
import type { Part } from "../surf/shapes";

const { sin, cos, PI } = Math;
const ink = "#182139", petrol = "#064661", teal = "#008b85", jade = "#16b49b", mint = "#64edd0";
const cream = "#fff4d5", coral = "#ff4935", gold = "#ffc729", orange = "#df5416";
const ball = (x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0, n = 8) =>
  new T.SphereGeometry(1, n, Math.ceil(n / 2)).scale(w, h, d).rotateZ(tilt).translate(x, y, z);
const spike = (x: number, y: number, z: number, r: number, h: number, angle: number) =>
  new T.ConeGeometry(r, h, 7).rotateZ(angle).translate(x, y, z);

function pivot(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const part = new T.Group();
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

// Rigid pieces in one dynamic buffer. Keep the joints (including the bill,
// toes and leaf) in real 3D so we can stage the spin from above.
export class PuppetBatch {
  root = new T.Group();
  mesh!: T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>;
  private joints: { bone: T.Group; from: number; to: number }[] = [];
  private stock: Part[] = [];
  private count = 0;
  private bind!: Float32Array;
  add(bone: T.Group, ...parts: Part[]) {
    const from = this.count;
    for (const [g] of parts) this.count += g.index?.count ?? g.attributes.position.count;
    this.joints.push({ bone, from, to: this.count });
    this.stock.push(...parts);
    return bone;
  }
  finish() {
    const geometry = colourMerge(this.stock);
    this.stock.length = 0;
    this.mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    this.mesh.frustumCulled = false;
    const pos = geometry.attributes.position as T.BufferAttribute;
    this.bind = new Float32Array(pos.array);
    pos.setUsage(T.DynamicDrawUsage);
  }
  update() {
    this.root.updateMatrixWorld();
    const pos = this.mesh.geometry.attributes.position, b = this.bind;
    for (const { bone, from, to } of this.joints) {
      const m = bone.matrixWorld.elements;
      for (let i = from; i < to; i++) {
        const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2];
        pos.setXYZ(i, m[0]*x + m[4]*y + m[8]*z + m[12], m[1]*x + m[5]*y + m[9]*z + m[13], m[2]*x + m[6]*y + m[10]*z + m[14]);
      }
    }
    pos.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

function leafParts(): Part[] {
  const parts: Part[] = [];
  const shape = new T.Shape();
  shape.moveTo(-.62, 0);
  shape.bezierCurveTo(-.31, .29, .21, .29, .65, 0);
  shape.bezierCurveTo(.21, -.29, -.31, -.29, -.62, 0);
  const blade = new T.ExtrudeGeometry(shape, { curveSegments: 7, bevelEnabled: false, depth: .055 }).rotateX(-PI/2).translate(0, -.055, 0);
  const p = blade.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + .62 * Math.max(0, Math.abs(p.getX(i)) - .27) ** 2);
  blade.computeVertexNormals();
  parts.push([blade, gold], [ball(0, .003, 0, .46, .012, .023), orange],
    [ball(-.653, .103, 0, .14, .027, .026, -.52), "#ae511d"],
    [ball(-.748, .169, 0, .037, .042, .032, 0, 6), "#dd7118"]);
  for (const side of [-1, 1]) for (const x of [-.26, -.05, .16])
    parts.push([new T.BoxGeometry(.196, .009, .017).rotateY(-side * .75).translate(x, .004, side * .07), orange]);
  return parts;
}

export function birdPose() {
  return {
    x: .5, y: .28, size: .45, yaw: 0, roll: 0, incline: 0, lift: 0, squash: 1, lean: 0,
    nod: 0, turn: 0, look: 0, dizzy: 0, blink: 0, wing: .1, flap: 0, tail: 0, step: 0, paddle: 0,
    leaf: true, dx: 0, dy: 0, pitch: 0, spin: 0,
  };
}
export type BirdPose = ReturnType<typeof birdPose>;

export class Colibri {
  private stage: T.Group;
  readonly board: T.Group;
  readonly bird: T.Group;
  private body: T.Group;
  private tail: T.Group;
  private head: T.Group;
  readonly bill: T.Group;
  private eyes: T.Group[] = [];
  private pupils: T.Group[] = [];
  private wings: T.Group[] = [];
  readonly feet: T.Group[] = [];
  constructor(batch: PuppetBatch) {
    this.stage = pivot(batch.root);
    this.board = batch.add(pivot(this.stage), ...leafParts());
    this.bird = pivot(this.stage);
    this.body = batch.add(pivot(this.bird),
      [ball(-.048, .39, 0, .34, .24, .225, .5, 12), teal],
      [ball(.024, .334, 0, .249, .18, .211, .4, 10), cream],
      [ball(.148, .48, 0, .19, .145, .226, -.3, 10), coral],
      [ball(.24, .45, 0, .127, .087, .154, .22), "#ff7652"]);
    this.tail = batch.add(pivot(this.body, -.24, .31),
      [ball(-.175, -.024, .041, .29, .062, .08, .07), petrol],
      [ball(-.19, -.105, -.044, .26, .048, .07, .36), teal]);
    this.head = batch.add(pivot(this.body, .108, .7),
      [ball(0, .004, 0, .31, .302, .29, 0, 14), teal],
      [ball(-.05, .11, 0, .267, .208, .267, 0, 10), jade],
      [ball(-.198, .247, 0, .19, .053, .067, -.49), jade],
      [ball(-.14, .289, 0, .125, .037, .05, -.68), mint],
      [spike(.494, -.006, 0, .052, .558, -1.51), ink]);
    this.bill = pivot(this.head, .77, .01, 0);
    for (const s of [-1, 1]) {
      batch.add(this.head,
        [ball(.072, -.035, s*.212, .24, .151, .083, -.16, 10), petrol],
        [ball(-.105, -.113, s*.223, .141, .032, .046, .11), cream]);
      const eye = batch.add(pivot(this.head),
        [ball(0, 0, 0, .145, .162, .064, 0, 12), cream]);
      this.eyes.push(eye);
      this.pupils.push(batch.add(pivot(eye),
        [ball(0, 0, 0, .107, .125, .042, 0, 10), ink],
        [ball(-.029, .05, s*.038, .034, .04, .011), "#ffffff"],
        [ball(.049, -.052, s*.034, .014, .014, .009, 0, 6), mint]));
      const wing = pivot(this.body, -.06, .46, s * .18);
      batch.add(wing, [ball(-.214, .021, 0, .295, .112, .076, -.19), "#08727b"],
        [ball(-.295, .087, 0, .334, .078, .066, -.3), jade],
        [ball(-.226, .09, s*.045, .252, .059, .048, -.26), mint],
        [ball(-.185, -.01, s*.053, .195, .037, .038, -.15, 6), "#14a799"]);
      this.wings.push(wing);
      this.feet.push(batch.add(pivot(this.bird, s * .14, 0, s * .055),
        [ball(-.03, .14, 0, .04, .116, .042, -.04, 6), orange],
        [ball(.001, .052, 0, .107, .057, .065, 0), coral],
        [ball(.06, .049, .029, .066, .04, .04, 0, 6), "#ff7247"]));
    }
  }

  pose(p: BirdPose, t: number, aspect: number) {
    this.stage.position.set((p.x - .5) * aspect, p.y, 0);
    this.stage.scale.setScalar(p.size);
    this.stage.rotation.set(p.incline, 0, p.roll);
    this.board.position.set(p.dx, p.dy, 0);
    this.board.rotation.set(.16, p.spin, p.pitch, "ZYX");
    this.board.scale.setScalar(p.leaf ? 1 : 0);
    this.bird.position.y = p.lift;
    this.bird.rotation.y = p.yaw;
    this.body.scale.set(1 + .34 * (1 - p.squash), p.squash, 1);
    this.body.rotation.z = p.lean;
    this.body.position.y = (1 - p.squash) * .17;
    this.head.rotation.set(0, p.turn, p.nod, "YZX");
    this.tail.rotation.z = p.tail;
    // Cheat the eyes forward for the overhead shot. In profile the far
    // eye is hidden, but seen from above we need to see both pupils.
    const overhead = p.incline > 0;
    // Keep both pupils in view on the brief head-on turn to the teacher.
    const front = T.MathUtils.smoothstep(-sin(p.yaw + p.turn), .58, 1);
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1;
      const eye = this.eyes[i];
      if (overhead) {
        eye.position.set(.184, .046, s * .189);
        eye.rotation.set(-s * .22, s * .831, 0);
      } else {
        eye.position.set(.093+.116*front, .032+.017*front, s*(.26-.094*front));
        eye.rotation.set(0, s*(.23+.82*front), 0);
      }
      eye.scale.y = Math.max(.038, 1 - p.blink);
      this.pupils[i].scale.setScalar(1-.38*p.dizzy);
      this.pupils[i].position.set((.024+.043*p.dizzy)*cos(p.look)+(overhead ? .014 : 0),
        (.031+.041*p.dizzy)*sin(p.look), s*.052);
      const flap = sin(t * 43 + .12 * s);
      const stroke = p.paddle * (s < 0 ? -.7 : 1);
      this.wings[i].rotation.set(s * (.23 + .66 * p.wing), s * (.12 + .51 * p.wing + .29 * p.flap * flap),
        .29 - 1.09 * p.wing + p.flap * .74 * flap + stroke * 1.65, "ZYX");
      this.feet[i].position.y = Math.max(0, p.step * s);
      this.feet[i].rotation.z = -.7 * p.step * s;
    }
  }
}

export function bead(batch: PuppetBatch) {
  return batch.add(pivot(batch.root), [ball(0, 0, 0, 1, 1, 1, 0, 12), "#008cbb"],
    [ball(-.09, .12, .43, .81, .78, .62), "#40e4f6"],
    [ball(-.33, .39, .92, .24, .26, .148), "#ffffff"],
    [ball(.42, -.28, .87, .1, .098, .08, 0, 6), "#ffffff"]);
}
