import { BufferGeometry } from "three";

/** Pavement owns the ground plane. Closed masonry must not contribute a second floor cap. */
export function withoutGroundFaces(geometry: BufferGeometry, ground = 0) {
  const p = geometry.attributes.position, index = geometry.index;
  const kept: number[] = [];
  for (let i = 0; i < (index?.count ?? p.count); i += 3) {
    const a = index ? index.getX(i) : i, b = index ? index.getX(i + 1) : i + 1, c = index ? index.getX(i + 2) : i + 2;
    if ([a, b, c].every(j => Math.abs(p.getY(j) - ground) < 0.000001)) continue;
    kept.push(a, b, c);
  }
  geometry.setIndex(kept);
  geometry.clearGroups();
  return geometry;
}
