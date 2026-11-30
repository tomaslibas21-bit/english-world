import * as THREE from "three";
import { boxGeo, colourMerge } from "../world/util";
import { priceText } from "../../content/barista";
import { ROAD_EDITION } from "../../content/road";
import { cafeBatch, pastryGlass, pastryParts, pastryTray, placePastry, type CafePart } from "../world/cafePastries";
import { richMiniGame } from "../kit/miniGameFeel";
import { STYLED } from "../style";
import type { Build } from "./tray";

const TOP = 1.08;
const CREAM = "#fff3d6";
const TEAL = "#38786b";
const TRIM = "#26564e";
const METAL = "#b6c9c1";
const DARK = "#243b39";
const PAPER = "#d79c63";

type Parent = THREE.Object3D;
function mesh(parent: Parent, geometry: THREE.BufferGeometry, color: string, x: number, y: number, z: number, opacity = 1) {
  const material = new THREE.MeshStandardMaterial({ color, flatShading: true, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

const box = (parent: Parent, color: string, w: number, h: number, d: number, x: number, y: number, z: number, opacity = 1) =>
  mesh(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z, opacity);
const cylinder = (parent: Parent, color: string, top: number, bottom: number, h: number, x: number, y: number, z: number, sides = 12) =>
  mesh(parent, new THREE.CylinderGeometry(top, bottom, h, sides), color, x, y, z);
const torus = (parent: Parent, color: string, radius: number, tube: number, x: number, y: number, z: number) =>
  mesh(parent, new THREE.TorusGeometry(radius, tube, 6, 14), color, x, y, z);
const ball = (parent: Parent, color: string, size: number, x: number, y: number, z: number) =>
  mesh(parent, new THREE.IcosahedronGeometry(size, 1), color, x, y, z);

export function disposeBaristaProps(group: Parent) {
  group.removeFromParent();
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    object.material.map?.dispose();
    object.material.dispose();
  });
}

function windowBoxFaces(geometry: THREE.BufferGeometry, faces: number[]) {
  // BoxGeometry orders its six faces +X, -X, +Y, -Y, +Z, -Z.
  const indices = geometry.index!.array;
  geometry.setIndex(faces.flatMap((face) => Array.from(indices.slice(face * 6, (face + 1) * 6))));
  geometry.clearGroups();
  return geometry;
}

// The normal dollhouse view looks in through the open front. From inside the café
// these toy shop windows frame the seated guests and the arriving customer.
function shopWindows() {
  const autumn = ROAD_EDITION.id === "maple-harbor" && !STYLED;
  const sky = "#deebdf";
  const panes: [THREE.BufferGeometry, string][] = [
    [boxGeo(16.3, 0.14, 12.4, 0, 4.25, 0), "#f3dbbc"],
    [boxGeo(16.1, 0.2, 0.28, 0, 4.11, 6.03), CREAM],
  ];
  const banks = [
    { x: -4.6, roofs: [1.39, 1.68, 1.42, 1.44, 1.62], maples: [2.08, 2.46, 2.15, 2.30, 2.08] },
    { x: 4.6, roofs: [1.48, 1.46, 1.70, 1.43, 1.48], maples: [2.16, 2.32, 2.08, 2.40, 2.18] },
  ];
  for (const { x, roofs, maples } of banks) {
    const glass = boxGeo(6.8, 3.2, 0.12, x, 2.58, 6.14);
    if (autumn) {
      glass.computeBoundingBox();
      const { min, max } = glass.boundingBox!;
      const columns = [min.x, x - 1.7, x, x + 1.7, max.x];
      const edges = [columns.map(() => min.y), roofs, maples, columns.map(() => max.y)];
      const bands = ["#839997", "#c7a17e", sky];
      panes.push([windowBoxFaces(glass, [0, 1, 2, 3, 4]), "#c5e4dc"]);
      bands.forEach((color, band) => {
        const lower = edges[band], upper = edges[band + 1];
        for (let i = 0; i < columns.length - 1; i++) {
          const left = columns[i], right = columns[i + 1], z = min.z;
          const quad = new THREE.BufferGeometry();
          quad.setAttribute("position", new THREE.Float32BufferAttribute([
            left, lower[i], z, left, upper[i], z,
            right, upper[i + 1], z, right, lower[i + 1], z,
          ], 3));
          quad.setIndex([0, 1, 2, 0, 2, 3]);
          panes.push([quad, color]);
        }
      });
    } else {
      panes.push([glass, "#c5e4dc"]);
    }
    for (const dx of [-3.35, -1.65, 0, 1.65, 3.35]) {
      const mullion = boxGeo(0.09, 3.2, 0.16, x + dx, 2.58, 6.1);
      panes.push([autumn ? windowBoxFaces(mullion, [0, 1, 5]) : mullion, CREAM]);
    }
    panes.push([boxGeo(6.8, 0.1, 0.19, x, 2.95, 6.09), CREAM]);
    panes.push([boxGeo(6.8, 0.14, 0.24, x, 1.04, 6.06), TRIM]);
  }
  panes.push([boxGeo(2.36, 2.53, 0.14, 0, 1.27, 6.14), autumn ? "#bbd2c8" : "#b3d5cb"]);
  panes.push([boxGeo(2.36, 0.8, 0.18, 0, 0.4, 6.1), TEAL]);
  panes.push([boxGeo(0.09, 2.6, 0.18, 0, 1.3, 6.1), TRIM]);
  panes.push([boxGeo(0.07, 0.34, 0.12, 0.19, 1.23, 5.98), "#d4ac69"]);
  panes.push([boxGeo(2.4, 1.65, 0.14, 0, 3.38, 6.13), autumn ? sky : "#c5e4dc"]);
  panes.push([boxGeo(2.52, 0.14, 0.2, 0, 2.62, 6.09), TRIM]);
  const windows = new THREE.Mesh(colourMerge(panes), new THREE.MeshLambertMaterial({ vertexColors: true }));
  windows.name = "barista-shop-windows";
  return windows;
}

export class CounterProps {
  readonly root = new THREE.Group();
  private canvas = document.createElement("canvas");
  private texture = new THREE.CanvasTexture(this.canvas);

  constructor(rich = richMiniGame()) {
    this.root.add(shopWindows());
    const machine = new THREE.Group();
    machine.name = "barista-espresso-machine";
    machine.position.set(-0.58, TOP, -3.29);
    machine.rotation.y = 0.46;
    machine.scale.setScalar(0.64);
    this.root.add(machine);
    const base = new THREE.BoxGeometry(1.42, 0.13, 0.81);
    mesh(machine, windowBoxFaces(base.clone(), [0, 1, 3, 4, 5]), TRIM, 0, 0.065, 0);
    mesh(machine, windowBoxFaces(base, [2]), "#e0e6d8", 0, 0.065, 0);
    const body = new THREE.BoxGeometry(1.35, 0.58, 0.43);
    mesh(machine, windowBoxFaces(body.clone(), [0, 1, 2, 3, 4]), TEAL, 0, 0.42, 0.152);
    mesh(machine, windowBoxFaces(body, [5]), TRIM, 0, 0.42, 0.152);
    box(machine, TEAL, 1.35, 0.25, 0.78, 0, 0.65, 0);
    box(machine, METAL, 1.4, 0.045, 0.81, 0, 0.79, 0);
    box(machine, METAL, 1.35, 0.087, 0.046, 0, 0.63, -0.39);
    // The counter camera sees the machine's negative X end on screen right.
    cylinder(machine, "#d5deda", 0.125, 0.122, 0.14, -0.32, 0.4645, -0.25);
    const gripYaw = THREE.MathUtils.degToRad(35);
    // Set the grip's inner end inside the collar before swinging it out of the bay.
    const gripReach = 0.06 + 0.42 / 2;
    box(machine, "#ac683d", 0.078, 0.09, 0.42,
      -0.32 - Math.sin(gripYaw) * gripReach, 0.445, -0.25 - Math.cos(gripYaw) * gripReach).rotation.y = gripYaw;
    cylinder(machine, METAL, 0.125, 0.122, 0.085, 0.31, 0.492, -0.25);
    box(machine, DARK, 0.078, 0.064, 0.32, 0.345, 0.48, -0.34).rotation.y = -0.32;
    for (const [x, color] of [[-0.1, "#ffbe72"], [0.06, "#faf4cc"], [0.22, "#a5cf9f"]] as const) {
      ball(machine, color, 0.037, x, 0.65, -0.426);
    }

    for (const [x, color] of [[-0.44, CREAM], [-0.13, "#afc7a3"], [0.18, "#e6b27c"]] as const) {
      cylinder(machine, color, 0.093, 0.11, 0.18, x, 0.903, 0.11);
      cylinder(machine, CREAM, 0.095, 0.095, 0.015, x, 1.0, 0.11);
      torus(machine, color, 0.063, 0.015, x + 0.103, 0.91, 0.11);
    }

    // The machine and its warming cups never move independently.
    const parts: [THREE.BufferGeometry, THREE.Color][] = [];
    for (const part of [...machine.children]) {
      if (!(part instanceof THREE.Mesh)) continue;
      part.updateMatrix();
      parts.push([part.geometry.applyMatrix4(part.matrix), part.material.color]);
      machine.remove(part);
      part.material.dispose();
    }
    machine.add(new THREE.Mesh(colourMerge(parts), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true })));
    for (const [geometry] of parts) geometry.dispose();

    const displayCase = new THREE.Group();
    displayCase.position.set(0.30, TOP, -2.96);
    this.root.add(displayCase);
    const tray = pastryTray(1.57, 0.57, "#714033", "#452b27");
    const glaze: CafePart[] = [];
    const foods = ["croissant", "blueberry_muffin", "donut", "cinnamon_roll", "cookie"];
    foods.forEach((id, i) => {
      const food = placePastry(pastryParts(id, rich ? "rich" : "serving"), -0.63 + i * 0.315, 0.044, -0.06, 1.13, i * 0.21);
      for (const part of food) (rich && part[1] === "#ffd595" ? glaze : tray).push(part);
    });
    displayCase.add(cafeBatch(tray, "barista-case-pastries"), pastryGlass(1.57, 0.57, 0.34));
    if (glaze.length) displayCase.add(cafeBatch(glaze, "barista-case-glaze", 0.25));

    const till = new THREE.Group();
    till.position.set(-2.61, TOP, -3.34);
    this.root.add(till);
    const fittings: CafePart[] = [
      [boxGeo(0.65, 0.125, 0.52, 0, 0.062, 0), TRIM],
      [boxGeo(0.58, 0.25, 0.29, 0, 0.22, 0.07), TEAL],
    ];
    for (let i = 0; i < 4; i++) fittings.push([boxGeo(0.063, 0.028, 0.075, 0.17 - i * 0.105, 0.136, -0.15), CREAM]);
    fittings.push(...milkJug(0.49, 0.03));
    till.add(cafeBatch(fittings, "barista-till-fittings"));
    this.canvas.width = 256;
    this.canvas.height = 96;
    this.texture.colorSpace = THREE.SRGBColorSpace;
    const display = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.18), new THREE.MeshBasicMaterial({ map: this.texture }));
    display.position.set(0, 0.241, -0.077);
    display.rotation.y = Math.PI;
    till.add(display);
    this.price(null);
  }

  price(cents: number | null) {
    const ctx = this.canvas.getContext("2d")!;
    ctx.fillStyle = DARK;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    if (cents !== null) {
      ctx.fillStyle = "#c2e6a5";
      ctx.font = "bold 59px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(priceText(cents), 128, 49);
    }
    this.texture.needsUpdate = true;
  }
}

export const CUP_AT = new THREE.Vector3(-1.65, TOP, -3.13);
export const CUP_SERVED = new THREE.Vector3(-1.12, TOP + 0.04, -2.36);

function cupProfile(base: number, rim: number, foot: number, lip: number) {
  return [
    [0, base], [foot, base], [foot + 0.005, base + 0.016], [lip - 0.008, rim - 0.019],
    [lip + 0.003, rim - 0.01], [lip + 0.001, rim], [lip - 0.013, rim + 0.002],
    [lip - 0.019, rim - 0.016], [foot - 0.011, base + 0.024], [0, base + 0.024],
  ].map(([r, y]) => new THREE.Vector2(r, y));
}

function milkJug(x: number, z: number): CafePart[] {
  const body = new THREE.LatheGeometry(cupProfile(0, 0.195, 0.092, 0.082), 10);
  const position = body.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i), front = Math.max(0, -position.getZ(i) / 0.084);
    const pinch = front ** 5 * THREE.MathUtils.smoothstep(y, 0.11, 0.195);
    position.setXYZ(i, position.getX(i) * (1 - 0.35 * pinch), y + 0.026 * pinch, position.getZ(i) - 0.056 * pinch);
  }
  body.computeVertexNormals();
  return [
    [body.translate(x, 0, z), "#e2d4b8"],
    [new THREE.TorusGeometry(0.055, 0.013, 4, 8).rotateY(-Math.PI / 2).translate(x + 0.096, 0.11, z), "#e2d4b8"],
  ];
}

function cupWall(parent: Parent, color: string, base: number, rim: number, foot: number, lip: number, opacity = 1) {
  const wall = mesh(parent, new THREE.LatheGeometry(cupProfile(base, rim, foot, lip), 16), color, 0, 0, 0, opacity);
  wall.name = "barista-cup-wall";
  return wall;
}

function cupHandle(cup: Parent, color: string, y: number) {
  const handle = mesh(cup, new THREE.TorusGeometry(0.062, 0.021, 5, 12).scale(1.13, 1, 1), color, -0.112, y, 0.112);
  handle.rotation.y = -3 * Math.PI / 4;
  handle.name = "barista-cup-handle";
  return handle;
}

const COFFEE = "#4a291d";
const BREW: Record<string, string> = { cappuccino: "#623920", mocha: "#674027", espresso: "#3b2119", drip_coffee: "#5f3523", flat_white: "#72472c" };
const MILK: Record<string, string> = { whole: "#fff0ce", skim: "#f2e7d7", oat: "#d3a36d", almond: "#e4c193" };
const smooth = (time: number, duration: number) => THREE.MathUtils.smoothstep(time, 0, duration);

class IngredientMotion {
  value: number;
  private from: number;
  private time = 0;

  constructor(private target: number, private duration: number) { this.from = this.value = target; }

  to(target: number) {
    if (target === this.target) return;
    this.from = this.value;
    this.target = target;
    this.time = 0;
  }

  update(dt: number) {
    this.time = Math.min(this.time + dt, this.duration);
    this.value = THREE.MathUtils.lerp(this.from, this.target, smooth(this.time, this.duration));
    return this.value;
  }
}

export class BaristaServing extends THREE.Group {
  private readonly cup = new THREE.Group();
  private readonly fill = cylinder(this.cup, COFFEE, 0.129, 0.082, 1, 0, 0, 0, 16);
  private readonly ice = new THREE.Group();
  private readonly lid = new THREE.Group();
  private readonly shell = new THREE.Group();
  private readonly food = new THREE.Group();
  private readonly boxLid = new THREE.Group();
  private stream?: THREE.Mesh;
  private vessel = "";
  private foodKey = "";
  private toGo = false;
  private surface = 0.265;
  private base = 0.065;
  private lidY = 0.31;
  private fillMotion = new IngredientMotion(0, 0.35);
  private iceMotion = new IngredientMotion(0, 0.16);
  private lidMotion = new IngredientMotion(0, 0.10);
  private colorFrom = new THREE.Color(COFFEE);
  private colorTarget = new THREE.Color(COFFEE);
  private colorTime = 0.22;
  private boxTime = 0;
  private boxClosing = false;
  private drinkId?: string;
  private pourTime = 1;

  constructor(private rich: boolean) {
    super();
    this.name = "barista-serving";
    this.position.copy(CUP_AT);
    this.cup.name = "barista-drink";
    this.fill.name = "barista-cup-fill";
    const vertices = this.fill.geometry.attributes.position;
    const colors: number[] = [];
    for (let i = 0; i < vertices.count; i++) {
      const radius = Math.hypot(vertices.getX(i), vertices.getZ(i));
      const edge = THREE.MathUtils.smoothstep(radius, 0.02, 0.129);
      colors.push(1 - 0.16 * edge, 1 - 0.30 * edge, 1 - 0.39 * edge);
    }
    this.fill.geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    this.fill.material.vertexColors = true;
    this.lid.name = "barista-cup-lid";
    this.food.name = "barista-food";
    this.add(this.cup, this.food);
    this.cup.add(this.shell);
    for (const [dx, dy, dz] of [[-0.057, 0.008, 0.033], [0.053, 0.021, 0.017], [0.005, 0.012, -0.056]]) {
      const cube = box(this.ice, "#c6edf2", 0.066, 0.058, 0.062, dx, dy, dz);
      cube.name = "barista-ice";
      cube.rotation.set(0.26, dx * 12, -0.24);
    }
    this.lid.add(cafeBatch([
      [new THREE.CylinderGeometry(0.144, 0.153, 0.024, 16).translate(0, 0.012, 0), "#e8d8bb"],
      [new THREE.CylinderGeometry(0.105, 0.134, 0.025, 16).translate(0, 0.036, 0), CREAM],
      [boxGeo(0.059, 0.019, 0.037, 0, 0.052, -0.077), "#ede2ce"],
      [boxGeo(0.033, 0.002, 0.012, 0, 0.062, -0.082), "#785943"],
    ], "barista-lid-edge"));
    // These parts remain attached so they share the serving lifetime even when hidden.
    this.cup.add(this.ice, this.lid);
    this.ice.visible = this.lid.visible = this.fill.visible = false;
    if (rich) {
      this.stream = cylinder(this.cup, "#bf8151", 0.013, 0.009, 1, 0.027, 0, -0.034, 5);
      this.stream.name = "barista-pour";
      this.stream.visible = false;
    }
  }

  retarget(built: Build, snap = false) {
    const iced = built.extras.includes("iced"), toGo = built.dine === "togo";
    if (built.drink !== this.drinkId) {
      this.drinkId = built.drink;
      this.pourTime = 0;
    }
    const size = built.size === "large" ? 1.23 : built.size === "small" ? 0.80 : 1;
    const width = iced && !toGo ? size * 1.08 : size;
    this.cup.scale.set(width, size, width);
    const vessel = `${iced}:${toGo}`;
    if (this.vessel !== vessel) {
      this.vessel = vessel;
      this.toGo = toGo;
      this.setVessel(iced, toGo);
    }
    if (!toGo) this.previewBox(false);
    this.fillMotion.to(built.drink ? 1 : 0);
    this.iceMotion.to(iced ? 1 : 0);
    this.lidMotion.to(toGo ? 1 : 0);
    const brew = BREW[built.drink ?? ""];
    const milk = MILK[built.milk ?? ""];
    const color = new THREE.Color(built.drink === "hot_chocolate" ? "#824a31" : milk ?? brew ?? COFFEE);
    if (brew && milk) color.lerp(new THREE.Color(brew), 0.20);
    if (!color.equals(this.colorTarget)) {
      this.colorFrom.copy(this.fill.material.color);
      this.colorTarget.copy(color);
      this.colorTime = 0;
      if (milk) this.pourTime = 0;
    }
    const food = built.extras.filter((id) => id !== "iced");
    if (food.join() !== this.foodKey) this.setFood(food);
    this.update(snap ? Infinity : 0);
  }

  private setVessel(iced: boolean, toGo: boolean) {
    for (const child of [...this.shell.children]) disposeBaristaProps(child);
    const base = toGo ? 0 : 0.043, rim = iced ? toGo ? 0.333 : 0.346 : toGo ? 0.31 : 0.284;
    this.base = base + 0.025;
    this.surface = rim - (iced ? 0.082 : 0.016);
    this.lidY = rim - 0.01;
    if (!toGo) cylinder(this.shell, TRIM, 0.19, 0.155, 0.045, 0, 0.0225, 0).name = "barista-saucer";
    const wall = cupWall(this.shell, iced ? "#beede9" : toGo ? "#efc689" : TEAL, base, rim, toGo || iced ? 0.093 : 0.105, 0.145, iced ? 0.36 : 1);
    wall.material.roughness = iced ? 0.32 : 0.47;
    if (!toGo && !iced) {
      const rimBand = mesh(this.shell, new THREE.RingGeometry(0.132, 0.147, 16).rotateX(-Math.PI / 2), CREAM, 0, rim + 0.003, 0);
      rimBand.name = "barista-cup-rim";
    }
    if (!toGo) cupHandle(this.shell, iced ? "#b8e5dd" : TEAL, iced ? 0.203 : 0.168);
    else if (!iced) cylinder(this.shell, "#b87c48", 0.133, 0.109, 0.105, 0, 0.155, 0, 16);
  }

  private setFood(food: string[]) {
    this.foodKey = food.join();
    this.boxClosing = false;
    for (const child of [...this.food.children]) disposeBaristaProps(child);
    this.boxLid.clear();
    if (!food.length) return;
    const plate = box(this.food, "#41312c", 0.77, 0.024, 0.41, -0.22, 0.012, 0);
    plate.name = "barista-plate";
    const pastry = cafeBatch(food.flatMap((id, i) => placePastry(pastryParts(id, this.rich ? "rich" : "serving"),
      -0.37 + (food.length > 1 ? Math.cos(i * 1.6) * 0.085 : 0), 0.028,
      food.length > 1 ? Math.sin(i * 1.6) * 0.09 : 0, food.length > 1 ? 0.61 : 1.1, -0.26)),
      "barista-served-pastry", this.rich ? 0.53 : 0.82);
    this.food.add(pastry);
  }

  previewBox(show: boolean) {
    if (this.boxClosing) return false;
    if (!show) {
      const box = this.food.getObjectByName("barista-pastry-box");
      if (box) box.visible = false;
      this.boxLid.visible = false;
      return false;
    }
    if (!this.toGo || !this.foodKey) return false;
    this.openBox();
    return true;
  }

  dragEdge(eye: THREE.Vector3, point: THREE.Vector3) {
    return point.set(eye.x - this.position.x, 0, eye.z - this.position.z).normalize()
      .multiplyScalar((this.toGo ? 0.094 : 0.17) * this.cup.scale.x)
      .setY((this.toGo ? 0.01 : 0.036) * this.cup.scale.y).add(this.position);
  }

  pack(snap: boolean) {
    if (!this.toGo || !this.foodKey || this.boxClosing) return false;
    this.openBox();
    this.boxClosing = true;
    this.boxTime = 0;
    this.update(snap ? Infinity : 0);
    return true;
  }

  private openBox() {
    const existing = this.food.getObjectByName("barista-pastry-box");
    this.boxLid.visible = true;
    this.boxLid.rotation.x = 1.25;
    if (existing) {
      existing.visible = true;
      return;
    }
    const width = this.foodKey.includes(",") ? 0.40 : 0.34;
    const depth = 0.28;
    this.food.add(cafeBatch([
      [boxGeo(width, 0.032, depth, -0.37, 0.016, 0), "#714033"],
      ...[-1, 1].flatMap((side): CafePart[] => [
        [boxGeo(0.016, 0.112, depth, -0.37 + side * width / 2, 0.066, 0), "#dfa96f"],
        [boxGeo(width, 0.112, 0.015, -0.37, 0.066, side * depth / 2), "#885337"],
      ]),
    ], "barista-pastry-box"));
    this.boxLid.position.set(-0.37, 0.18, depth / 2);
    this.boxLid.add(cafeBatch([
      [boxGeo(width + 0.023, 0.027, depth + 0.023, 0, 0, -depth / 2), "#efc28b"],
      [boxGeo(0.09, 0.003, 0.11, 0, 0.015, -depth / 2), "#f9dbad"],
    ], "barista-box-lid"));
    this.food.add(this.boxLid);
  }

  update(dt: number) {
    const level = this.fillMotion.update(dt);
    this.fill.visible = level > 0.001;
    this.fill.scale.y = Math.max(0.001, (this.surface - this.base) * level);
    this.fill.position.y = this.base + this.fill.scale.y / 2;
    this.colorTime = Math.min(0.22, this.colorTime + dt);
    this.fill.material.color.lerpColors(this.colorFrom, this.colorTarget, smooth(this.colorTime, 0.22));
    const ice = this.iceMotion.update(dt);
    this.ice.visible = ice > 0.001;
    this.ice.position.y = this.surface + (1 - ice) * 0.13;
    this.ice.scale.setScalar(Math.max(0.001, ice));
    const lid = this.lidMotion.update(dt);
    this.lid.visible = lid > 0.001;
    this.lid.position.y = this.lidY + (1 - lid) * 0.13;
    if (this.stream) {
      this.pourTime += dt;
      this.stream.visible = Boolean(this.drinkId) && this.pourTime < 0.23;
      this.stream.scale.y = Math.max(0.014, 0.43 - this.fill.position.y - this.fill.scale.y / 2);
      this.stream.position.y = 0.43 - this.stream.scale.y / 2;
      this.stream.scale.x = this.stream.scale.z = Math.max(0.16, 1 - smooth(level, 0.81) * 0.54);
    }
    if (this.boxClosing) {
      this.boxTime += dt;
      this.boxLid.rotation.x = 1.25 * (1 - smooth(this.boxTime - 0.12, 0.15));
      const pastry = this.food.getObjectByName("barista-served-pastry");
      if (pastry) pastry.position.y = this.rich ? 0.035 * (1 - smooth(this.boxTime, 0.15)) : 0;
    }
  }
}

export function makeServing(built: Build, rich = false) {
  const serving = new BaristaServing(rich);
  serving.retarget(built, true);
  return serving;
}
