import { sponsorArt } from "../../content/ads/pictures";
import type { Ad } from "../../content/ads/types";

const cream = "#f5e3b9", gold = "#e4ab59", red = "#b95143", navy = "#203848";
const teal = "#4e8d86", ice = "#aecac6", moss = "#a3ad73", dusk = "#e5b88b";

/** Flat cut-paper scenes from the town's palette. The shape, rather than a text glyph, carries the subject. */
export function drawAdIllustration(c: CanvasRenderingContext2D, ad: Ad, width: number, height: number) {
  const { color } = sponsorArt(ad);
  c.fillStyle = color;
  c.fillRect(0, 0, width, height);
  const scale = Math.min(width / 64, height / 40);
  const side = width / scale / 2, mid = height / scale / 2;
  c.translate(width / 2, height / 2);
  c.scale(scale, scale);

  const poly = (color: string, ...points: [number, number][]) => {
    c.fillStyle = color;
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
    c.fill();
  };
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const disc = (color: string, x: number, y: number, radius: number) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, radius, 0, 2 * Math.PI);
    c.fill();
  };

  // Full-width scenery around each central subject.
  rect(teal, -side, 8, side * 2, mid);
  poly(navy, [-side, 15], [-side * 0.73, -4], [-side * 0.38, 7], [-5, 18], [side * 0.52, -8], [side, 4], [side, mid], [-side, mid]);
  disc(dusk, side * 0.71, -10, 6);
  rect(teal, -side, 16, side * 2, mid);
  const ref = ad.picture.kind === "render" ? ad.picture.ref : undefined;
  const place = ad.sponsor;
  const song = ad.open?.kind === "song" && ad.picture.kind === "cover";
  const motif = song ? "microphone" : ref === "road" || ref === "gofish" ? ref : place;

  switch (motif) {
    case "airport":
      poly(cream, [-28, 6], [19, -10], [27, -9], [29, -5], [23, 0], [-24, 10]);
      poly(ice, [-3, 1], [-17, -13], [-11, -15], [13, -4], [1, 13], [-5, 15]);
      poly(red, [-24, 5], [-29, -4], [-25, -5], [-17, 3]);
      rect(navy, 16, -6, 5, 2);
      break;
    case "harbor-surf":
      poly(ice, [-31, 10], [-19, 3], [-7, 7], [1, 4], [11, 7], [24, 4], [32, 8], [32, 15], [-32, 15]);
      poly(gold, [-20, 12], [-21, 8], [-9, -6], [12, -15], [22, -15], [21, -11], [7, 4], [-9, 12]);
      poly(cream, [-14, 7], [13, -11], [20, -13], [-5, 7]);
      poly(red, [2, -5], [7, -9], [14, -6], [9, -1]);
      break;
    case "museum":
      // The gull and its stolen sandwich from the box-office film.
      poly(cream, [-30, -8], [-19, -11], [-7, -7], [4, 1], [10, -6], [26, -13], [30, -11], [18, 0], [9, 6], [2, 6], [-14, -1]);
      disc(cream, 11, 2, 4);
      poly(gold, [13, 1], [20, 5], [13, 6]);
      disc(navy, 12, 1, 0.9);
      poly(gold, [4, 12], [13, 6], [24, 10], [24, 13], [4, 15]);
      rect(red, 6, 12, 16, 1.5);
      break;
    case "microphone":
    case "radio":
      if (motif === "radio") {
        rect(gold, -25, -11, 50, 24);
        rect(navy, -23, -9, 46, 20);
        disc(ice, -10, 0, 8);
        disc(teal, -10, 0, 6);
        rect(cream, 4, -6, 14, 4);
        disc(gold, 15, 5, 3);
      } else {
        poly(ice, [-14, 14], [-10, 15], [6, 2], [2, -2]);
        disc(gold, 8, -7, 9);
        disc(cream, 8, -8, 6);
        for (const y of [-11, -8, -5]) rect(teal, 4, y, 8, 0.8);
        disc(red, 24, 8, 3);
        rect(red, 25, -3, 2, 11);
        poly(red, [25, -5], [32, -2], [32, 0], [25, -2]);
      }
      break;
    case "sunny-cup":
      disc(ice, 0, 11, 14);
      disc(gold, 14, 1, 7);
      disc(color, 14, 1, 4);
      poly(cream, [-15, -5], [15, -5], [12, 8], [7, 12], [-8, 12], [-12, 7]);
      c.save(); c.scale(1, 0.28); disc(gold, 0, -15, 15); disc(navy, 0, -15, 12); c.restore();
      poly(cream, [-8, -8], [-7, -16], [-4, -18], [-6, -12]);
      poly(cream, [1, -9], [1, -13], [5, -17], [4, -12]);
      break;
    case "lighthouse":
    case "the-pier":
      poly(ice, [-31, 14], [-21, 8], [-8, 10], [1, 14], [31, 13], [31, 17], [-31, 17]);
      poly(cream, [-13, 13], [-10, -8], [3, -8], [7, 13]);
      poly(red, [-12, 5], [-11, 0], [5, 0], [6, 5]);
      rect(gold, -10, -13, 13, 5);
      poly(red, [-13, -13], [-4, -19], [6, -13]);
      rect(navy, -5, 8, 3, 5);
      break;
    case "station":
    case "bus-stop":
    case "taxi-stand":
    case "car-rental":
    case "road": {
      const bus = motif === "station" || motif === "bus-stop";
      const roof = bus ? -12 : -6;
      poly(bus ? ice : dusk, [-28, 0], [-17, roof], [12, roof], [22, -3], [29, 1], [28, 10], [-29, 10]);
      rect(bus ? teal : color, -25, 1, 50, 5);
      poly(navy, [-19, -2], [-14, roof + 3], [10, roof + 3], [17, -2]);
      disc(navy, -17, 10, 4.7); disc(navy, 17, 10, 4.7);
      disc(cream, -17, 10, 1.8); disc(cream, 17, 10, 1.8);
      rect(gold, 23, 1, 4, 2.5);
      break;
    }
    case "pharmacy":
      rect(cream, -10, -9, 20, 23);
      rect(ice, -11, -15, 22, 6);
      rect(red, -7, 0, 14, 4);
      rect(red, -2, -5, 4, 14);
      disc(gold, 20, 9, 4);
      break;
    case "gofish":
      poly(cream, [-22, -10], [-6, -15], [1, 9], [-16, 14]);
      poly(ice, [-5, -13], [15, -13], [19, 12], [-2, 13]);
      poly(red, [4, 2], [10, -4], [17, 2], [10, 8]);
      break;
    case "salon":
      disc(gold, -11, 9, 5); disc(gold, 11, 9, 5);
      disc(color, -11, 9, 2.7); disc(color, 11, 9, 2.7);
      poly(cream, [-7, 7], [16, -16], [15, -9], [-3, 9]);
      poly(ice, [7, 7], [-16, -16], [-15, -9], [3, 9]);
      disc(red, 0, 0, 1.5);
      break;
    case "threads":
      poly(cream, [-24, -5], [-12, -14], [-5, -14], [0, -10], [5, -14], [12, -14], [24, -5], [19, 2], [12, -1], [12, 15], [-12, 15], [-12, -1], [-19, 2]);
      poly(red, [-12, 1], [12, 1], [12, 6], [-12, 6]);
      break;
    case "gym":
    case "pool-hall":
      if (motif === "pool-hall") {
        disc(red, -5, 1, 10); disc(cream, -5, 1, 4); disc(gold, 17, 6, 7);
        poly(cream, [0, -5], [27, -16], [28, -13], [0, -3]);
      } else {
        rect(ice, -22, -2, 44, 4);
        for (const x of [-18, 11]) { rect(gold, x, -8, 7, 16); rect(cream, x + 2, -10, 3, 20); }
      }
      break;
    case "post-office":
      rect(cream, -23, -12, 46, 24);
      poly(dusk, [-23, -12], [0, 6], [23, -12]);
      rect(red, 11, -9, 8, 6);
      break;
    case "hotel":
    case "bank":
    case "town-square":
      poly(moss, [-28, 14], [-22, 8], [22, 8], [28, 14]);
      rect(cream, -23, -7, 46, 17);
      poly(red, [-27, -7], [0, -16], [27, -7]);
      for (const x of [-16, -5, 6, 17]) rect(navy, x - 2, -4, 4, 9);
      rect(gold, -3, 4, 6, 6);
      break;
    default:
      // A town notice, a library book or an Atlas spread.
      poly(cream, [-26, -10], [-12, -13], [0, -8], [12, -13], [26, -10], [26, 11], [12, 9], [0, 14], [-12, 9], [-26, 11]);
      poly(dusk, [0, -8], [12, -13], [26, -10], [26, 11], [12, 9], [0, 14]);
      for (const y of [-5, 0, 5]) {
        poly(teal, [-21, y - 1], [-12, y - 2], [-4, y + 1], [-4, y + 2], [-12, y - 1], [-21, y]);
        poly(red, [4, y + 1], [12, y - 2], [21, y - 1], [21, y], [12, y - 1], [4, y + 2]);
      }
  }
}
