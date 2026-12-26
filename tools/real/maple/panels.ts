// Check the face at the centre of each front door panel. The backing is in baked shadow.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/panels.ts
import { Kit } from "../../../src/game/real/kit";
import { lot } from "../../../src/editions/en/game/real/town/plan";
import { home, HOMES } from "../../../src/editions/en/game/real/maple/s4-homes";

for (const name of ["sophie","dan"] as const) {
  const b = lot(name), k = new Kit();
  home(k,b,HOMES[name]);
  for (const x of [b.door-.26,b.door+.26]) for (const y of [.42,1.12,1.67]) {
    const faces = k.pieces.filter(p => p.mat==="trim" && p.nor[2]>.999 && !p.o.gone &&
      p.pos[2]<0 && p.pos[2]>-.15 && p.pos[0]<x && p.pos[3]>x && p.pos[1]<y && p.pos[7]>y);
    const front = faces.sort((a,b)=>b.pos[2]-a.pos[2])[0];
    if (!front || front.o.pc || front.o.fine) throw Error(`${name} at ${x},${y} loses its lit panel on phone`);
  }
  console.log(name, "six lit panel faces on both tiers");
}
