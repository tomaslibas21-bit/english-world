import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { covers } from "../talkShot";
import { adView, type AdSpot } from "./spots";

export const READING_VIEWPORTS = {
  portrait: { width: 390, height: 844, phone: true, dpr: 3 },
  landscape: { width: 844, height: 390, phone: true, dpr: 3 },
  desktop: { width: 1280, height: 800, phone: false, dpr: 1 },
};

export interface ReadingViewport { width: number; height: number; phone: boolean }

export function adPrintPoint(spot: AdSpot, u: number, v: number, depth = 0) {
  const [x, y, z] = spot.position;
  const right = (u - 0.5) * spot.size[0];
  return new Vector3(x + right * Math.cos(spot.facing) + depth * Math.sin(spot.facing),
    y + (0.5 - v) * spot.size[1], z - right * Math.sin(spot.facing) + depth * Math.cos(spot.facing));
}

export function readingBoard(spot: AdSpot) {
  return spot.kind !== "plane" && spot.kind !== "radio" && spot.kind !== "truck";
}

export function* readingViews(spot: AdSpot, player: Vector3, { width, height, phone }: ReadingViewport, fitPlayer = false) {
  const center = adPrintPoint(spot, 0.5, 0.5);
  const corners = [0, 1].flatMap((u) => [0, 1].map((v) => adPrintPoint(spot, u, v)));
  const head = player.clone().add(new Vector3(0, 1.84, 0));
  const shoulder = player.clone().add(new Vector3(0, 1.42, 0));
  const body = { x: player.x, y: player.y, z: player.z, top: head.y, r: 0.43 };
  const samples = [0, 0.25, 0.5, 0.75, 1].flatMap((u) => [0, 0.25, 0.5, 0.75, 1].map((v) => adPrintPoint(spot, u, v)));
  const eye = adView(spot);
  const camera = new PerspectiveCamera(50, width / height, 0.1, 900);
  const tan = Math.tan(MathUtils.degToRad(25));
  const maxWidth = phone ? 0.70 : 0.78;
  const maxHeight = phone ? (width > height ? 0.76 : 0.72) : 0.45;
  const distance = spot.distance ?? 5;
  const side = Math.sign((player.x - center.x) * Math.cos(spot.facing) - (player.z - center.z) * Math.sin(spot.facing)) || 1;

  // Try the authored street-side eye first, then around either shoulder. The lens fits the actual projected corners.
  for (const yawOffset of [side * -0.14, side * -0.32, 0, side * 0.20, side * -0.50, side * 0.40, side * -0.68, side * 0.60, side * -0.86, side * 0.85]) {
    const yaw = spot.facing + yawOffset;
    if (Math.cos(yaw - spot.facing) < 0.62) continue;
    for (const [reach, lift] of [[1, 0], [0.76, -0.23], [0.55, -0.38], [1.16, 0.18], [0.90, 0.55],
      [0.82, 1.1], [1.30, 1.0], [0.6, 1.0], [1.55, 0.15], [1.1, -1.1], [1.45, -1.5],
      [0.72, -1.65], [0.58, -1.82], [0.46, -1.9], [1.0, -2.02]]) {
      camera.position.set(center.x + Math.sin(yaw) * distance * reach, eye.y + lift, center.z + Math.cos(yaw) * distance * reach);
      if (samples.some((point) => covers(camera.position, point, body))) continue;
      camera.clearViewOffset();
      camera.fov = 50;
      camera.updateProjectionMatrix();
      camera.lookAt(center);
      camera.updateMatrixWorld();

      const projected = corners.map((point) => point.clone().project(camera));
      const left = Math.min(...projected.map(({ x }) => x)), right = Math.max(...projected.map(({ x }) => x));
      const bottom = Math.min(...projected.map(({ y }) => y)), top = Math.max(...projected.map(({ y }) => y));
      let scale = Math.max((right - left) / (2 * maxWidth), (top - bottom) / (2 * maxHeight));
      const actor = [head, shoulder].map((point) => point.clone().project(camera));
      if (actor.some(({ z }) => Math.abs(z) >= 1)) continue;
      if (fitPlayer) {
        const fit = (min: number, max: number, values: number[], margin: number) =>
          Math.max((max - Math.min(...values)) / (1.97 - margin), (Math.max(...values) - min) / (1.97 - margin));
        scale = Math.max(scale, fit(left, right, actor.map((p) => p.x), 0.12), fit(bottom, top, actor.map((p) => p.y), 0.08));
      }
      const shift = (min: number, max: number, values: number[], margin: number) => {
        const lo = Math.max(max / scale - 0.98, ...values.map((value) => value / scale - 1 + margin));
        const hi = Math.min(min / scale + 0.98, ...values.map((value) => value / scale + 1 - margin));
        return lo <= hi ? MathUtils.clamp((min + max) / (2 * scale), lo, hi) : undefined;
      };
      const x = shift(left, right, actor.map((p) => p.x), 0.12);
      const y = shift(bottom, top, actor.map((p) => p.y), 0.08);
      if (x === undefined || y === undefined) continue;

      camera.fov = MathUtils.radToDeg(2 * Math.atan(tan * scale));
      camera.setViewOffset(width, height, x * width / 2, -y * height / 2, width, height);
      yield camera.clone();
    }
  }
}
