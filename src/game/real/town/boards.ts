// The town's changing sheets. Only the timber and iron belong to this look. The game keeps
// the canvas, including while it repaints it at midnight or after a picture has arrived.
import * as THREE from "three";
import { BOARD } from "../../noticeboard/prop";
import { Kit, type RGB } from "../kit";
import { materials, type Look } from "../materials";
import { POSTS } from "../west/where";
import { groundY } from "./ground";

// Just north of the stalls on the square, still read from the west. Move the place for
// the learner's feet by the very same amount. The other look keeps its own BOARD.
const x = 35.5, z = -19.85;
export const NOTICE = { ...BOARD, x, z, read: { ...BOARD.read, x: x + BOARD.read.x - BOARD.x, z: z + BOARD.read.z - BOARD.z } };

export interface BoardSource {
  notice: THREE.Texture;
}

const honey: RGB = [0.65, 0.37, 0.16], dark: RGB = [0.29, 0.13, 0.048], iron: RGB = [0.045, 0.054, 0.05];
const sides = [-1, 1];

// A little gable over the page. The visible tacks line up with the ones painted on the paper.
function noticeFrame(k: Kit, w: number, h: number, floor: number) {
  const top = h / 2 + 0.09;
  k.box("oak", 0, -h / 2, -0.07, w, h, 0.14, { tint: dark, bevel: 0.008 });
  for (const s of sides) {
    const post = s * (w / 2 + 0.057);
    k.box("oak", post, floor - 0.04, -0.06, 0.13, top - floor + 0.09, 0.18, { tint: honey, bevel: 0.009 });
    k.box("steel", post, floor - 0.01, -0.06, 0.15, 0.18, 0.2, { tint: iron, bevel: 0.008 });
    k.box("oak", 0, s * (h / 2 + 0.048) - 0.054, -0.05, w, 0.108, 0.16, { tint: honey, bevel: 0.009 });
    k.box("oak", 0, s * (h / 2 + 0.09) - 0.022, -0.045, w + 0.32, 0.044, 0.23, { tint: dark, bevel: 0.008 });
    for (const t of sides) {
      const y = t * (h / 2 + 0.043);
      k.tube("steel", [[post, y, 0.029], [post, y, 0.041]], 0.019, 6, { tint: iron });
    }
    const tx = s * w * (0.5 - 22 / 384), ty = h * (0.5 - 21 / 256);
    k.tube("steel", [[tx, ty, 0], [tx, ty, 0.015]], 0.018, 8, { tint: [0.88, 0.48, 0.12] });
    // Rows of overlapping cedar shingles, with a board under the eaves.
    const half = w / 2 + 0.24;
    k.box("oak", 0, top, -0.05 + s * 0.27, 2 * half, 0.062, 0.065, { tint: honey, bevel: 0.007 });
    k.rect("cedar", [-half * s, top + 0.025, -0.05 + s * 0.37], [2 * half * s, 0, 0], [0, 0.21, -s * 0.37]);
    k.rect("oak", [half * s, top + 0.024, -0.05 + s * 0.37], [-2 * half * s, 0, 0], [0, 0.21, -s * 0.37], { tint: dark });
    k.poly("oak", [s * (half - 0.018), top, -0.05], [0, 0, -s], [0, 1, 0],
      [[-0.355, 0], [0.355, 0], [0.355, 0.03], [0, 0.233], [-0.355, 0.03]], [], { tint: honey });
  }
  k.box("steel", 0, top + 0.211, -0.05, w + 0.5, 0.043, 0.078, { tint: iron, bevel: 0.008 });
}

export class Boards {
  private group = new THREE.Group();
  private posts: [number, number][] = [];

  constructor(parent: THREE.Object3D, look: Look, source: BoardSource) {
    const loose = { ...look, lightMap: null, open: true };
    const k = new Kit(), w = NOTICE.width, h = 1.22;
    const floor = groundY(x, z);
    k.at(x, floor + 1.63, z, NOTICE.rot, () => noticeFrame(k, w, h, -1.63));
    this.group.add(k.build(materials(loose)));
    const pic = materials({ ...loose, sheets: { pic: source.notice } })("pic");
    const page = new THREE.PlaneGeometry(w, h);
    page.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(16).fill(1), 4));
    const sheet = new THREE.Mesh(page, pic);
    sheet.position.set(x - 0.005, floor + 1.63, z);
    sheet.rotation.y = NOTICE.rot;
    sheet.name = "real-noticeboard";
    sheet.receiveShadow = true;
    this.group.add(sheet);
    parent.add(this.group);
    // The same round obstacles as the town's other loose posts (about.ts).
    for (let i = -3; i <= 3; i++) this.posts.push([x, z + i * w / 6]);
    POSTS.push(...this.posts);
  }

  dispose() {
    this.group.removeFromParent();
    for (const p of this.posts) {
      const i = POSTS.indexOf(p);
      if (i >= 0) POSTS.splice(i, 1);
    }
    this.group.traverse(o => {
      if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose(); }
    });
  }
}
