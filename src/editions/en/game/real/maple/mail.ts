import type { CarShape } from "@/game/real/cars/pack";

// Maple Harbor's short-hood mail van. Work once per file, before the garage
// and passing traffic share it. The distant bodies belong to the lorry too.
export function mailVan(car: CarShape, kinds: string[]): CarShape {
  const paint = kinds.indexOf("paint");
  car.info.band = [1.052, 1.159, -2.4, 1.78];
  for (const level of car.levels) {
    if (!level.body?.solid) continue;
    const solid = level.body.solid.clone();
    level.body = { ...level.body, solid };
    const { position: p, aCar: k, normal: n } = solid.attributes;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), part = kinds[k.getX(i)];
      let sx = .96, sy = .8, sz = z > -.64 ? 1.18 : 1;
      // Use the two frame rails as painted side panels between the arches.
      // Keep the wheels, cab, hinges, lights and rear step in their old places.
      if (part === "under" && Math.abs(Math.abs(x) - .38) < .055 && Math.abs(y - .70) < .085 && (z < -2.3 || z > .86 && z < .89)) {
        sx = 1; sy = 2.75; sz = .432;
        p.setXYZ(i, x + Math.sign(x) * .49, .66 + (y - .70) * sy, -.167 + (z + .72) * sz);
        k.setXY(i, paint, 230);
      } else if (z < .4 && y >= .825) {
        // Bring the cargo roof down to the cab and the front edge up to the
        // door pillar. The lettering has its own bounds inside the corner trim.
        if (part === "sheet") {
          sy = 1.058; sz = 1.18;
          p.setXYZ(i, x * sx, 1.175 + (y - 1.18) * sy, -2.26 + (z + 2.10) * sz);
        } else {
          p.setXYZ(i, x * sx, .86 + (y - .86) * sy, (z + .64) * sz - .64);
          if (part === "paint2" || part === "alloy") k.setX(i, paint);
        }
      } else continue;
      const nx = n.getX(i)/sx, ny = n.getY(i)/sy, nz = n.getZ(i)/sz;
      const len = Math.hypot(nx, ny, nz) || 1;
      n.setXYZ(i, nx/len, ny/len, nz/len);
    }
  }
  return car;
}
