// Don Polo is the same extra as in the conversation. Borrow his arms only for the show.
import * as THREE from "three";
import type { TalkLayout } from "../../talkLayout";
import type { One } from "../folk";
import type { Tier } from "../materials";
import { CocoProps } from "./coco-props";
import { Polo, type Cue } from "./polo";

type Frame = Pick<TalkLayout, "width" | "height" | "picture"> & Partial<Pick<TalkLayout, "obstacles">>;

export class Cocos {
  private polo: Polo | null = null; private cue: Cue | null = null; private props: CocoProps;
  private hidden: THREE.Mesh[] = [];
  private wide?: Frame; private box?: Frame["picture"]; private width = 0; private height = 0;

  constructor(readonly one: One, tier: Tier) {
    // Let the town prepare the materials during the order, before he picks up the blade.
    this.props = new CocoProps(tier); this.props.root.visible = false;
    one.root.add(this.props.root);
  }

  show(cue: Cue) {
    if (!this.props.ready) return false;
    this.cue = cue;
    if (this.props.root.visible && this.polo) return true;
    const one = this.one;
    this.polo = new Polo(one, cue.large); this.props.show(cue.straw);
    document.documentElement.setAttribute("data-cocos", "");
    one.s.act = this.act;
    for (const h of one.live()?.things ?? []) if (h.m.visible) this.hidden.push(h.m);
    return true;
  }

  private act = (o: One, dt: number) => {
    if (!this.polo || !this.cue) return false;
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
    // On wide screens the panel covers the window, but only its lower part carries words.
    // The usual lowTalk framing lets them cover the speaker's chest and both hands.
    const film = document.documentElement.dataset.look === "film";
    if (!layout && film && innerWidth >= 901 && innerHeight >= 521) {
      if (this.wide?.width !== innerWidth || this.wide.height !== innerHeight) {
        const top = document.querySelector(".convo > .transcript-window")?.getBoundingClientRect().top;
        if (top && top > 80) this.wide = { width: innerWidth, height: innerHeight, picture: { x0: 0, x1: innerWidth, y0: 48, y1: top - 8 } };
      }
      layout = this.wide ?? null;
    }
    const w = layout?.width ?? size.x, h = layout?.height ?? size.y;
    let b = layout?.picture ?? { x0: 0, x1: w, y0: 0, y1: h };
    let obstacles = layout?.obstacles ?? [];
    // The observer sees the new phone dock one frame after the show starts.
    if (!this.box && film && layout && w <= 900 && h >= w) {
      const top = document.querySelector(".convo")?.getBoundingClientRect().top;
      if (top && top > b.y0 + 20) {
        const dy = top - 10 - b.y1;
        b = { ...b, y1: b.y1 + dy };
        obstacles = obstacles.map(r => ({ ...r, y0: r.y0 + dy, y1: r.y1 + dy }));
      }
    } else if (!this.box && film && layout && h <= 520 && w > h) {
      const left = document.querySelector(".convo")?.getBoundingClientRect().left;
      if (left && left > b.x0 + 20) b = { ...b, x1: left - 10 };
    }
    const room = (q: typeof b) => Math.min((q.x1 - q.x0) / 1.03, (q.y1 - q.y0) / 0.93);
    for (const r of obstacles) {
      if (r.x0 >= b.x1 || r.x1 <= b.x0 || r.y0 >= b.y1 || r.y1 <= b.y0) continue;
      const best = [{ ...b, x0: r.x1 }, { ...b, x1: r.x0 }, { ...b, y0: r.y1 }, { ...b, y1: r.y0 }]
        .reduce((a, c) => room(a) > room(c) ? a : c);
      if (room(best) > 0) b = best;
    }
    const old = this.box;
    if (old && w === this.width && h === this.height) {
      const both = { x0: Math.max(old.x0, b.x0), x1: Math.min(old.x1, b.x1), y0: Math.max(old.y0, b.y0), y1: Math.min(old.y1, b.y1) };
      if (room(both) > room(b) * 0.85) b = both;
    }
    this.box = b; this.width = w; this.height = h;
    const o = this.one, y = o.root.position.y;
    cam.position.set(o.x, y + 1.89, o.z + 1.28); cam.lookAt(o.x, y + 1.44, o.z + 0.26);
    cam.fov = 2 * Math.atan(0.5 * h / room(b)) * 180 / Math.PI;
    cam.setViewOffset(w, h, (w - b.x0 - b.x1) / 2, (h - b.y0 - b.y1) / 2, w, h);
  }

  stop() {
    if (this.one.s.act === this.act) this.one.s.act = undefined;
    this.polo = this.cue = null;
    if (!this.props.root.visible) return;
    this.props.root.visible = false; this.box = this.wide = undefined;
    for (const m of this.hidden) m.visible = true;
    document.documentElement.removeAttribute("data-cocos");
    this.hidden.length = 0;
  }

  dispose() { this.stop(); this.props.dispose(); }
}
