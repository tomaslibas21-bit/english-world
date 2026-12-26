// Can the moving wash reach the sand below the Sproutly road on both tiers?
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/coast.ts
import { Kit, thinner, type Piece } from "../../../src/game/real/kit";
import { seaY } from "../../../src/game/real/town/swell";
import { buildGround, ZONES, type Kits } from "../../../src/editions/en/game/real/town/ground";

function height(sand: Piece[], x: number, z: number) {
  let y = -Infinity;
  for (const {pos,idx} of sand) for (let j=0; j<idx.length; j+=3) {
    const [[a,b,c],[d,e,f],[g,h,i]] = idx.slice(j,j+3).map(k=>pos.slice(3*k,3*k+3));
    const det = (d-a)*(i-c)-(f-c)*(g-a);
    const u = ((x-a)*(i-c)-(z-c)*(g-a))/det, v = ((d-a)*(z-c)-(f-c)*(x-a))/det;
    if (u>=-1e-8 && v>=-1e-8 && u+v<=1.00000001) y = Math.max(y,b+u*(e-b)+v*(h-b));
  }
  if (!Number.isFinite(y)) throw Error(`No sand at ${x}, ${z}`);
  return y;
}

const K = Object.fromEntries(ZONES.map(z=>[z,new Kit()])) as Kits;
buildGround(K);
const pieces = K.beach.pieces.filter(q=>q.mat==="sand");
for (const tier of ["pc","phone"]) {
  const sand = tier==="pc" ? pieces : pieces.map(thinner);
  const z = -72.4;
  let wet = 0, total = 0;
  for (let x=135; x<=181; x+=.5) {
    const bed = height(sand,x,z);
    const waves = Array.from({length:120},(_,i)=>seaY(x,z,i/10));
    if (Math.min(...waves)>=bed || Math.max(...waves)<bed) throw Error(`No wet/dry cycle on ${tier} at ${x}, ${z}`);
    wet += waves.filter(level=>level>=bed).length;
    total += waves.length;
  }
  console.log(tier,wet,"of",total,"samples wet. All 93 points go wet and dry.");
}
