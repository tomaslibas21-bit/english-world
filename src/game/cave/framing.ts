import { PerspectiveCamera, Vector3 } from "three";
import type { GameCharacter } from "../characters";
import type { Interior } from "../world/interiors";
import type { Shot } from "../talkShot";
import { PATH, TREES, type Gate, type Stone } from "./plan";

type Space = NonNullable<Interior["wild"]>["space"];
type Actor = { ch: GameCharacter; sit?: boolean };

export function wildPersonY({ ch, sit }: Actor, fraction: number) {
  return ch.root.position.y + (sit ? (ch.seatY ?? 0.5) - ch.height * 0.66 / 1.75 : 0) + ch.height * fraction;
}

const ANGLES = [90, 70, 52, 36, 24, 110, 0].flatMap((d) => [d, -d]).map((d) => d * Math.PI / 180);
const FAR = [1, 1.14, 1.3, 1.48, 1.69, 1.93, 2.2, 0.85, 0.7, 0.58, 0.48, 0.4];
const NEAR = [0.4, 0.48, 0.58, 0.7, 0.85, 1, 1.2, 1.45];

export function fitTalkWild(space: Space, first: Shot, distance: number, who: Actor[],
  fits: (shot: Shot, loose: boolean) => boolean, uncovered: (shot: Shot) => boolean, upright: boolean): Shot {
  const learner = who[0].ch.root.position, actor = who[1].ch.root.position;
  const back = new Vector3(learner.x - actor.x, 0, learner.z - actor.z);
  if (back.lengthSq() < 0.01) back.set(0, 0, 1);
  back.normalize();
  const side = new Vector3(-back.z, 0, back.x);
  const faces = who.map((n) => n.ch.root.position.clone().setY(wildPersonY(n, 0.9)));
  const chests = who.map((n) => n.ch.root.position.clone().setY(wildPersonY(n, 0.62)));
  const raises = upright ? [0, 0.15, 0.3] : [0];
  const pos = new Vector3(), look = new Vector3();
  const shot: Shot = { pos, look };
  for (const loose of [false, true]) {
    const aim = loose ? faces[1] : first.look;
    for (const angle of ANGLES) {
      const x = back.x * Math.cos(angle) + side.x * Math.sin(angle);
      const z = back.z * Math.cos(angle) + side.z * Math.sin(angle);
      for (const scale of loose ? NEAR : FAR) {
        const d = distance * scale;
        if (d > 13) continue;
        for (const slope of [0.3, 0.2, 0.12]) {
          pos.set(aim.x + x * d, aim.y + Math.max(0.35, d * slope), aim.z + z * d);
          look.copy(aim);
          if (space.inside(pos) || !uncovered(shot)) continue;
          if (!faces.every((face, i) => (loose && i === 0) || (space.free(pos, face) >= 0.999 && space.free(pos, chests[i]) >= 0.999))) continue;
          for (const raise of raises) {
            look.copy(aim).setY(aim.y + raise - (loose ? 0.12 : 0));
            if (fits(shot, loose)) return shot;
          }
        }
      }
    }
  }
  look.copy(faces[1]).y -= 0.12;
  pos.copy(look).addScaledVector(back, 3).addScaledVector(side, 0.7);
  pos.y += 0.8;
  pos.lerpVectors(look, pos, Math.min(1, space.free(look, pos) * 0.9));
  return shot;
}

export function aimTree(space: Space, at: Vector3, camera: Vector3, upright: boolean) {
  const tree = TREES[1];
  const dir = new Vector3(tree.x - at.x, 0, tree.z - at.z);
  if (dir.lengthSq() < 0.01) dir.set(0, 0, -1);
  dir.normalize();
  const side = new Vector3(dir.z, 0, -dir.x);
  const look = new Vector3(tree.x, upright ? 6 : 3.6, tree.z);
  const head = new Vector3(at.x, at.y + 1.5, at.z);
  const pos = new Vector3();
  const now = Math.sign((camera.x - at.x) * side.x + (camera.z - at.z) * side.z) || 1;
  for (const back of upright ? [9.5, 8, 6.5, 5] : [7.5, 6.5, 5.5, 4.5]) {
    for (const sign of [now, -now]) {
      for (const off of upright ? [1.3, 0.8] : [2.6, 1.8, 1.1]) {
        pos.copy(at).addScaledVector(dir, -back).addScaledVector(side, sign * off).setY(at.y + 2.3 + back * 0.08);
        if (!space.inside(pos) && space.free(pos, head) >= 0.999 && space.free(pos, look) >= 0.6) return { pos, look };
      }
    }
  }
  pos.copy(head).addScaledVector(dir, -3.2).setY(at.y + 2.4);
  pos.lerpVectors(head, pos, Math.min(1, space.free(head, pos) * 0.85));
  return { pos, look };
}

/** Select a shot in CSS pixels so the engraving clears the live quiz, including its microphone. */
export function aimStone(space: Space, stone: Stone, camera: PerspectiveCamera,
  screen: { width: number; height: number }, panel: { left: number; top: number }, portrait: boolean, gate?: Gate): Shot | null {
  const { width, height } = screen;
  const top = portrait ? 92 : 68;
  const bottom = portrait ? panel.top - 18 : height - 110;
  const rightEdge = portrait ? width - 16 : panel.left - 18;
  if (bottom <= top || rightEdge <= 16) return null;
  const normal = new Vector3(Math.sin(stone.rot), 0, Math.cos(stone.rot));
  const side = new Vector3(normal.z, 0, -normal.x);
  const face = new Vector3(stone.x, 1.45, stone.z).addScaledVector(normal, 0.235);
  const corners = [-0.37, 0.37].flatMap((x) => [-0.37, 0.37].map((y) =>
    face.clone().addScaledVector(side, x).add(new Vector3(0, y, 0))));
  const path = PATH.filter(([x, z]) => Math.hypot(x - stone.x, z - stone.z) < 16)
    .map(([x, z]) => new Vector3(x, 0.2, z));
  const accent = gate && nearGateAccent(stone, gate);
  const passage = gate && new Vector3(gate.x, 1.7, gate.z);
  const lens = new PerspectiveCamera(camera.fov, camera.aspect, 0.1, camera.far);
  const projected = new Vector3(), right = new Vector3();
  const tangent = Math.tan(camera.fov * Math.PI / 360);
  let best: Shot | null = null, bestScore = -Infinity;
  for (const distance of [3.5, 4.3, 5.4, 6.4, 2.8, 7.5]) {
    for (const offset of [-0.48, 0.48, 0, -0.75, 0.75]) {
      const pos = face.clone().addScaledVector(normal, distance).addScaledVector(side, offset * distance);
      pos.y += distance * 0.27;
      if (space.inside(pos) || space.free(pos, face) < 0.999 || corners.some((edge) => space.free(pos, edge) < 0.999)) continue;
      right.set(pos.z - face.z, 0, face.x - pos.x).normalize();
      for (const anchor of [0.5, 0.36, 0.64]) {
        const px = 16 + (rightEdge - 16) * anchor;
        const py = top + (bottom - top) * 0.46;
        const depth = pos.distanceTo(face);
        const look = face.clone().addScaledVector(right, (1 - 2 * px / width) * depth * tangent * camera.aspect);
        look.y += (2 * py / height - 1) * depth * tangent;
        lens.position.copy(pos);
        lens.lookAt(look);
        lens.updateMatrixWorld();
        const visible = (point: Vector3, lower = bottom, edge = rightEdge) => {
          projected.copy(point).project(lens);
          const x = (1 + projected.x) * width / 2, y = (1 - projected.y) * height / 2;
          return projected.z < 1 && projected.z > -1 && x >= 16 && x <= edge && y >= top && y <= lower;
        };
        if (!corners.every((corner) => visible(corner))) continue;
        const seenPath = path.some((point) => visible(point) && space.free(pos, point) >= 0.999);
        const seenAccent = accent && visible(accent, portrait ? height - 242 : height - 96, width - 16)
          && space.free(pos, accent) >= 0.999;
        const seenPassage = passage && visible(passage, portrait ? height - 242 : height - 96, width - 16)
          && space.free(pos, passage) >= 0.999;
        const score = Number(seenPath) * 5 + Number(!!seenAccent) * 7 + Number(!!seenPassage) * 3 - Math.abs(distance - 3.5)
          - Math.abs(anchor - 0.5) - pos.distanceTo(camera.position) * 0.05;
        if (score > bestScore) { best = { pos, look }; bestScore = score; }
      }
    }
  }
  return best;
}

export function nearGateAccent(stone: Stone, gate: Pick<Gate, "x" | "z">) {
  const turn = new Vector3(gate.x - stone.x, 0, gate.z - stone.z).normalize();
  return new Vector3(stone.x, 0.62, stone.z).addScaledVector(turn, 1.55)
    .addScaledVector(new Vector3(Math.sin(stone.rot), 0, Math.cos(stone.rot)), 0.7);
}

/** Frame the turn from the lit carving to the mouth, above the docked phrase. */
export function aimGatePassage(space: Space, at: Vector3, height: number, stone: Stone, gate: Gate,
  camera: PerspectiveCamera, screen: { width: number; height: number }, dockTop: number): (Shot & { fov: number }) | undefined {
  const first = nearGateAccent(stone, gate);
  const opening = new Vector3(gate.x, 1.8, gate.z);
  const approach = PATH[PATH.findIndex(([x, z]) => Math.hypot(x - gate.x, z - gate.z) < 1) - 1];
  const trail = approach ? new Vector3(approach[0], 0.52, approach[1]) : first;
  const back = new Vector3(at.x - gate.x, 0, at.z - gate.z).normalize();
  const side = new Vector3(back.z, 0, -back.x);
  const shoulders = at.clone().setY(at.y + 0.62 * height);
  const pack = at.clone().setY(at.y + 0.46 * height).addScaledVector(back, 0.42);
  const subjects = [first, trail, opening, shoulders, pack];
  const fov = screen.width < screen.height ? Math.max(60, camera.fov) : camera.fov;
  const lens = new PerspectiveCamera(fov, screen.width / screen.height, camera.near, camera.far);
  const pixel = new Vector3();
  const clear = (point: Vector3) => {
    pixel.copy(point).project(lens);
    const y = (1 - pixel.y) * screen.height / 2;
    return pixel.z > -1 && pixel.z < 1 && Math.abs(pixel.x) <= 1 - 32 / screen.width && y >= 75 && y <= dockTop - 16 &&
      space.free(lens.position, point) >= 0.999;
  };
  for (const distance of [4.8, 5.8, 6.8, 7.8]) {
    for (const angle of [-0.28, 0.28, -0.42, 0.42, -0.49, 0.49, -0.55, 0.55, -0.7, 0.7]) {
      const pos = at.clone().addScaledVector(back, distance * Math.cos(angle)).addScaledVector(side, distance * Math.sin(angle));
      pos.y += 3.35;
      if (space.inside(pos) || space.free(pos, opening) < 0.999) continue;
      const forward = Math.atan2(gate.x - pos.x, gate.z - pos.z);
      // Center the full span of the trail and the learner.
      const angles = subjects.map((point) => {
        const offset = Math.atan2(point.x - pos.x, point.z - pos.z) - forward;
        return Math.atan2(Math.sin(offset), Math.cos(offset));
      });
      const yaw = forward + (Math.min(...angles) + Math.max(...angles)) / 2;
      const look = new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(distance * 1.45).add(pos).setY(0.4);
      lens.position.copy(pos);
      lens.lookAt(look);
      lens.updateMatrixWorld();
      if (subjects.every(clear)) return { pos, look, fov };
    }
  }
}

/** Look through Bram's arch to the tree, with a clear point on its left-hand approach. */
export function aimBramDirection(space: Space, at: { x: number; z: number }, stone: Stone) {
  const tree = TREES[0];
  const pos = new Vector3(at.x, 2.8, at.z + 4);
  const head = new Vector3(at.x, 1.7, at.z);
  pos.lerpVectors(head, pos, Math.min(1, space.free(head, pos) * 0.92));
  const look = new Vector3(tree.x - 1.5, 2.4, tree.z);
  const face = new Vector3(stone.x, 1.45, stone.z);
  // The slab faces the path from the side. From the mouth, lead to the turn if its face is hidden.
  const front = (pos.x - stone.x) * Math.sin(stone.rot) + (pos.z - stone.z) * Math.cos(stone.rot);
  const cue = front > 1 && space.free(pos, face) >= 0.999 && space.free(head, face) >= 0.999
    ? face : PATH.slice(2, 5).filter(([x]) => x < tree.x - tree.r).map(([x, z]) => new Vector3(x, 0.62, z))
      .find((point) => space.free(pos, point) >= 0.999 && space.free(head, point) >= 0.999);
  return { pos, look, cue };
}
