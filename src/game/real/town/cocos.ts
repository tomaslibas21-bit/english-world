// Don Polo is the same extra as in the conversation. Borrow his arms only for the show.
import * as THREE from "three";
import type { TalkLayout } from "../../talkLayout";
import type { One } from "../folk";
import type { Tier } from "../materials";
import { CocoProps } from "./coco-props";
import { Polo, type Cue } from "./polo";

type Frame = Pick<TalkLayout, "width" | "height" | "picture"> & Partial<Pick<TalkLayout, "obstacles">>;

export class Cocos {
  private polo: Polo; private props: CocoProps;
  private hidden: THREE.Mesh[] = [];
  private box?: Frame["picture"]; private width = 0; private height = 0;

  constructor(readonly one: One, public cue: Cue, tier: Tier) {
    this.polo = new Polo(one, cue.large); this.props = new CocoProps(tier, cue.straw);
    one.root.add(this.props.root); one.s.act = this.act;
    for (const h of one.life!.things) if (h.m.visible) this.hidden.push(h.m);
  }

  private act = (o: One, dt: number) => {
    // Let him speak and blink as usual, then dress the same skeleton in the working pose.
    o.s.act = undefined; o.rot = 0; o.pose(null, dt); o.s.act = this.act;
    for (const h of this.hidden) h.visible = false;
    this.polo.pose(this.cue); this.props.update(this.polo);
    o.root.updateMatrixWorld(true);
    o.L.turn.setFromMatrix4(o.bones[5].matrixWorld).transpose().multiplyScalar(1 / o.size);
    return true;
  };

  frame(cam: THREE.PerspectiveCamera, size: THREE.Vector2, layout: Frame | null) {
    // Under the awning, just over the stock. Fit the full throw, his face, both wrists and the block
    // to what the conversation leaves clear. Don't zoom in and out with the length of each caption.
    const w = layout?.width ?? size.x, h = layout?.height ?? size.y;
    let b = layout?.picture ?? { x0: 0, x1: w, y0: 0, y1: h };
    const area = (q: typeof b) => Math.max(0, q.x1 - q.x0) * Math.max(0, q.y1 - q.y0);
    for (const r of layout?.obstacles ?? []) {
      if (r.x0 >= b.x1 || r.x1 <= b.x0 || r.y0 >= b.y1 || r.y1 <= b.y0) continue;
      const best = [{ ...b, x0: r.x1 }, { ...b, x1: r.x0 }, { ...b, y0: r.y1 }, { ...b, y1: r.y0 }]
        .reduce((a, c) => area(a) > area(c) ? a : c);
      if (area(best) > 0) b = best;
    }
    const old = this.box;
    if (old && w === this.width && h === this.height) {
      const both = { x0: Math.max(old.x0, b.x0), x1: Math.min(old.x1, b.x1), y0: Math.max(old.y0, b.y0), y1: Math.min(old.y1, b.y1) };
      if (area(both) > area(b) * 0.45) b = both;
    }
    this.box = b; this.width = w; this.height = h;
    const o = this.one, y = o.root.position.y;
    cam.position.set(o.x, y + 1.89, o.z + 1.28); cam.lookAt(o.x, y + 1.44, o.z + 0.26);
    cam.fov = 2 * Math.atan(0.5 * h * Math.max(1.03 / (b.x1 - b.x0), 0.93 / (b.y1 - b.y0))) * 180 / Math.PI;
    cam.setViewOffset(w, h, (w - b.x0 - b.x1) / 2, (h - b.y0 - b.y1) / 2, w, h);
  }

  dispose() {
    this.one.s.act = undefined; for (const m of this.hidden) m.visible = true;
    this.props.dispose();
  }
}
