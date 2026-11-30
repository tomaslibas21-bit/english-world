import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { AdBoard } from "./board";

const firstPass = 180;
const passSeconds = 36;
const startX = -155, endX = 165;
const bannerGap = 3.4;

function aircraftHeight(base: number, bannerX: number) {
  // Climb above the pier's gable, while keeping the banner in the beach's usual horizon view elsewhere.
  return base + 7.5 * Math.max(0, 1 - Math.abs(bannerX + 30) / 35);
}

function airframe() {
  const parts: THREE.BufferGeometry[] = [];
  const add = (part: THREE.BufferGeometry, hex: string) => {
    const color = new THREE.Color(hex), colors = new Float32Array(part.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    part.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    parts.push(part);
  };
  const cream = "#eee1bd", red = "#a44438", glass = "#4f7f8a";
  add(new THREE.CylinderGeometry(0.46, 0.22, 3.8, 8).rotateZ(-Math.PI / 2), cream);
  add(new THREE.CylinderGeometry(0.32, 0.45, 0.46, 8).rotateZ(-Math.PI / 2).translate(2.05, 0, 0), red);
  add(new THREE.BoxGeometry(1.24, 0.14, 5.4).translate(0.26, 0.45, 0), cream);
  add(new THREE.BoxGeometry(0.65, 0.13, 1.9).translate(-1.62, 0.1, 0), red);
  add(new THREE.BoxGeometry(0.60, 0.66, 0.10).rotateZ(-0.24).translate(-1.62, 0.42, 0), red);
  add(new THREE.BoxGeometry(0.72, 0.32, 0.79).translate(0.55, 0.23, 0), glass);
  add(new THREE.BoxGeometry(0.08, 1.44, 0.14).translate(2.37, 0, 0), "#303940");
  add(new THREE.BoxGeometry(2.8, 0.045, 0.045).rotateZ(0.28).translate(-3.05, -0.43, 0), "#6e6755");
  const geometry = mergeGeometries(parts)!.scale(0.76, 0.76, 0.76);
  parts.forEach((part) => part.dispose());
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));
}

export class BannerPlane {
  readonly craft = airframe();
  private next = firstPass;
  private began?: number;

  constructor(private board: AdBoard, private random = Math.random) {
    this.craft.name = "ad:beach-airframe";
    this.craft.visible = false;
  }

  due(now: number) { return this.began === undefined && now >= this.next; }

  start(now: number, preview = false) { this.began = preview ? now - 8 : now; }

  update(now: number, allowed: boolean, shown: boolean) {
    if (this.began === undefined) return false;
    const age = now - this.began;
    if (!allowed || age >= passSeconds) {
      this.began = undefined;
      this.next = now + 360 + this.random() * 240;
      this.craft.visible = false;
      return false;
    }
    this.craft.visible = shown;
    const [_, y, z] = this.board.spot.position;
    const x = THREE.MathUtils.lerp(startX, endX, age / passSeconds);
    const bannerX = x - bannerGap - this.board.spot.size[0] / 2;
    const flyY = aircraftHeight(y, bannerX) + Math.sin(age * 0.85) * 0.22;
    this.craft.position.set(x, flyY, z);
    this.board.center.set(bannerX, flyY - 0.62, z);
    this.board.mesh.position.copy(this.board.center);
    this.board.mesh.rotation.z = Math.sin(age * 1.5) * 0.028;
    const vertices = this.board.mesh.geometry.getAttribute("position");
    const half = this.board.spot.size[0] / 2;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i);
      const ripple = Math.sin(x * 0.68 + age * 4) * 0.15 * (half - x) / (half * 2);
      vertices.setZ(i, (i < vertices.count / 2 ? 0.007 : -0.007) + ripple);
    }
    vertices.needsUpdate = true;
    this.board.bounds.center.copy(this.board.center);
    return true;
  }

  dispose() {
    this.craft.removeFromParent();
    this.craft.geometry.dispose();
    this.craft.material.dispose();
  }
}
