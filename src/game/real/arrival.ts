// The first visit's flight in the realistic look (the game's own: flyover.ts): low over the sea, past El Muelle, over the promenade
// and the square and down the avenue to the airport's door. A place and a look for each moment, walked through at the times given
// (cubic pieces through all of them), so it speeds up, rises and slows down like something with a weight; it leans into its bends.
import * as THREE from "three";

/** [second, the camera x y z, what it looks at x y z, angle] */
const KEYS: [number, number, number, number, number, number, number, number][] = [
  [0, -118, 5.2, -214, -44, 10, -84, 44], [3.2, -78, 5.6, -146, -20, 8, -66, 48], [5.4, -46, 11.5, -104, 4, 6, -52, 54], [7.3, -12, 15.6, -80, 30, 4, -38, 56],
  [9.1, 13, 15.4, -60, 42, 4, -28, 57], [11, 35, 15.6, -31, 76, 4.5, -12, 57], [12.8, 59, 11.6, -11.5, 112, 4, -8, 55], [14.5, 90, 6.2, -8.6, 132, 3.6, -8, 53], [16, 111, 3.6, -8, 137, 3, -8, 51], [17.2, 119.5, 2.4, -7.6, 138, 2.6, -8, 50],
];
/** How long it takes (s). */
export const ARRIVAL_SECONDS = 17.2;

const at = (t: number, c: number) => { const n = KEYS.length - 1; let i = 0; while (i < n - 1 && t > KEYS[i + 1][0]) i++; const m = (j: number) => { const a = KEYS[Math.max(0, j - 1)], b = KEYS[Math.min(n, j + 1)]; return (b[c] - a[c]) / (b[0] - a[0]); }, A = KEYS[i], B = KEYS[i + 1], h = B[0] - A[0], u = Math.min(1, Math.max(0, (t - A[0]) / h)), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * A[c] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * B[c] + (u3 - u2) * h * m(i + 1); };
const p = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), place = (t: number, o: THREE.Vector3) => o.set(at(t, 1), at(t, 2), at(t, 3));

/** Puts `cam` where the flight is at `t` seconds; `ground` gets the point ahead of it that the fine shadows are drawn round. */
export function arrivalAt(t: number, cam: THREE.PerspectiveCamera, ground: THREE.Vector3) {
  const s = Math.min(ARRIVAL_SECONDS, Math.max(0, t)), w = 0.35, sway = 1 - Math.min(1, s / 14) * 0.7; place(s, cam.position); cam.up.copy(Y); r.set(at(s, 4), at(s, 5), at(s, 6)); cam.lookAt(r); cam.fov = at(s, 7);
  const a = Math.max(0, s - w), b = Math.min(ARRIVAL_SECONDS, s + w); place(a, p); place(b, q); q.add(p).addScaledVector(cam.position, -2).divideScalar(w * w); side.set(1, 0, 0).applyQuaternion(cam.quaternion); // (which way it is pressed out of the bend)
  cam.rotateZ(Math.max(-0.11, Math.min(0.11, -q.dot(side) * 0.022))); cam.rotateX(Math.sin(s * 1.3) * 0.0016 * sway + Math.sin(s * 2.9 + 1) * 0.0008 * sway); cam.rotateY(Math.sin(s * 1.05 + 2) * 0.002 * sway);
  r.sub(cam.position); const far = Math.min(24, 8 + cam.position.y * 1.1), l = Math.hypot(r.x, r.z) || 1; ground.set(cam.position.x + (r.x / l) * far, 0, cam.position.z + (r.z / l) * far);
}
