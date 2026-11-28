import type { Cabinet, TownGame } from "./cabinets";

// One landscape print per machine. The room atlas and the card use the same master.
export function paintCabinetArt(ctx: CanvasRenderingContext2D, cabinet: Cabinet) {
  if (cabinet === "road") {
    const sky = ctx.createLinearGradient(0, 0, 0, 136);
    sky.addColorStop(0, "#512f54"); sky.addColorStop(0.50, "#ef8a61"); sky.addColorStop(1, "#ffd18a");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 256, 136);
    ctx.fillStyle = "#fff2b0"; ctx.beginPath(); ctx.arc(172, 44, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#b96459"; ctx.beginPath(); ctx.moveTo(0, 78); ctx.lineTo(49, 45); ctx.lineTo(76, 65);
    ctx.lineTo(134, 37); ctx.lineTo(171, 67); ctx.lineTo(202, 49); ctx.lineTo(256, 70); ctx.lineTo(256, 93); ctx.lineTo(0, 93); ctx.fill();
    ctx.fillStyle = "#743e49"; ctx.beginPath(); ctx.moveTo(0, 65); ctx.lineTo(34, 66); ctx.lineTo(42, 51);
    ctx.lineTo(63, 50); ctx.lineTo(64, 63); ctx.lineTo(98, 78); ctx.lineTo(184, 77); ctx.lineTo(224, 58);
    ctx.lineTo(233, 38); ctx.lineTo(256, 38); ctx.lineTo(256, 94); ctx.lineTo(0, 94); ctx.fill();
    ctx.fillStyle = "#e5a164"; ctx.fillRect(0, 83, 256, 53);
    ctx.beginPath(); ctx.moveTo(26, 136); ctx.bezierCurveTo(63, 104, 206, 99, 158, 83);
    ctx.bezierCurveTo(213, 97, 141, 111, 147, 136); ctx.closePath();
    ctx.strokeStyle = "#ffdb90"; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = "#3b3540"; ctx.fill();
    ctx.strokeStyle = "#f8c978"; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]); ctx.beginPath();
    ctx.moveTo(77, 137); ctx.bezierCurveTo(119, 107, 191, 101, 159, 83); ctx.stroke(); ctx.setLineDash([]);
  } else {
    const felt = ctx.createRadialGradient(143, 59, 5, 143, 59, 151);
    felt.addColorStop(0, "#69aa88"); felt.addColorStop(0.58, "#2a7765"); felt.addColorStop(1, "#103e3c");
    ctx.fillStyle = felt; ctx.fillRect(0, 0, 256, 136);
    ctx.strokeStyle = "#a9c495"; ctx.lineWidth = 1; ctx.strokeRect(7, 7, 242, 122);
    ctx.strokeStyle = "#d4b477"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(6, 136); ctx.lineTo(108, 85); ctx.stroke();
    ctx.strokeStyle = "#ffebbd"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#264b42"; ctx.beginPath(); ctx.ellipse(155, 111, 48, 10, -0.08, 0, Math.PI * 2); ctx.fill();
    const ball = ctx.createRadialGradient(128, 46, 1, 148, 63, 52);
    ball.addColorStop(0, "#65777a"); ball.addColorStop(0.34, "#344449"); ball.addColorStop(0.86, "#122329"); ball.addColorStop(1, "#08171c");
    ctx.fillStyle = ball; ctx.beginPath(); ctx.arc(148, 65, 49, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#e2dbac"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#fff1c9"; ctx.beginPath(); ctx.arc(147, 62, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#162d30"; ctx.font = "bold 39px Georgia"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("8", 147, 64);
    ctx.strokeStyle = "#afc9bf"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(145, 62, 39, 3.62, 4.43); ctx.stroke();
  }
}

const ink = "#273b3c";
const paper = "#fff0c9";

function shape(ctx: CanvasRenderingContext2D, color: string, ...points: number[]) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function box(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number, r = 0) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

function dot(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function water(ctx: CanvasRenderingContext2D) {
  box(ctx, "#b9deca", 0, 0, 128, 84);
  dot(ctx, "#fff2be", 102, 19, 10);
  ctx.beginPath();
  ctx.moveTo(0, 51); ctx.bezierCurveTo(36, 57, 49, 27, 79, 30);
  ctx.bezierCurveTo(94, 32, 90, 43, 84, 47);
  ctx.quadraticCurveTo(103, 35, 128, 47);
  ctx.lineTo(128, 84); ctx.lineTo(0, 84); ctx.closePath();
  ctx.fillStyle = "#247f85"; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 61); ctx.bezierCurveTo(46, 62, 50, 34, 76, 35);
  ctx.moveTo(4, 72); ctx.quadraticCurveTo(32, 77, 48, 63);
  ctx.moveTo(83, 70); ctx.quadraticCurveTo(106, 59, 128, 64);
  ctx.strokeStyle = "#8dd9bc"; ctx.lineWidth = 2; ctx.stroke();
}

function cardTable(ctx: CanvasRenderingContext2D) {
  box(ctx, "#995849", 0, 0, 128, 84);
  shape(ctx, "#d7996d", 0, 0, 128, 0, 128, 29, 0, 50);
  shape(ctx, "#396754", 0, 59, 128, 33, 128, 84, 0, 84);
  box(ctx, "#224b42", 31, 68, 66, 6, 3);
  ctx.save(); ctx.translate(34, 47); ctx.rotate(-0.25);
  box(ctx, paper, -15, -21, 30, 42, 3);
  box(ctx, "#386456", -12, -18, 24, 36, 2);
  for (let y = -12; y <= 12; y += 8) shape(ctx, "#80ac86", 0, y - 4, 5, y, 0, y + 4, -5, y);
  ctx.restore();
}

/** The painted scene and its moving prop share a 128 × 84 frame. Only the prop animates. */
export function paintDestination(ctx: CanvasRenderingContext2D, id: TownGame, layer: "scene" | "prop") {
  switch (id) {
    case "taxi":
      if (layer === "scene") {
        box(ctx, "#f5cc94", 0, 0, 128, 84);
        dot(ctx, "#ffeeb1", 26, 20, 12);
        shape(ctx, "#a45f57", 0, 46, 19, 34, 43, 42, 72, 24, 116, 46, 128, 40, 128, 69, 0, 69);
        box(ctx, "#4c5251", 0, 56, 128, 28);
        for (const x of [4, 38, 72, 106]) box(ctx, "#f0c37d", x, 74, 18, 2, 1);
        box(ctx, ink, 110, 25, 3, 32);
        box(ctx, ink, 99, 20, 25, 15, 3);
        for (const [x, y] of [[102, 22], [109, 28], [116, 22]]) box(ctx, paper, x, y, 6, 5);
      } else {
        box(ctx, "#302e34", 29, 65, 69, 5, 3);
        shape(ctx, "#efab48", 34, 51, 47, 37, 74, 37, 88, 50, 96, 51, 101, 55, 100, 64, 28, 64, 28, 55);
        shape(ctx, "#3a5558", 44, 49, 50, 40, 61, 40, 61, 49);
        shape(ctx, "#3a5558", 65, 40, 73, 40, 81, 49, 65, 49);
        box(ctx, paper, 55, 33, 15, 4, 1);
        box(ctx, "#995a34", 52, 55, 27, 2);
        box(ctx, paper, 94, 54, 6, 4, 1);
        for (const x of [41, 85]) {
          dot(ctx, ink, x, 64, 7); dot(ctx, "#d2bd9e", x, 64, 3);
        }
      }
      return;
    case "surf":
      if (layer === "scene") water(ctx);
      else {
        ctx.save(); ctx.translate(60, 49); ctx.rotate(-0.54);
        ctx.beginPath(); ctx.ellipse(0, 0, 32, 6.5, 0, 0, 2 * Math.PI);
        ctx.fillStyle = "#d56441"; ctx.fill();
        box(ctx, "#ffdf9e", -18, -2, 38, 3, 1);
        ctx.restore();
      }
      return;
    case "gofish":
      if (layer === "scene") cardTable(ctx);
      else {
        box(ctx, paper, 55, 10, 43, 59, 4);
        box(ctx, "#dcc088", 59, 14, 35, 51, 2);
        dot(ctx, "#f8df9f", 77, 39, 15);
        ctx.beginPath(); ctx.ellipse(78, 39, 12, 8, 0, 0, 2 * Math.PI);
        ctx.fillStyle = "#337879"; ctx.fill();
        shape(ctx, "#337879", 69, 39, 62, 31, 62, 47);
        dot(ctx, paper, 84, 37, 2);
        dot(ctx, "#a44a3b", 64, 19, 2); dot(ctx, "#a44a3b", 90, 60, 2);
      }
      return;
    case "sea":
      if (layer === "scene") water(ctx);
      else {
        shape(ctx, paper, 69, 26, 69, 58, 48, 58);
        shape(ctx, "#e9b85e", 73, 34, 90, 58, 73, 58);
        shape(ctx, "#a6493b", 39, 60, 99, 60, 88, 69, 51, 69);
      }
      return;
    case "photowalk":
      if (layer === "scene") {
        box(ctx, "#d9b88b", 0, 0, 128, 84);
        box(ctx, paper, 15, 9, 65, 57, 3);
        box(ctx, "#9cc6b4", 20, 14, 55, 42, 2);
        dot(ctx, "#ffefb9", 61, 25, 7);
        shape(ctx, "#547c62", 20, 49, 37, 32, 51, 44, 60, 38, 75, 49, 75, 57, 20, 57);
      } else {
        box(ctx, ink, 50, 39, 65, 34, 5);
        box(ctx, ink, 57, 33, 21, 11, 3);
        box(ctx, "#ecc685", 50, 47, 65, 7);
        dot(ctx, "#182f37", 83, 55, 14); dot(ctx, "#82ada6", 83, 55, 9); dot(ctx, paper, 80, 52, 2);
      }
      return;
    case "barista":
      if (layer === "scene") {
        box(ctx, "#e6ad83", 0, 0, 128, 84);
        box(ctx, "#8a5447", 0, 57, 128, 27);
        box(ctx, "#f9d29c", 0, 11, 128, 5);
        for (const x of [8, 32, 56, 80, 104]) box(ctx, "#f9d29c", x, 16, 9, 25, 4);
        box(ctx, "#633a34", 27, 64, 74, 6, 3);
      } else {
        dot(ctx, paper, 86, 46, 12); dot(ctx, "#a96752", 86, 46, 6);
        box(ctx, paper, 39, 37, 48, 29, 10);
        box(ctx, "#8a493c", 43, 39, 39, 6, 3);
        box(ctx, "#d5e1bb", 32, 65, 66, 5, 3);
      }
      return;
    case "gym":
      if (layer === "scene") {
        box(ctx, "#d7b68a", 0, 0, 128, 84);
        box(ctx, "#f7dbad", 0, 0, 128, 41);
        box(ctx, "#839f8d", 10, 9, 35, 25, 2);
        shape(ctx, "#315d57", 38, 50, 109, 50, 124, 71, 13, 71);
        shape(ctx, "#507c69", 39, 54, 106, 54, 117, 67, 24, 67);
      } else {
        ctx.save(); ctx.translate(68, 51); ctx.rotate(-0.23);
        box(ctx, "#e2ab5d", -26, -3, 52, 6, 2);
        for (const x of [-26, 15]) box(ctx, ink, x, -13, 11, 26, 3);
        for (const x of [-32, 26]) box(ctx, "#a35243", x, -10, 6, 20, 2);
        ctx.restore();
      }
  }
}
