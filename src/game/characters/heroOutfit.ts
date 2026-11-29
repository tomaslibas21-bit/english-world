import * as THREE from "three";
import { useStore } from "../../state/store";
import type { Look } from "../../content/npcs";

const playerOutfit = Symbol("player outfit");

export const HERO_COLORS = {
  canvas: "#cbb18a",
  ink: "#293d4b",
  sole: "#f4f1e9",
  paprika: "#bb4937",
  oatmeal: "#e6d4b5",
  saddle: "#77492f",
  pack: "#e9a23b",
} as const;

/** Added at player creation so saved profiles and the title swatches keep their original data. */
export function markPlayerOutfit(look: Look, backpack?: string): Look {
  // PC keeps the pack on land; its beach/pool controller hides and restores the baked pack.
  const player = { ...look, ...(backpack && { backpack }), [playerOutfit]: true };
  return player;
}

export function heroOutfit(look: Look) {
  if (playerOutfit in look) return look.swim || look.flipflops || look.rash ? "water" : "town";
  // Maple Harbor dresses both surfer and coach from shallow copies. Only the surfer's
  // copy retains the active saved profile's hair object, including on older saves.
  if (look.rash && look.swim === "trunks" && look.hair === useStore.getState().progress.profile?.look.hair) return "water";
}

type AddPart = (geometry: THREE.BufferGeometry, color: string) => void;

/** A smooth cotton harbor cap, shared with Puerto Colibrí. The thin bound edge lifts at the temples. */
export function addHeroCap(add: AddPart) {
  const rings = [
    [0.90, 0.34], [1.07, 0.34], [1.13, 0.40], [1.10, 0.68], // turned-up cuff
    [1.05, 0.70], [0.94, 0.85], [0.70, 1.00], [0.36, 1.07], [0, 1.10],
  ];
  const binding = [1.13 - 0.03 * 0.11 / 0.28, 0.51];
  const sections = [
    { rings: [...rings.slice(0, 3), binding], color: HERO_COLORS.oatmeal },
    { rings: [binding, ...rings.slice(3)], color: HERO_COLORS.paprika },
  ];
  for (const section of sections) {
    const cap = new THREE.LatheGeometry(section.rings.map(([r, y]) => new THREE.Vector2(r, y)), 16);
    const pos = cap.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const crown = THREE.MathUtils.smoothstep(y, 0.70, 1.10);
      const temple = 0.08 * (x / 1.13) ** 2 * (1 - THREE.MathUtils.smoothstep(y, 0.51, 0.70));
      pos.setXYZ(i, x + 0.06 * crown, y + 0.17 * z + temple, z - 0.12 * crown);
    }
    cap.computeVertexNormals();
    add(cap, section.color);
  }
}

/** Short hair stays visible under the cotton cap, clear of the glasses and ears. Units are head radii. */
export function addHeroHairline(add: AddPart, color: string) {
  const nape = [-0.24, -0.02, 0.28].map((y) => new THREE.Vector2(Math.sqrt(1.055 ** 2 - y ** 2), y));
  add(new THREE.LatheGeometry(nape, 12, Math.PI / 2 + 0.12, Math.PI - 0.24), color);
  for (const side of [-1, 1]) {
    const positions: number[] = [], indices: number[] = [];
    for (const [row, [y, halfArc]] of [[0.46, 0.20], [0.27, 0.20], [0.04, 0.015]].entries()) {
      const radius = Math.sqrt(1.045 ** 2 - y ** 2);
      for (let i = 0; i < 3; i++) {
        const angle = side * 1.25 + (i - 1) * halfArc;
        positions.push(radius * Math.sin(angle), y, radius * Math.cos(angle));
        if (row > 0 && i > 0) {
          const vertex = row * 3 + i;
          indices.push(vertex - 4, vertex - 1, vertex - 3, vertex - 3, vertex - 1, vertex);
        }
      }
    }
    const lock = new THREE.BufferGeometry();
    lock.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    lock.setIndex(indices);
    lock.computeVertexNormals();
    add(lock, color);
  }
}

/** Hip-length fronts with clipped outside corners, a shallow V, and a yoke round the upper back. */
export function addHeroJacket(add: AddPart, profile: THREE.Vector2[], depth: number) {
  const chestRadius = Math.max(...profile.slice(2).map(({ x }) => x)), tape = 0.035;
  const hem = profile[0].y, collar = profile.at(-1)!.y;
  const cuff = (collar - hem) * 0.113;
  const wrap = (rings: THREE.Vector2[], segments: number, edge: "shell" | "left" | "right" = "shell") => {
    const geometry = new THREE.LatheGeometry(rings, segments);
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i), radius = Math.hypot(position.getX(i), position.getZ(i));
      const rise = THREE.MathUtils.clamp((y - hem) / (collar - hem), 0, 1);
      const inner = Math.min(radius * 0.85, chestRadius * (0.42 + 0.20 * rise));
      const gap = Math.asin(inner / radius), u = uv.getX(i);
      let angle = gap + u * (2 * Math.PI - 2 * gap);
      if (edge === "left") angle = gap - tape + u * tape;
      if (edge === "right") angle = 2 * Math.PI - gap + u * tape;
      const across = Math.abs(Math.sin(angle));
      let hemY = y;
      if (Math.abs(y - hem) < 1e-5) {
        // The inner edge stays above the moving thighs. The outer front drops one cuff-width over the hip.
        let drop = 1;
        if (Math.cos(angle) >= 0) drop = THREE.MathUtils.clamp((across - Math.sin(gap)) / (0.80 - Math.sin(gap)), 0, 1);
        const clippedCorner = THREE.MathUtils.clamp((across - 0.88) / 0.12, 0, 1);
        hemY -= cuff * (drop - 0.5 * clippedCorner);
      }
      position.setXYZ(i, radius * Math.sin(angle), hemY, radius * Math.cos(angle) * depth);
    }
    geometry.computeVertexNormals();
    return geometry;
  };
  add(wrap(profile.slice(0, -3), 16), HERO_COLORS.canvas);
  add(wrap(profile.slice(-4), 16), HERO_COLORS.ink);
  add(wrap(profile, 1, "left"), HERO_COLORS.ink);
  add(wrap(profile, 1, "right"), HERO_COLORS.ink);
}

/** Ink sneakers with a chalk sole, in the rig's original shoe envelope. */
export function addHeroSneaker(add: AddPart, x: number, soleY: number, z: number, width: number, length: number, height: number) {
  const profile = (points: [number, number][]) => points.map(([r, y]) => new THREE.Vector2(r, y));
  const wrap = (rings: THREE.Vector2[]) =>
    new THREE.LatheGeometry(rings, 12).scale(width, height, length).translate(x, soleY, z);
  const sole = profile([[0, 0], [0.91, 0], [1, 0.12], [0.98, 0.36]]);
  const upper = profile([[0.98, 0.36], [0.90, 0.60], [0.63, 0.87], [0.23, 0.98], [0, 1]]);
  add(wrap(sole), HERO_COLORS.sole);
  add(wrap(upper), HERO_COLORS.ink);
}

/** A canvas sling with a single leather strap crossing from shoulder to opposite hip. */
export function addHeroBackpack(add: AddPart, color: string, width: number, height: number, centerY: number,
  depth: number, radius: (y: number) => number, shirt: string) {
  const strap = new THREE.Color(color).multiplyScalar(0.67).getHexString();
  const back = -radius(centerY) * depth - 0.075 * width;
  add(new THREE.BoxGeometry(0.36 * width, 0.42 * height, 0.17 * width).translate(0, centerY, back), color);
  add(new THREE.BoxGeometry(0.38 * width, 0.14 * height, 0.18 * width)
    .translate(0, centerY + 0.17 * height, back), HERO_COLORS.ink);
  add(new THREE.BoxGeometry(0.24 * width, 0.15 * height, 0.06 * width)
    .translate(0, centerY - 0.1 * height, back - 0.1 * width), `#${strap}`);

  // From the tucked end at the right hip, up over the left shoulder and into the pack.
  const path = [
    [0.15, -0.16], [0.10, -0.11], [0.06, -0.04], [0.01, 0.04], [-0.05, 0.14],
    [-0.10, 0.23], [-0.10, 0.27], [-0.10, 0.30, 0.04], [-0.10, 0.30, -0.07], [-0.10, 0.20, -0.23],
  ];
  const positions: number[] = [], indices: number[] = [];
  path.forEach(([across, rise, shoulderZ], i) => {
    const y = centerY + rise * height;
    for (const edge of [-0.033, 0.033]) {
      const x = (across + edge) * width;
      const r = radius(y) + (i === 0 ? -0.01 : 0.02) * width;
      const z = shoulderZ === undefined ? depth * Math.sqrt(Math.max(0, r * r - x * x)) : shoulderZ * width;
      positions.push(x, y, z);
    }
    if (i > 0) indices.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  });
  const band = new THREE.BufferGeometry();
  band.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  band.setIndex(indices);
  band.computeVertexNormals();
  const top = new THREE.Color(shirt).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
  const goldenShirt = top.h >= 0.04 && top.h <= 0.18 && top.s > 0.35;
  add(band, goldenShirt ? HERO_COLORS.saddle : `#${strap}`);
}
