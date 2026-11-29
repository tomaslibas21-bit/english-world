import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { covers } from "../talkShot";
import { adView, type AdSpot } from "./spots";

export const READING_VIEWPORTS = {
  portrait: { width: 390, height: 844, phone: true, dpr: 3 },
  landscape: { width: 844, height: 390, phone: true, dpr: 3 },
  desktop: { width: 1280, height: 800, phone: false, dpr: 1 },
};

export interface ReadingViewport { width: number; height: number; phone: boolean }

export function readingFrameSize(spot: AdSpot, { width, height, phone }: ReadingViewport) {
  const portrait = phone && height > width;
  return {
    maxWidth: phone ? (portrait ? spot.portraitWidth ?? 0.80 : 0.70) : 0.78,
    maxHeight: phone ? (portrait ? 0.62 : spot.kind === "wall" ? 0.65 : 0.76) : spot.desktopReading?.height ?? 0.45,
  };
}

export function adPrintPoint(spot: AdSpot, u: number, v: number, depth = 0) {
  const [x, y, z] = spot.position;
  const right = (u - 0.5) * spot.size[0];
  return new Vector3(x + right * Math.cos(spot.facing) + depth * Math.sin(spot.facing),
    y + (0.5 - v) * spot.size[1], z - right * Math.sin(spot.facing) + depth * Math.cos(spot.facing));
}

export function readingBoard(spot: AdSpot) {
  return spot.kind !== "radio" && spot.kind !== "truck";
}

export function* readingViews(spot: AdSpot, frameCorners: readonly Vector3[], player: Vector3,
  { width, height, phone }: ReadingViewport, fitPlayer = false) {
  const center = adPrintPoint(spot, 0.5, 0.5);
  const corners = [0, 1].flatMap((u) => [0, 1].map((v) => adPrintPoint(spot, u, v)));
  const head = player.clone().add(new Vector3(0, 1.84, 0));
  const shoulder = player.clone().add(new Vector3(0, 1.42, 0));
  const body = { x: player.x, y: player.y, z: player.z, top: head.y, r: 0.43 };
  const samples = [0, 0.25, 0.5, 0.75, 1].flatMap((u) => [0, 0.25, 0.5, 0.75, 1].map((v) => adPrintPoint(spot, u, v)));
  const eye = adView(spot);
  const camera = new PerspectiveCamera(50, width / height, 0.1, 900);
  const tan = Math.tan(MathUtils.degToRad(25));
  const portrait = phone && height > width;
  const centerFrame = portrait && spot.portraitCentered;
  const frameLimit = 0.90; // Five percent of the viewport on each side.
  const { maxWidth, maxHeight } = readingFrameSize(spot, { width, height, phone });
  const lens = portrait ? spot.portraitReading : phone ? undefined : spot.desktopReading;
  const distance = lens?.distance ?? spot.distance ?? 5;
  const side = Math.sign((player.x - center.x) * Math.cos(spot.facing) - (player.z - center.z) * Math.sin(spot.facing)) || 1;
  const yawOffsets = [-0.14, -0.32, 0, 0.20, -0.50, 0.40, -0.68, 0.60, -0.86, 0.85];
  if (lens) yawOffsets.unshift(0, -0.08, 0.08);

  // Try the authored street-side eye first, then around either shoulder. The lens fits the actual projected corners.
  for (const yawOffset of yawOffsets) {
    const yaw = spot.facing + (lens ? 0 : spot.viewYaw ?? 0) + yawOffset * side;
    if (Math.cos(yaw - spot.facing) < 0.62) continue;
    for (const [reach, lift] of [[1, 0], [0.76, -0.23], [0.55, -0.38], [1.16, 0.18], [0.90, 0.55],
      [0.82, 1.1], [1.30, 1.0], [0.6, 1.0], [1.55, 0.15], [1.1, -1.1], [1.45, -1.5],
      [0.72, -1.65], [0.58, -1.82], [0.46, -1.9], [1.0, -2.02]]) {
      camera.position.set(center.x + Math.sin(yaw) * distance * reach, (lens?.eyeHeight ?? eye.y) + lift,
        center.z + Math.cos(yaw) * distance * reach);
      if (lens?.maxAngle && Math.cos(yaw - spot.facing) * distance * reach / camera.position.distanceTo(center) <
        Math.cos(MathUtils.degToRad(lens.maxAngle))) continue;
      if (samples.some((point) => covers(camera.position, point, body))) continue;
      camera.clearViewOffset();
      camera.fov = 50;
      camera.updateProjectionMatrix();
      camera.lookAt(center);
      camera.updateMatrixWorld();

      const projected = corners.map((point) => point.clone().project(camera));
      const left = Math.min(...projected.map(({ x }) => x)), right = Math.max(...projected.map(({ x }) => x));
      const bottom = Math.min(...projected.map(({ y }) => y)), top = Math.max(...projected.map(({ y }) => y));
      const frame = frameCorners.map((point) => point.clone().project(camera).x);
      const frameLeft = Math.min(...frame), frameRight = Math.max(...frame);
      let scale = Math.max((right - left) / (2 * maxWidth), (top - bottom) / (2 * maxHeight),
        (frameRight - frameLeft) / (2 * frameLimit));
      const actor = [head, shoulder].map((point) => point.clone().project(camera));
      if (actor.some(({ z }) => Math.abs(z) >= 1)) continue;
      const ax = centerFrame ? [] : actor.map((p) => p.x), ay = actor.map((p) => p.y);
      const actorXMargin = lens?.maxAngle ? 0.025 : 0.12;
      // Allow more room below the phone print for the over-the-shoulder composition.
      const upper = portrait ? 0.62 : 0.98, lower = portrait ? 0.79 : 0.98;
      const fit = (min: number, max: number, values: number[], margin: number, low: number, high: number) =>
        Math.max((max - Math.min(...values)) / (high + 1 - margin),
          (Math.max(...values) - min) / (low + 1 - margin),
          (Math.max(...values) - Math.min(...values)) / (2 - 2 * margin));
      if (fitPlayer) scale = Math.max(scale, fit(frameLeft, frameRight, ax, actorXMargin, frameLimit, frameLimit),
        fit(bottom, top, ay, 0.08, lower, upper));
      const shift = (min: number, max: number, values: number[], margin: number, low: number, high: number, offset = 0, minOffset = -Infinity) => {
        const center = (min + max) / (2 * scale);
        const lo = Math.max(max / scale - high, ...values.map((value) => value / scale - 1 + margin));
        const hi = Math.min(min / scale + low, ...values.map((value) => value / scale + 1 - margin), center - minOffset);
        return lo <= hi + 1e-9 ? MathUtils.clamp(center - offset, lo, hi) : undefined;
      };
      // Clear the compact quest card on desktop and the minimap/menu and controls on portrait phones.
      const x = shift(frameLeft, frameRight, ax, actorXMargin, frameLimit, frameLimit, phone ? 0 : 0.16, phone ? -Infinity : 0.03);
      const y = shift(bottom, top, ay, 0.08, lower, upper);
      if (x === undefined || y === undefined) continue;

      camera.fov = MathUtils.radToDeg(2 * Math.atan(tan * scale));
      camera.setViewOffset(width, height, x * width / 2, -y * height / 2, width, height);
      yield camera.clone();
    }
  }
}
