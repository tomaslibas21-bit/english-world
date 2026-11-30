import * as THREE from "three";
import { boxGeo, colourMerge, cylGeo, type Colliders } from "../world/util";
import { groundFace } from "../world/shapes";
import { mergedVertexCount } from "../rides/crashGeometry";
import { BETOS_STAND, CALLER_CARD, LOTERIA_BULBS, LOTERIA_HOLDER, loteriaPicture, TABLE_SEAT, TABLE_Z, TABLES } from "./location";

/** The card front is a single-sided print. Turning the holder hides it behind the patterned back. */
export class CallerCardFace {
  private mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.304, 0.456), new THREE.MeshBasicMaterial({ toneMapped: false }));
  private loader = new THREE.ImageLoader();
  private revision = 0;

  constructor(holder: THREE.Object3D) {
    this.mesh.name = "loteria-card-face";
    this.mesh.position.z = 0.029;
    this.mesh.visible = false;
    holder.add(this.mesh);
  }

  get art() { return (this.mesh.material.map?.image as HTMLImageElement | undefined)?.src; }

  show(id?: string) {
    const revision = ++this.revision;
    const { material } = this.mesh;
    material.map?.dispose();
    material.map = null;
    this.mesh.visible = false;
    if (!id) return;
    this.loader.load(loteriaPicture(id), (image) => {
      if (revision !== this.revision) return;
      const texture = new THREE.Texture(image);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
      material.map = texture;
      material.needsUpdate = true;
      this.mesh.visible = true;
    });
  }

  dispose() {
    this.show();
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

export function loteriaTables(col: Colliders) {
  const group = new THREE.Group();
  group.name = "loteria-tables";
  const parts: [THREE.BufferGeometry, THREE.ColorRepresentation][] = [];
  const boardPrint: typeof parts = [];
  const bulbs: [THREE.BufferGeometry, THREE.ColorRepresentation][] = [];
  const wood = "#b6895f", iron = "#513d35", paper = "#fff0c8", red = "#aa3c40";
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) =>
    parts.push([boxGeo(w, h, d, x, y, z), color]);
  const table = (x: number, z: number, w: number, d: number, cloth: string) => {
    box(w, 0.12, d, x, 0.88, z, wood);
    box(w - 0.3, 0.025, d + 0.05, x, 0.95, z, cloth);
    // Woven borders run outside the seated players' boards and beans.
    for (const side of [-1, 1]) {
      parts.push(
        [new THREE.PlaneGeometry(w - 0.3, 0.055).rotateX(-Math.PI / 2)
          .translate(x, 0.966, z + side * (d / 2 - 0.045)), "#e6cfa2"],
        [new THREE.PlaneGeometry(w - 0.3, 0.018).rotateX(-Math.PI / 2)
          .translate(x, 0.966, z + side * (d / 2 - 0.008)), "#465c70"],
        [new THREE.PlaneGeometry(w - 0.3, 0.14).rotateY(side < 0 ? Math.PI : 0)
          .translate(x, 0.8925, z + side * (d / 2 + 0.027)), cloth],
        [new THREE.PlaneGeometry(w - 0.3, 0.025).rotateY(side < 0 ? Math.PI : 0)
          .translate(x, 0.843, z + side * (d / 2 + 0.030)), "#e6cfa2"],
      );
    }
    for (const offset of [-0.5, 0, 0.5]) {
      parts.push([new THREE.PlaneGeometry(0.09, 0.09).rotateX(-Math.PI / 2).rotateY(Math.PI / 4)
        .translate(x + offset, 0.966, z - 0.29), "#e6cfa2"]);
    }
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      box(0.12, 0.82, 0.12, x + dx * (w / 2 - 0.18), 0.41, z + dz * (d / 2 - 0.15), iron);
    }
    col.addBox(x, z, w, d);
  };
  const seats = [21.55, 22.75, 25.1, 26.2, 27.15];
  TABLES.forEach((x, i) => table(x, TABLE_Z, 3.35, 1, i === 0 ? "#c46b58" : "#6daca3"));
  for (const [i, x] of seats.entries()) {
    const z = TABLE_Z + 0.98;
    box(0.56, 0.09, 0.53, x, TABLE_SEAT - 0.045, z, wood);
    box(0.56, 0.35, 0.08, x, 0.70, z + 0.25, wood);
    for (const dx of [-0.23, 0.23]) for (const dz of [-0.21, 0.21]) box(0.065, 0.52, 0.065, x + dx, 0.26, z + dz, iron);
    col.addBox(x, z, 0.56, 0.54);
    // The original support surfaces sit inside the taller display backing.
    box(0.37, 0.025, 0.32, x, 0.97, TABLE_Z + 0.26, red);
    box(0.33, 0.015, 0.28, x, 0.99, TABLE_Z + 0.26, paper);
    const cardZ = TABLE_Z + 0.26, tilt = Math.atan2(0.12, 0.40), bean = i % 2 ? "#754331" : "#603329";
    const frontLip = 0.9625 + 0.02, centerY = frontLip + 0.06;
    const backing = new THREE.BoxGeometry(0.48, 0.08, 0.40);
    const p = backing.getAttribute("position");
    for (let j = 0; j < p.count; j++) {
      p.setY(j, p.getY(j) > 0 ? centerY - 0.30 * p.getZ(j) : 0.962);
    }
    // The underside meets the cloth.
    backing.setIndex(Array.from(backing.index!.array).filter((_, j) => j < 18 || j >= 24));
    backing.clearGroups();
    backing.computeVertexNormals();
    boardPrint.push([backing.translate(x, 0, cardZ), red]);
    const print = (g: THREE.BufferGeometry, ink: string) =>
      boardPrint.push([g.scale(1, 1, 1 / Math.cos(tilt)).rotateX(tilt).translate(x, centerY, cardZ), ink]);
    print(new THREE.PlaneGeometry(0.453, 0.376).rotateX(-Math.PI / 2).translate(0, 0.002, 0), paper);
    const tile = (outline: [number, number][], u: number, v: number, color: string) => {
      print(groundFace(outline.map(([a, b]) => [a * 1.61, b * 1.65])).translate(u, 0.005, v), color);
    };
    for (const [u, v, ink] of [[-0.11, -0.091, "#F6D6A5"], [0.11, -0.091, "#E2E4BE"],
      [-0.11, 0.091, "#F7DFA7"], [0.11, 0.091, "#F0D5B5"]] as const) {
      print(new THREE.PlaneGeometry(0.203, 0.168).rotateX(-Math.PI / 2).translate(u, 0.0035, v), ink);
    }
    print(new THREE.CircleGeometry(0.062, 6).rotateX(-Math.PI / 2).translate(-0.11, 0.005, -0.091), "#B94E3D");
    print(groundFace([[-0.079, -0.052], [-0.032, -0.018], [0.021, -0.055], [0.081, 0],
      [0.021, 0.055], [-0.032, 0.018], [-0.079, 0.052], [-0.065, 0]])
      .translate(0.11, 0.005, -0.091), "#267D78");
    tile([[-0.041, 0.024], [-0.025, 0.009], [-0.016, -0.023], [0, -0.032],
      [0.016, -0.023], [0.025, 0.009], [0.041, 0.024]], -0.11, 0.091, "#CF933D");
    for (const [u, v] of [[-0.18, -0.04], [-0.032, -0.14], [0.17, -0.021], [0.12, 0.127], [0.167, 0.145]]) {
      print(new THREE.TetrahedronGeometry(0.022).scale(1.48, 0.42, 0.9).rotateY(u * 11).translate(u, 0.009, v), bean);
    }
    for (let n = 0; n < 5; n++) {
      const underneath = new THREE.SphereGeometry(0.022, 6, 4).scale(1.3, 0.5, 1);
      // The lower fan is hidden and has the same footprint as the upper one.
      underneath.setIndex(Array.from(underneath.index!.array).slice(0, -18));
      underneath.clearGroups();
      parts.push([underneath.translate(x + n * 0.033 - 0.08, 1, TABLE_Z + 0.12 + (n % 2) * 0.045), bean]);
    }
  }
  const { x, z } = BETOS_STAND;
  table(x, z + 0.67, 1.62, 0.62, "#d8a65c");
  box(0.39, 0.085, 0.26, x - 0.46, 0.99, z + 0.64, iron);
  box(0.24, 0.06, 0.17, x - 0.46, 1.056, z + 0.64, paper);
  box(0.55, 0.07, 0.32, CALLER_CARD.x, 0.99, CALLER_CARD.z, iron);

  const flagColors = ["#eb7083", "#f8bd54", "#65b6a0", "#70a7d7", "#e38b52"];
  const poles = [20.05, 27.95];
  for (const row of [-25.03, -29.4]) {
    for (const px of poles) {
      parts.push([cylGeo(0.047, 0.065, 3.3, px, 1.65, row, 7), iron]);
      col.addCircle(px, row, 0.1);
    }
    const stringY = (t: number) => 3.24 - 0.48 * 4 * t * (1 - t);
    for (let i = 0; i < 20; i++) {
      const t = i / 20, next = (i + 1) / 20;
      const px = THREE.MathUtils.lerp(poles[0], poles[1], t);
      const end = THREE.MathUtils.lerp(poles[0], poles[1], next);
      const rise = stringY(next) - stringY(t);
      parts.push([new THREE.BoxGeometry(Math.hypot(end - px, rise) + 0.015, 0.022, 0.022)
        .rotateZ(Math.atan2(rise, end - px)).translate((px + end) / 2, (stringY(t) + stringY(next)) / 2, row), iron]);
      const y = stringY(t);
      bulbs.push([new THREE.SphereGeometry(0.05, 7, 5).translate(px, y - 0.045, row), i % 3 ? "#ffd081" : "#ffedac"]);
      if (i % 2 === 0 || i >= 19) continue;
      const flag = new THREE.Shape();
      flag.moveTo(-0.14, -0.06); flag.lineTo(0.14, -0.06); flag.lineTo(0.14, -0.26);
      flag.lineTo(0.07, -0.22); flag.lineTo(0, -0.27); flag.lineTo(-0.07, -0.23); flag.lineTo(-0.14, -0.26);
      const hole = new THREE.Path();
      hole.moveTo(0, -0.1); hole.lineTo(0.038, -0.155); hole.lineTo(0, -0.205); hole.lineTo(-0.038, -0.155); hole.closePath();
      flag.holes.push(hole);
      parts.push([new THREE.ShapeGeometry(flag).rotateY(i % 4 === 1 ? 0.28 : -0.22).translate(px + 0.18, y, row), flagColors[i % flagColors.length]]);
    }
  }
  const boardPrintStart = mergedVertexCount(parts);
  const tables = new THREE.Mesh(colourMerge([...parts, ...boardPrint]), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  tables.geometry.userData.ledgeDecoration = [[boardPrintStart, tables.geometry.getAttribute("position").count]];
  tables.receiveShadow = true;
  group.add(tables);
  const bulbGeometry = colourMerge(bulbs);
  const unlit = new THREE.Mesh(bulbGeometry, new THREE.MeshLambertMaterial({ vertexColors: true, color: "#847366" }));
  const lit = new THREE.Mesh(bulbGeometry, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  lit.name = LOTERIA_BULBS;
  lit.visible = false;
  unlit.name = "loteria-bulbs-unlit";
  group.add(unlit, lit);

  const cardRays: typeof parts = [];
  for (let i = 0; i < 6; i++) {
    const ray = new THREE.Shape([new THREE.Vector2(-0.014, 0.094), new THREE.Vector2(0.014, 0.094), new THREE.Vector2(0, 0.139)]);
    cardRays.push([new THREE.ShapeGeometry(ray).rotateZ(i * Math.PI / 3).rotateY(Math.PI).translate(0, 0.01, -0.037), red]);
  }
  const holder = new THREE.Mesh(colourMerge([
    [boxGeo(0.39, 0.5, 0.035, 0, 0, 0), red],
    [boxGeo(0.345, 0.474, 0.016, 0, 0, 0.02), paper],
    [new THREE.CylinderGeometry(0.09, 0.09, 0.01, 16).rotateX(Math.PI / 2).translate(0, 0.01, -0.032), red],
    [boxGeo(0.345, 0.45, 0.016, 0, 0, -0.02), paper],
    ...cardRays,
  ]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  holder.name = LOTERIA_HOLDER;
  holder.position.set(CALLER_CARD.x, CALLER_CARD.y, CALLER_CARD.z);
  holder.rotation.set(-0.14, Math.PI - 0.28, 0);
  group.add(holder);
  return group;
}

export function loteriaDusk(sky: THREE.Mesh, sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight, fog: THREE.Scene["fog"]) {
  const uniforms = (sky.material as THREE.ShaderMaterial).uniforms;
  const dusk = { top: "#474467", mid: "#c1848a", bottom: "#f2b78a" };
  const colors = Object.entries(dusk).flatMap(([name, value]) => {
    const color: unknown = uniforms?.[name]?.value;
    return color instanceof THREE.Color ? [{ color, original: color.clone(), value }] : [];
  });
  if (!colors.length) return () => {};
  const daylight = { sun: sun.intensity, hemi: hemi.intensity, fog: fog?.color.clone() };
  for (const { color, value } of colors) color.set(value);
  sun.intensity *= 0.46;
  hemi.intensity *= 0.79;
  fog?.color.set("#c69ca4");
  return () => {
    for (const { color, original } of colors) color.copy(original);
    sun.intensity = daylight.sun;
    hemi.intensity = daylight.hemi;
    if (fog && daylight.fog) fog.color.copy(daylight.fog);
  };
}
