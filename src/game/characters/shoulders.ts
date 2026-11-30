import { BufferGeometry, Color, Float32BufferAttribute, MathUtils, Vector3 } from "three";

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
  // Keep a broader cap on the swimming top through the overhead part of the stroke.
  const capRadius = raglan ? radius * 1.22 : upperRadius;
  const capCenter = raglan ? side * torsoRadius(joint.y) * 0.90 : joint.x;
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
  const shaft = (drop: number, r: number, center = joint.x) =>
    addRing(0, (u, v) => [center + side * r * u, joint.y - drop, r * v]);

  function root(u: number, v: number): [number, number, number] {
    const y = joint.y + rise * (u - 0.19);
    const r = torsoRadius(y);
    const z = v * Math.min(radius * 0.94, r * depth * 0.64);
    const x = 0.70 * Math.sqrt(r * r - (z / depth) ** 2);
    return [side * x, y, z];
  }

  addRing(1, root);
  addRing(raglan ? 0.88 : 0.74, (u, v) => {
    const [x, y, z] = root(u, v);
    return [lerp(x, capCenter + side * capRadius * u, 0.53), y + rise * 0.15,
      lerp(z, capRadius * v, raglan ? 0.74 : 0.55)];
  });
  addRing(raglan ? 0.14 : 0.28, (u, v) => [
    raglan ? capCenter + side * capRadius * 1.04 * u : joint.x + side * capRadius * (1.04 * u - 0.1),
    joint.y + rise * (u * 0.46 - 0.27),
    capRadius * v,
  ]);
  const shaftStart = cuff ? Math.min(length * 0.4, cuff.end - cuff.half) : length * 0.4;
  shaft(shaftStart, upperRadius, raglan ? lerp(joint.x, capCenter, 0.25) : joint.x);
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
  shaft(length + radius, radius * 0.02);
  endBand(covered && !cuff ? "sleeve" : "skin");

  const whole = new BufferGeometry();
  whole.setAttribute("position", new Float32BufferAttribute(positions, 3));
  // Close the tip at the elbow; the shoulder's open end stays inside the torso.
  const last = weights.length - sides;
  for (let i = 1; i < sides - 1; i++) {
    if (side > 0) indices.push(last, last + i, last + i + 1);
    else indices.push(last, last + i + 1, last + i);
  }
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
    const from = first * sides, to = (ring + 1) * sides;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions.slice(from * 3, to * 3), 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(normal.array.slice(from * 3, to * 3), 3));
    const faces = indices.slice(first * sides * 6, ring === bands.at(-1)!.ring ? undefined : ring * sides * 6);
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
    const amount = MathUtils.smoothstep(torsoWeights[i], 0.03, 0.79);
    sleeve.setRGB(color.getX(i), color.getY(i), color.getZ(i)).lerp(panel, amount);
    color.setXYZ(i, sleeve.r, sleeve.g, sleeve.b);
  }
}
