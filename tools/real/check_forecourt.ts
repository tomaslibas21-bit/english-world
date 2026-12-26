// Check the airport walk from the terminal to the taxi rank, using the actual surfaces before they get their light.
// npx tsx tools/real/check_forecourt.ts  (Puerto Colibrí)
import { Kit } from "../../src/game/real/kit";
import { buildAirport, POTS } from "../../src/game/real/street";
import { along } from "../../src/game/real/town/east";
import type { Kits } from "../../src/game/real/town/ground";
import { SIGNS } from "../../src/game/real/town/lists";

const east = new Kit();
buildAirport(east);
const roof = east.pieces.filter(p => p.mat === "drift" && p.pos[0] > 126 && p.pos[0] < 132 && p.pos[2] > 1 && p.pos[2] < 5)
  .map(p => p.pos.filter((_, i) => i % 3 === 2)).sort((a, b) => Math.min(...a) - Math.min(...b));
const first = east.pieces.length;
along({ east } as Kits);
const pieces = east.pieces.slice(first).filter(p => !p.o.gone).map(({ mat, pos }) => {
  const [a, b, c] = [0, 1, 2].map(j => pos.filter((_, i) => i % 3 === j));
  return { mat, x: Math.min(...a), X: Math.max(...a), y: Math.min(...b), Y: Math.max(...b), z: Math.min(...c), Z: Math.max(...c), pos };
});
function check(name: string, ok: boolean, value: number) {
  console.log(ok ? "ok" : "FAIL", name, value.toFixed(3));
  if (!ok) process.exitCode = 1;
}

// A conservative test at the full width of each rim, including the space for the leaves above it.
const carts = pieces.filter(p => p.mat === "chrome" && p.x > 132 && p.X < 134 && p.z > -16 && p.Z < -10 && p.Y < 1.5);
const gap = Math.min(...carts.flatMap(p => POTS.map(([x, z, s]) =>
  Math.hypot(Math.max(0, p.x - x, x - p.X), Math.max(0, p.z - z, z - p.Z)) - 0.4 * s)));
check("cart rails clear of pots (m)", carts.length > 0 && gap > 0, gap);

// Count top and underside. A second flat platform in this short stack would occupy the same space.
const decks = pieces.filter(p => p.mat === "steel" && p.x > 132 && p.X < 134 && p.z > -16 && p.Z < -10 &&
  p.y === p.Y && p.y < 0.5 && p.Z - p.z > 0.5 && p.X - p.x > 0.3);
check("one unfolded loading platform", decks.length === 2, decks.length / 2);

const plates = pieces.filter(p => p.mat === "steel" && p.X - p.x > 0.01 && p.x > 133.6 && p.z > -17 && p.Z < 1.5 && Math.abs(p.Y - p.y - 0.22) < 0.001 && p.y > 2.6 && p.Y < 3);
const short = Math.max(...plates.map(p => 134 - p.X));
check("backs of lantern brackets reach plaster (m short)", plates.length === 12 && short < 0.001, short);

for (const text of ["Llegadas", "Salidas"]) {
  const faces = SIGNS.filter(s => s.text === text);
  const [x, y, z] = faces[0]?.p ?? [NaN, NaN, NaN];
  const frames = pieces.filter(p => p.mat === "wood" && Math.abs(p.x - x) < 0.12 && p.y < y && p.Y > y && p.z < z && p.Z > z);
  check(text + " has one board with two faces", faces.length === 2 && frames.length === 2, frames.length);
  const distance = Math.min(...frames.flatMap(p => [-13.75, -2.35].map(c => Math.max(p.z - c, c - p.Z) - 0.225)));
  check(text + " clear of columns (m)", distance > 0, distance);
}

const bricks = pieces.find(p => p.mat === "adoquin" && p.x > 123 && p.X < 132)!;
const borders = pieces.filter(p => p.mat === "stone" && p.x >= bricks.x && p.X <= bricks.X && p.Z - p.z < 0.4);
const height = Math.min(...borders.flatMap(p => p.pos.flatMap((v, i) => {
  if (i % 3 !== 1) return [];
  const z = p.pos[i + 1], a = bricks.pos;
  for (let j = 1; j + 7 < a.length; j += 6) {
    const t = (z - a[j + 1]) / (a[j + 7] - a[j + 1]);
    if (t >= -1e-6 && t <= 1.000001) return [v - a[j] - t * (a[j + 6] - a[j])];
  }
  return [];
})));
check("both kerb strips above the bricks (mm)", borders.length === 2 && Number.isFinite(height) && height > 0.001, height * 1000);

// The pergola's bougainvillea grows at x 126.6, with sprays reaching half a metre towards the street.
const prices = SIGNS.filter(s => (s.text === "TARIFAS" || s.text.includes("$")) && s.p[0] > 125 && s.p[2] > 4 && s.p[2] < 5);
const room = Math.min(...prices.map(s => 126.6 - s.p[0]));
check("all fares in front of the flowering post (m)", prices.length === 6 && room > 0.5, room);

const seam = Math.max(...roof.slice(1).map((p, i) => Math.min(...p) - Math.max(...roof[i])));
check("no daylight between the taxi roof boards (mm)", roof.length > 1 && seam < 0.0001, seam * 1000);
