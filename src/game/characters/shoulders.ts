import { Bone, BufferGeometry, Color, Float32BufferAttribute, MathUtils, Quaternion, Vector3 } from "three";

const down = new Vector3(0, -1, 0);
const zAxis = new Vector3(0, 0, 1);

// Keep the sleeve's front aligned with the shoulder as the arm swings.
// The round sleeve can shed this roll independently of the wrist and elbow rig.
export class SleeveBone extends Bone {
  private readonly outward: Vector3;
  private readonly neutral: Quaternion;
  private readonly direction = new Vector3();
  private readonly swing = new Quaternion();
  private readonly lastArm = new Quaternion();

  constructor(side: number) {
    super();
    this.name = side < 0 ? "sleeve-L" : "sleeve-R";
    this.outward = new Vector3(side, 0, 0);
    this.neutral = new Quaternion().setFromAxisAngle(zAxis, side * Math.PI / 2);
  }

  override updateMatrix() {
    const arm = this.parent?.quaternion;
    if (arm && !this.lastArm.equals(arm)) {
      this.lastArm.copy(arm);
      this.direction.copy(down).applyQuaternion(arm);
      this.swing.setFromUnitVectors(this.outward, this.direction).multiply(this.neutral);
      // A directly inward reach is buried in the chest. Return to the rig's roll there to avoid an unstable axis.
      const inward = -this.outward.dot(this.direction);
      this.swing.slerp(arm, MathUtils.smoothstep(inward, 0.8, 0.98));
      this.quaternion.copy(arm).invert().multiply(this.swing);
    }
    super.updateMatrix();
  }
}

type Surface = "sleeve" | "cuff" | "skin";
type Sleeve = "long" | "short" | "rolled" | "none";
type ArmSection = { geometry: BufferGeometry; torsoWeights: Float32Array; surface: Surface };

interface UpperArm {
  joint: Vector3;
  side: number;
  sides: number;
  radius: number;
  length: number;
  rise: number;
  depth: number;
  torsoRadius: (y: number) => number;
  sleeves: Sleeve;
  raglan?: boolean;
  cuff?: { end: number; half: number };
}

/** A continuous shoulder and upper arm in torso space. The oval root is buried in the torso.
 *  The deltoid blends off that fixed root into the moving arm without changing the rig's reach.
 */
export function upperArm({ joint, side, sides, radius, length, rise, depth, torsoRadius, sleeves, cuff, raglan }: UpperArm): ArmSection[] {
  const { lerp } = MathUtils;
  const positions: number[] = [], weights: number[] = [], indices: number[] = [];
  const bands: { ring: number; surface: Surface }[] = [];
  const covered = sleeves !== "none";
  const upperRadius = cuff ? radius * 1.08 : radius;
  const addRing = (weight: number, point: (across: number, front: number) => [number, number, number]) => {
    for (let i = 0; i < sides; i++) {
      const angle = i * Math.PI * 2 / sides;
      positions.push(...point(Math.cos(angle), Math.sin(angle)));
      weights.push(weight);
    }
    const row = weights.length - sides;
    if (row === 0) return;
    for (let i = 0; i < sides; i++) {
      const a = row - sides + i, b = row - sides + (i + 1) % sides;
      const c = a + sides, d = b + sides;
      if (side > 0) indices.push(a, b, c, b, d, c);
      else indices.push(a, c, b, b, c, d);
    }
  };
  const endBand = (surface: Surface) => bands.push({ ring: weights.length / sides - 1, surface });
  const shaft = (drop: number, r: number, across = 1, inset = 0, front = 1) =>
    addRing(0, (u, v) => [joint.x + side * r * (across * u - inset), joint.y - drop, r * front * v]);

  // The wide, upright rim follows the chest's profile front to back.
  function armhole(u: number, v: number, height: number, width: number, center: number): [number, number, number] {
    const y = joint.y + rise * (u * height - center);
    const r = torsoRadius(y);
    const z = v * Math.min(radius * width, r * depth * 0.75);
    const x = Math.sqrt(r * r - (z / depth) ** 2);
    return [side * x, y, z];
  }

  const shaftStart = cuff ? Math.min(length * 0.4, cuff.end - cuff.half) : length * 0.4;
  addRing(1, (u, v) => {
    const [x, y, z] = armhole(u, v, 1.20, 1.03, 0.32);
    return [x * 0.66, y, z];
  });
  // The first ring carries the chest into the cap. The next tapers into the arm's round cross-section.
  addRing(raglan ? 0.66 : 0.88, (u, v) => {
    const [x, y, z] = armhole(u, v, raglan ? 1.22 : 0.97, raglan ? 1.31 : 1.15, raglan ? 0.27 : 0.49);
    return [
      lerp(x, joint.x, raglan ? 0.44 : 0.21) + side * radius * ((raglan ? 0.54 : 0.42) * u - 0.12),
      y,
      z,
    ];
  });
  const capInset = raglan ? 0.33 : cuff ? 0.25 : 0.47;
  const capDrop = raglan ? 0.46 : cuff ? 0.72 : 0.87;
  addRing(raglan ? 0.28 : 0.08, (u, v) => [
    joint.x + side * radius * ((raglan ? 0.95 : 0.81) * u - capInset),
    joint.y - shaftStart * capDrop + rise * (raglan ? 0.09 : 0) * u,
    // Leave enough depth between the blended rings for the front of the cap to stay open on a high reach.
    radius * (raglan ? 1.20 : 1.08) * v,
  ]);
  if (cuff || raglan) shaft(shaftStart, upperRadius);
  else {
    // Ease the sloping sleeve into its full width below the cap.
    shaft(shaftStart, upperRadius, 0.86, 0.18, 0.94);
    shaft(length * 0.69, upperRadius);
  }
  if (cuff) {
    const start = cuff.end - cuff.half;
    if (start > length * 0.4) shaft(start, upperRadius);
    endBand("sleeve");
    shaft(cuff.end + cuff.half, upperRadius * 1.035);
    endBand("cuff");
    shaft(cuff.end + cuff.half, radius * 0.94);
  }
  const lowerRadius = cuff ? radius * 0.94 : radius * 0.97;
  shaft(length, lowerRadius);
  shaft(length + radius * 0.64, lowerRadius * 0.77);
  endBand(covered && !cuff ? "sleeve" : "skin");

  // Close the rounded overlap at the elbow with one vertex.
  const tip = weights.length;
  positions.push(joint.x, joint.y - length - radius, 0);
  weights.push(0);
  for (let i = 0; i < sides; i++) {
    const a = tip - sides + i, b = tip - sides + (i + 1) % sides;
    if (side > 0) indices.push(a, b, tip);
    else indices.push(a, tip, b);
  }
  const whole = new BufferGeometry();
  whole.setAttribute("position", new Float32BufferAttribute(positions, 3));
  whole.setIndex(indices);
  whole.computeVertexNormals();
  const normal = whole.getAttribute("normal");
  const torsoNormal = new Vector3(), armNormal = new Vector3();
  // Borrow the torso's shading at the root so the shaded deltoid follows the chest at their overlap.
  const dy = rise * 0.025;
  for (let i = 0; i < sides * 2; i++) {
    const [, y, z] = positions.slice(i * 3, i * 3 + 3);
    const r = torsoRadius(y);
    const slope = (torsoRadius(y + dy) - torsoRadius(y - dy)) / (2 * dy);
    const x = side * Math.sqrt(Math.max(0, r * r - (z / depth) ** 2));
    torsoNormal.set(x, -r * slope, z / (depth * depth)).normalize();
    armNormal.fromBufferAttribute(normal, i).lerp(torsoNormal, i < sides ? 1 : 0.55).normalize();
    normal.setXYZ(i, armNormal.x, armNormal.y, armNormal.z);
  }
  let first = 0;
  const sections = bands.map(({ ring, surface }) => {
    const isLast = ring === bands.at(-1)!.ring;
    const from = first * sides, to = (ring + 1) * sides + Number(isLast);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions.slice(from * 3, to * 3), 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(normal.array.slice(from * 3, to * 3), 3));
    const faces = indices.slice(first * sides * 6, isLast ? undefined : ring * sides * 6);
    geometry.setIndex(faces.map((index) => index - from));
    first = ring;
    return { geometry, torsoWeights: Float32Array.from(weights.slice(from, to)), surface };
  });
  whole.dispose();
  return sections;
}

/** Continue the rash guard's side panel over the armhole where it meets the sleeve. */
export function shadeArmhole(geometry: BufferGeometry, torsoWeights: Float32Array, panel: Color) {
  const color = geometry.getAttribute("color");
  const sleeve = new Color();
  for (let i = 0; i < torsoWeights.length && torsoWeights[i] > 0; i++) {
    const amount = MathUtils.smoothstep(torsoWeights[i], 0, 0.53);
    sleeve.setRGB(color.getX(i), color.getY(i), color.getZ(i)).lerp(panel, amount);
    color.setXYZ(i, sleeve.r, sleeve.g, sleeve.b);
  }
}
