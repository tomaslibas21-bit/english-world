// Can a learner read the southern street signs face on, from both sides of the platforms and from the road at the gym?
// npx tsx tools/real/check_south.ts
import { Box3, Ray, Vector3 } from "three";
import { buildTown } from "../../src/game/real/town/build";
import { SIGNS } from "../../src/game/real/town/parts";

const town = buildTown(), a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
const boards = SIGNS.filter(s => s.p[2] > 33.5 && /^(Andén [12]$|PARADA · Ruta 7|TACOS$|Pastor |Bistec |Suadero |Gringa |Recargas$|Tortillas$|Copias$|Pan dulce$|Vivero Flor de Mayo$)/.test(s.text));
if (boards.length !== 15) throw Error(`Expected four platform faces, one stop, four shop notices, five menu lines and the nursery name, got ${boards.length}`);
const pieces = town.south.pieces.filter(p => !p.o.gone).map(p => ({ p, box: new Box3().setFromArray(p.pos) }));
for (const s of boards) {
  const centre = new Vector3(...s.p), side = Math.cos(s.rot), stop = s.text.startsWith("PARADA");
  if (stop && side > 0) throw Error("The stop faces away from the street");
  const eye = new Vector3(centre.x, 1.65, stop ? 40 : centre.z + side * Math.max(1.1, s.w));
  const box = new Box3().setFromCenterAndSize(centre, new Vector3(s.w, s.h, 0)).expandByPoint(eye);
  const near = pieces.filter(q => q.box.intersectsBox(box)), blocked = new Set<string>();
  for (let i = -5; i <= 5; i++) for (const dy of [-0.24, 0, 0.24]) {
    const target = centre.clone().add(new Vector3(i * 0.085 * s.w, dy * s.h, 0));
    const ray = new Ray(eye, target.clone().sub(eye).normalize());
    for (const { p: { mat, pos, idx } } of near) for (let j = 0; j < idx.length; j += 3) {
      a.fromArray(pos, idx[j] * 3); b.fromArray(pos, idx[j + 1] * 3); c.fromArray(pos, idx[j + 2] * 3);
      if (ray.intersectTriangle(a, b, c, true, hit) && hit.distanceTo(eye) < target.distanceTo(eye) - 0.0003) blocked.add(mat);
    }
  }
  if (blocked.size) { console.error(s.text, s.p, "behind", [...blocked]); process.exitCode = 1; }
}
if (!process.exitCode) console.log(boards.length, "clear signs");
