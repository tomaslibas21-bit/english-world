import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GOFISH_DECKS, type GoFishWord } from "../../content/gofish";
import { roundRect } from "../world/util";
import { DINING } from "./framing";
import { PLAYERS, type Player, type Round, type Word } from "./logic";

const CARD_WIDTH = 0.148;
const CARD_LENGTH = 0.204;
const Y = DINING.surface + 0.004;
const COLORS = ["#b45048", "#4c794e", "#3a6f94"];
const ATLAS_COLUMNS = 4;
const ATLAS_ROWS = 3;
const TILE_W = 96;
const TILE_H = 128;
const POND = new THREE.Vector3(DINING.x, Y, DINING.z);
const HANDS = {
  learner: new THREE.Vector3(1.5, Y, -1.07),
  dan: new THREE.Vector3(0.84, Y, -1.94),
  nora: new THREE.Vector3(2.16, Y, -1.94),
};
export const PAIR_SHOW = 0.22;
export const PAIR_LAND = 0.13;
const PAIR_SPACING = CARD_WIDTH * 0.53;
const REVEAL_ANGLE = 0.46;
const PAIR_STAGGER = 0.012;
export const PILE_GAP = 50;
export const REVEAL_GAP = 68;

export function pairPile(owner: Player) { return HANDS[owner]; }
export const goFishPicture = (word: Word) => `${import.meta.env.BASE_URL}gofish/${word}.webp`;
const revealLift = (angle: number, scale: number) => (CARD_LENGTH / 2 + PAIR_STAGGER) * Math.sin(angle) * scale;

function cardAtlas(deck: number, illustrated: boolean) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = TILE_W * ATLAS_COLUMNS;
  canvas.height = TILE_H * ATLAS_ROWS;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let disposed = false;
  texture.addEventListener("dispose", () => { disposed = true; });
  const draw = (i: number, word: GoFishWord | null, image?: HTMLImageElement) => {
    const x = (i % ATLAS_COLUMNS) * TILE_W;
    const y = Math.floor(i / ATLAS_COLUMNS) * TILE_H;
    ctx.save();
    ctx.translate(x, y);
    roundRect(ctx, 2, 2, 92, 124, 9);
    ctx.fillStyle = word ? "#fff4db" : "#182f48";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = word ? COLORS[deck] : "#547991";
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (word) {
      if (image) {
        const scale = Math.min(83 / image.naturalWidth, 84 / image.naturalHeight);
        const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
        ctx.drawImage(image, (TILE_W - w) / 2, 48 - h / 2, w, h);
      } else {
        ctx.font = "47px sans-serif";
        ctx.fillText(word.icon, 48, 54, 84);
      }
      ctx.fillStyle = "#172e3e";
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(word.en, 48, 101, 81);
    } else {
      ctx.fillStyle = "#a9c9cf";
      for (const [fx, fy] of [[30, 33], [60, 63], [30, 93]]) {
        ctx.beginPath();
        ctx.ellipse(fx, fy, 13, 7, 0, 0, Math.PI * 2);
        ctx.moveTo(fx + 9, fy);
        ctx.lineTo(fx + 20, fy - 6);
        ctx.lineTo(fx + 20, fy + 6);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  };
  for (const [i, word] of [null, ...GOFISH_DECKS[deck].words].entries()) {
    draw(i, word);
    if (illustrated && word && typeof Image !== "undefined") {
      const image = new Image();
      image.onload = () => {
        if (disposed) return;
        draw(i, word, image);
        texture.needsUpdate = true;
      };
      image.src = goFishPicture(word.id);
    }
  }
  return texture;
}

/** One merged mesh for the piles. Desktop shares its atlas with the cards that are in play. */
export class TableCards {
  readonly root = new THREE.Group();
  private readonly still: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly moving: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly mate?: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly pulse: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private readonly tiles: Map<Word, number>;
  private travel?: { from: THREE.Vector3; to: Player; elapsed: number; duration: number; held: boolean; paired: boolean };
  private landing?: { owner: Player; elapsed: number; height: number; collecting: boolean; still: boolean };
  private stagedMate?: { owner: Player; word: Word };
  private readonly phone: boolean;
  private arrival = 0;
  private revealScale = 1.51;
  private readonly projection = new THREE.Vector3();
  private readonly destination = new THREE.Vector3();
  readonly receivingAt = new THREE.Vector3();
  private pulseTime = 0;
  private pondCount = -1;
  private pairs?: Round["pairs"];

  constructor(deck: number, phone = false) {
    this.phone = phone;
    this.tiles = new Map(GOFISH_DECKS[deck].words.map(({ id }, i) => [id, i + 1]));
    const material = new THREE.MeshBasicMaterial({ map: cardAtlas(deck, !phone), alphaTest: 0.45, side: THREE.DoubleSide });
    this.still = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.moving = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.still.visible = this.moving.visible = false;
    this.pulse = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.187, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#3a8b99", transparent: true, depthWrite: false }));
    this.pulse.position.copy(POND).setY(Y - 0.001);
    this.pulse.visible = false;
    this.root.name = "gofish-table-cards";
    this.root.add(this.still, this.moving, this.pulse);
    if (!phone) {
      this.mate = new THREE.Mesh(new THREE.BufferGeometry(), material);
      this.mate.visible = false;
      this.root.add(this.mate);
    }
  }

  private card(word?: Word) {
    const tile = word ? this.tiles.get(word) ?? 0 : 0;
    const plane = new THREE.PlaneGeometry(CARD_WIDTH, CARD_LENGTH).rotateX(-Math.PI / 2);
    const uv = plane.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (uv.getX(i) + tile % ATLAS_COLUMNS) / ATLAS_COLUMNS,
        1 - (1 - uv.getY(i) + Math.floor(tile / ATLAS_COLUMNS)) / ATLAS_ROWS);
    }
    return plane;
  }

  private pondAt(i: number) {
    return POND.clone().add(new THREE.Vector3(Math.sin(i * 1.6) * 0.095, i * 0.004, Math.cos(i * 1.3) * 0.055));
  }

  private pairCards(word: Word) {
    return [this.card(word).translate(-PAIR_SPACING, 0, 0),
      this.card(word).translate(PAIR_SPACING, 0.001, PAIR_STAGGER)];
  }

  sync(round: Round) {
    if (this.pondCount === round.pond.length && (this.phone || this.pairs === round.pairs)) return;
    this.pondCount = round.pond.length;
    this.pairs = round.pairs;
    const cards = round.pond.map((_, i) => {
      const at = this.pondAt(i);
      return this.card().rotateY(i * 0.64).translate(at.x, at.y, at.z);
    });
    if (!this.phone) for (const player of PLAYERS) {
      const at = HANDS[player];
      round.pairs[player].forEach((word, i) => {
        const behind = round.pairs[player].length - 1 - i;
        for (const card of this.pairCards(word)) {
          const z = at.z + behind * (player === "learner" ? -0.022 : 0.022);
          cards.push(card.translate(at.x - behind * 0.012, Y + i * 0.003, z));
        }
      });
    }
    this.still.geometry.dispose();
    this.still.visible = cards.length > 0;
    this.still.geometry = cards.length ? mergeGeometries(cards)! : new THREE.BufferGeometry();
    cards.forEach((card) => card.dispose());
  }

  fitReveal(camera: THREE.PerspectiveCamera, width: number) {
    if (this.phone) return;
    const x = this.projection.copy(HANDS.dan).project(camera).x;
    this.projection.copy(HANDS.dan).x += CARD_WIDTH;
    const right = this.projection.project(camera).x;
    this.revealScale = Math.max(1.51, 50 / ((right - x) * width / 2));
    this.poseMate();
    if (this.landing) this.posePair();
    else if (this.travel) this.poseTravel();
  }

  showMate(owner: Player, word: Word) {
    if (this.stagedMate?.owner === owner && this.stagedMate.word === word) return;
    this.stagedMate = { owner, word };
    if (this.mate) {
      this.mate.geometry.dispose();
      this.mate.geometry = this.card(word);
      this.mate.visible = true;
    }
    this.poseMate();
  }

  private poseMate() {
    if (!this.stagedMate) return;
    const { owner } = this.stagedMate;
    this.receivingAt.copy(HANDS[owner]);
    this.stagePair(this.receivingAt, owner, 1);
    if (this.mate) {
      this.mate.position.copy(this.receivingAt);
      this.mate.position.x -= PAIR_SPACING * this.revealScale;
      this.mate.position.y += revealLift(REVEAL_ANGLE, this.revealScale);
      this.mate.rotation.x = REVEAL_ANGLE;
      this.mate.scale.setScalar(this.revealScale);
    }
  }

  slide(from: Player | "pond", to: Player, pondLeft: number, word: Word, duration: number, paired: boolean) {
    const held = from !== "pond";
    const start = held ? HANDS[from] : this.pondAt(pondLeft);
    this.travel = { from: start, to, elapsed: 0, duration, held, paired };
    if (held && paired) this.showMate(to, word);
    this.arrival = 0;
    this.moving.scale.setScalar(1);
    this.moving.rotation.set(0, 0, 0);
    this.poseTravel();
    if (this.phone && from !== "pond") return;
    this.moving.geometry.dispose();
    this.moving.geometry = this.card(from !== "pond" || to === "learner" ? word : undefined);
    this.moving.visible = true;
  }

  showPair(owner: Player, word: Word, count: number, still: boolean) {
    this.stagedMate = undefined;
    if (this.mate) this.mate.visible = false;
    this.landing = { owner, elapsed: 0, height: this.phone ? 0 : count * 0.003, collecting: false, still };
    this.posePair();
    if (this.phone) return;
    const cards = this.pairCards(word);
    this.moving.geometry.dispose();
    this.moving.geometry = mergeGeometries(cards)!;
    cards.forEach((card) => card.dispose());
    this.moving.visible = true;
  }

  collectPair() { if (this.landing) this.landing.collecting = true; }

  private stagePair(at: THREE.Vector3, owner: Player, lift: number) {
    at.y += 0.07 * lift;
    at.z += (owner === "learner" ? -0.19 : 0.23) * lift;
  }

  private posePair() {
    const { owner, elapsed, height, still } = this.landing!;
    const t = still ? 1 : 1 - (1 - THREE.MathUtils.clamp((elapsed - PAIR_SHOW) / PAIR_LAND, 0, 1)) ** 3;
    this.moving.position.copy(HANDS[owner]);
    this.moving.position.y += height;
    this.stagePair(this.moving.position, owner, 1 - t);
    const open = still ? 1 : 1 - t;
    const angle = REVEAL_ANGLE * open;
    const scale = THREE.MathUtils.lerp(1, this.revealScale, open);
    if (!this.phone) this.moving.position.y += revealLift(angle, scale);
    this.moving.rotation.set(angle, 0, 0);
    this.moving.scale.setScalar(scale);
  }

  endPair() {
    this.landing = undefined;
    this.stagedMate = undefined;
    this.moving.visible = false;
    if (this.mate) this.mate.visible = false;
  }
  get movingAt() { return this.moving.position; }
  get faceSpacing() {
    return this.landing?.still ? PILE_GAP : PILE_GAP + (REVEAL_GAP - PILE_GAP) * (this.moving.scale.x - 1) / 0.51;
  }
  get incomingOffset() { return this.travel?.paired === false ? 0 : REVEAL_GAP / 2 * this.arrival; }

  private poseTravel() {
    const { from, to, held, paired } = this.travel!;
    const t = this.arrival;
    const end = this.destination.copy(HANDS[to]);
    if (held) this.stagePair(end, to, 1);
    if (!this.phone && held && paired) {
      end.x += PAIR_SPACING * this.revealScale;
      end.y += (0.001 - PAIR_STAGGER * Math.sin(REVEAL_ANGLE)) * this.revealScale;
      end.z += PAIR_STAGGER * Math.cos(REVEAL_ANGLE) * this.revealScale;
    }
    this.moving.position.lerpVectors(from, end, t);
    this.moving.position.y += (held ? 0 : 0.015) + Math.sin(Math.PI * t) * 0.07;
    if (held) {
      if (!this.phone) this.moving.position.y += revealLift(REVEAL_ANGLE, this.revealScale);
      this.moving.scale.setScalar(this.revealScale);
      this.moving.rotation.x = REVEAL_ANGLE;
    } else this.moving.rotation.y = (1 - t) * 0.45;
  }

  update(dt: number, fishing: boolean, still = false) {
    this.pulse.visible = fishing;
    this.pulseTime = fishing ? this.pulseTime + dt : 0;
    if (fishing) {
      const swell = still ? 0 : (1 - Math.cos(this.pulseTime * Math.PI * 1.7)) / 2;
      this.pulse.scale.setScalar(1 + swell * 0.2);
      this.pulse.material.opacity = 0.65 - 0.36 * swell;
    }
    if (this.landing?.collecting) {
      this.landing.elapsed += dt;
      this.posePair();
    }
    if (!this.travel) return;
    const { duration, held } = this.travel;
    const t = this.arrival = THREE.MathUtils.smoothstep(this.travel.elapsed += dt, 0, duration);
    this.poseTravel();
    if (t === 1) {
      if (!held) this.moving.visible = false;
      this.travel = undefined;
    }
  }

  dispose() {
    this.root.removeFromParent();
    this.still.geometry.dispose();
    this.moving.geometry.dispose();
    this.mate?.geometry.dispose();
    this.pulse.geometry.dispose();
    this.pulse.material.dispose();
    this.still.material.map?.dispose();
    this.still.material.dispose();
  }
}
