// The same maple die appears on the wall and on the passport paper.
import { rng } from "../kit";
import { fit, SANS, SERIF } from "../rooms/letters";
import { hex, type Draw, type RoomSet, type V3 } from "../rooms/set";
import { board } from "../rooms/shapes";
import { shade } from "../rooms/years";
import { HARBOR as C } from "./in-parts";

const P = Math.PI, GREEN = "#163f36", GOLD = "#e6be72", RED = "#974d3d";
type G = CanvasRenderingContext2D;

function maple(g: G, x: number, y: number, size: number, ink: string, vein: string) {
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  const blade = [[0, -100], [18, -62], [36, -72], [30, -21], [59, -49], [62, -33], [95, -39],
    [83, -8], [99, -3], [52, 33], [61, 52], [10, 46], [4, 49], [6, 90]];
  g.beginPath();
  for (const [a, b] of blade) g.lineTo(a, b);
  for (const [a, b] of blade.reverse()) g.lineTo(-a, b);
  g.fillStyle = ink;
  g.fill();
  g.strokeStyle = vein;
  g.lineWidth = 2.4;
  g.beginPath();
  for (const [a, b] of [[0, -69], [22, -43], [71, -18], [39, 38]]) {
    for (const s of [-1, 1]) {
      g.moveTo(0, 40);
      g.quadraticCurveTo(s * a * .27, 38 + (b - 38) * .55, s * a, b);
    }
  }
  g.stroke();
  g.restore();
}

function seal(g: G, x: number, y: number, radius: number, ink: string, ground: string) {
  g.save();
  g.translate(x, y);
  g.scale(radius / 200, radius / 200);
  g.fillStyle = g.strokeStyle = ink;
  for (const r of [191, 184, 130, 125]) {
    g.lineWidth = r === 191 || r === 130 ? 4 : 1.5;
    g.beginPath();
    g.arc(0, 0, r, 0, 2 * P);
    g.stroke();
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "bold 36px " + SERIF;
  for (const s of [1, -1]) {
    const name = s === 1 ? "MAPLE HARBOR" : "TOWN HALL";
    for (const [i, ch] of [...name].entries()) {
      g.save();
      g.rotate(s * (i - (name.length - 1) / 2) * (s === 1 ? .21 : .24));
      g.fillText(ch, 0, -s * 156 + 2);
      g.restore();
    }
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 7 : 16;
      g.lineTo(s * 156 + Math.sin(i * P / 5) * r, 12 - Math.cos(i * P / 5) * r);
    }
    g.fill();
  }
  maple(g, 0, 5, 107, ink, ground);
  g.restore();
}

export const townSeal: Draw = (g, w, h) => {
  g.fillStyle = GREEN;
  g.fillRect(0, 0, w, h);
  seal(g, w / 2, h / 2, w / 2, GOLD, GREEN);
};

// The union is at the viewer's upper left when the flag hangs vertically.
export function colors(town: boolean): Draw {
  return (g, w, h) => {
    g.fillStyle = town ? GREEN : "#fcf4e3";
    g.fillRect(0, 0, w, h);
    if (town) {
      g.fillStyle = GOLD;
      for (const x of [.06, .924]) g.fillRect(w * x, 0, w * .016, h);
      maple(g, w / 2, h * .53, w * .373, GOLD, GREEN);
      for (let j = 0; j < 3; j++) {
        g.strokeStyle = "#dcc184"; g.lineWidth = w * .023;
        g.beginPath();
        for (let i = 0; i <= 80; i++) g.lineTo(w * (.19 + .62 * i / 80), h * (.8 + .034 * j + .011 * Math.cos(i * .21)));
        g.stroke();
      }
    } else {
      g.fillStyle = "#a62e3a";
      for (let i = 0; i < 13; i += 2) g.fillRect(i * w / 13, 0, w / 13, h);
      g.fillStyle = "#152e50"; g.fillRect(0, 0, w * 7 / 13, h * .4);
      g.fillStyle = "#fcf4e3";
      for (let i = 0; i < 9; i++) for (let j = 0; j < 6 - i % 2; j++) {
        const x = (1 + i) * w * 7 / 130, y = (1 + j * 2 + i % 2) * h / 30;
        g.beginPath();
        for (let n = 0; n < 10; n++) {
          const r = n % 2 ? .011 : .027;
          g.lineTo(x + w * r * Math.sin(n * P / 5), y - w * r * Math.cos(n * P / 5));
        }
        g.fill();
      }
    }
    g.fillStyle = GOLD; g.fillRect(0, h * .982, w, h * .018);
  };
}

// An engraved view of the harbor light. Fine lines of water fade into the paper.
function harbor(g: G) {
  g.save();
  g.beginPath();
  g.ellipse(250, 365, 178, 113, 0, 0, 2 * P);
  g.clip();
  const r = rng(72);
  g.fillStyle = "#ba6744";
  g.beginPath();
  g.arc(315, 348, 45, 0, 2 * P);
  g.fill();
  g.fillStyle = GREEN;
  for (let i = 0; i < 400; i++) g.fillRect(60 + r() * 365, 403 + r() * 78, r() * 46 + 2, r() * 2);
  g.beginPath();
  for (let i = 46; i < 410; i += 5) g.lineTo(i, 387 + r() * 8 + Math.cos(i * .05) * 7 + (i - 180) * .17);
  g.lineTo(339, 411); g.lineTo(62, 417); g.fill();
  g.lineWidth = 4;
  g.strokeStyle = GREEN;
  g.beginPath();
  g.moveTo(156, 391); g.lineTo(172, 300); g.lineTo(212, 300); g.lineTo(224, 391);
  g.fillStyle = "#fcf4db"; g.fill(); g.stroke();
  g.fillStyle = GREEN;
  for (const y of [318, 342, 368]) g.fillRect(181, y, 7, 12);
  g.fillRect(164, 299, 56, 6);
  g.strokeRect(178, 277, 28, 20);
  g.beginPath();
  g.moveTo(169, 275); g.lineTo(192, 256); g.lineTo(215, 275); g.fill();
  for (const [x, y] of [[111, 323], [243, 310], [269, 294], [365, 352]]) {
    g.beginPath(); g.moveTo(x - 15, y - 5);
    g.quadraticCurveTo(x - 4, y - 6, x, y); g.quadraticCurveTo(x + 4, y - 8, x + 15, y - 8); g.stroke();
  }
  g.restore();
}

function passportPage(right: boolean): Draw {
  return (g, w, h) => {
    g.scale(w / 500, h / 680);
    const paper = g.createLinearGradient(right ? 0 : 500, 0, right ? 500 : 0, 0);
    for (const [i, color] of ["#b5a17f", "#efe4c8", "#fff8e6", "#f7edd6"].entries())
      paper.addColorStop([0, .06, .2, 1][i], color);
    g.fillStyle = paper; g.fillRect(0, 0, 500, 680);
    g.strokeStyle = "#437c711f";
    for (let y = -40; y < 730; y += 6) {
      g.beginPath();
      for (let x = 0; x <= 500; x += 4) g.lineTo(x, y + 13 * Math.sin(x * .042 + y * .026) + 10 * Math.cos(x * .022 - y * .068));
      g.stroke();
    }
    for (const b of [22, 30]) {
      g.lineWidth = b === 22 ? 3 : 1;
      g.strokeStyle = b === 22 ? GREEN : "#b38c55";
      g.strokeRect(b, b, 500 - 2 * b, 680 - 2 * b);
    }
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = GREEN;
    if (right) {
      fit(g, "Stamp index", 250, 99, 395, 57, SERIF, "700");
      g.lineWidth = 2; g.strokeStyle = "#70917d";
      g.setLineDash([8, 8]);
      for (const x of [149, 350]) for (const y of [263, 488]) {
        g.beginPath(); g.arc(x, y, 84, 0, P * 2); g.stroke();
      }
      g.setLineDash([]);
      // The municipal imprint, without assigning the learner any earned stamps.
      g.translate(163, 272); g.rotate(-.29);
      seal(g, 0, 0, 108, RED, "#f5e9d1");
    } else {
      fit(g, "MAPLE HARBOR", 250, 90, 396, 40, SERIF, "700");
      g.fillStyle = RED; g.fillRect(118, 128, 264, 3);
      g.fillStyle = GREEN;
      fit(g, "My town passport", 250, 186, 404, 58, SERIF, "700");
      harbor(g);
      for (const s of [-1, 1]) g.fillRect(250 + s * 115 - 62, 564, 124, 2);
      maple(g, 250, 568, 40, RED, "#efcf9f");
    }
  };
}

// A wedge under the binding tips both pages towards the entrance. The sheets
// bow near the stitched fold and lie almost flat at the fore-edge.
export function openBook(R: RoomSet, faces: Draw[], slope: number, px: number) {
  const { k } = R;
  const surface = (z: number) => .016 + (.38 - z) * slope;
  const front = .38, back = -.38;
  const cover = { tint: hex("#173731"), lm: 15 };
  for (const z of [front, back]) {
    const edge = (y: number): V3[] => [[-.564, y, z], [.564, y, z]];
    k.grid("oak", [edge(0), edge(surface(z))], { tint: C.walnut, lm: 11, flip: z < 0 });
    k.grid("leather", [edge(surface(z)), edge(surface(z) + .019)], { ...cover, flip: z < 0 });
  }
  for (const x of [-.564, .564]) {
    const edge = (y: number): V3[] => [back, front].map(z => [x, y + surface(z), z]);
    k.grid("oak", [[[x, 0, back], [x, 0, front]], edge(0)], { tint: C.walnut, lm: 12, flip: x > 0 });
    k.grid("leather", [edge(0), edge(.019)], { ...cover, flip: x > 0 });
  }
  k.rect("leather", [-.564, surface(front) + .019, front], [1.128, 0, 0], [0, slope * .76, -.76], cover);
  const edgePaper = { tint: hex("#deceae"), lm: 12 };
  for (const s of [-1, 1]) {
    const xs = [.001, .008, .016, .029, .046, .069, .1, .14, .2, .28, .4, .534].map(x => s * x);
    if (s < 0) xs.reverse();
    const sheet = (z: number, t: number): V3[] => xs.map(x => {
      const u = Math.abs(x);
      const rise = .032 + .036 * (1 - Math.exp(-u * 20)) * Math.exp(-u * 3);
      return [x, surface(z) + .019 + t * rise, z];
    });
    k.grid("pic", [sheet(.352, 1), sheet(-.352, 1)], {
      pic: R.pic(.534, .704, faces[s < 0 ? 0 : 1], px), lm: 27,
    });
    for (const z of [.352, -.352]) {
      k.grid("plaster", [sheet(z, 0), sheet(z, 1)], { ...edgePaper, flip: z < 0 });
      for (const t of [.22, .45, .68, .87]) {
        const d = z * 1.003;
        k.grid("plaster", [sheet(d, t), sheet(d, t + .042)], { ...edgePaper, tint: C.putty, flip: z < 0, pc: true });
      }
    }
    for (const i of [0, xs.length - 1]) {
      k.grid("plaster", [0, 1].map(t => [-.352, .352].map(z => sheet(z, t)[i])), { ...edgePaper, flip: i !== 0 });
    }
  }
  board(k, "wool", [[0, surface(.32) + .048, .32], [0, surface(.358) + .048, .358],
    [0, .055, .38], [.004, .011, .399], [.018, .003, .466]], [1, 0, 0], .041, .004, { tint: C.madder, lm: 7 });
}

export function passport(R: RoomSet) {
  const { k } = R;
  shade(k, 0, 0, 0, 1.13, .76, 0, .86, .054);
  openBook(R, [passportPage(false), passportPage(true)], .222, 1290);

  // Hold the card above the right page, clear of the reader's shoulder.
  const card = .265;
  shade(k, card, 0, -.433, .63, .087);
  k.box("brass", card, 0, -.433, .644, .028, .092, { tint: C.brass, lm: 8, bevel: .006 });
  k.box("brass", card, .026, -.433, .03, .222, .024, { tint: C.brass, lm: 6, bevel: .004 });
  k.box("brass", card, .24, -.433, .728, .208, .018, { tint: C.brass, lm: 11, bevel: .005, skip: "" });
  k.rect("pic", [card - .353, .25, -.422], [.706, 0, 0], [0, .188, 0], { lm: 15, pic: R.pic(.706, .188, (g, w, h) => {
    g.fillStyle = "#fff4d6"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#9e7538"; g.lineWidth = .018 * h; g.strokeRect(.06 * h, .06 * h, w - .12 * h, .88 * h);
    g.fillStyle = GREEN; g.textAlign = "center"; g.textBaseline = "middle";
    fit(g, "Open passport", w / 2, .525 * h, w * .9, h * .57, SERIF, "700");
  }, 950) });

  k.at(.813, 0, -.222, -.13, () => {
    shade(k, 0, 0, 0, .245, .19);
    k.box("rubber", 0, 0, 0, .238, .024, .17, { tint: hex("#311f24"), lm: 6, bevel: .004 });
    k.box("oak", 0, .023, 0, .26, .051, .19, { tint: C.walnut, lm: 10, bevel: .009, skip: "" });
    k.box("brass", 0, .036, .096, .138, .024, .004, { tint: C.brass, lm: 5, bevel: .002 });
    k.lathe("brass", 0, .074, 0, [[.067, 0], [.067, .009], [.058, .017], [.052, .042], [.042, .043]], 28,
      { tint: C.brass, lm: 6 });
    k.lathe("oak", 0, .105, 0, [[.046, 0], [.057, .018], [.051, .029], [.032, .072], [.038, .098],
      [.065, .132], [.082, .156], [.085, .183], [.077, .206], [.065, .22], [.042, .23], [0, .234]], 32,
      { tint: hex("#592f21"), rot: true, lm: 14 });
  });
  k.at(.788, 0, .119, .105, () => {
    shade(k, 0, 0, 0, .334, .251);
    k.box("oak", 0, 0, 0, .34, .052, .25, { tint: C.walnut, lm: 12, bevel: .011 });
    k.box("brass", 0, .051, 0, .323, .012, .234, { tint: C.brass, lm: 6, bevel: .003 });
    k.box("wool", 0, .062, 0, .286, .008, .198, { tint: hex("#182239"), lm: 13, bevel: .003 });
  });
}
