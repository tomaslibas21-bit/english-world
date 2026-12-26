// The ordinary grid covers a whole square for each round chair. On opposite sides of a narrow
// passage this can strand a learner who walked in by hand. Only retry a route it could not find.
import { NavGrid } from "../../nav";
import { Colliders } from "../../world/util";

export class RoomNav extends NavGrid {
  private fine?: NavGrid;
  constructor(private w: number, private d: number, private obstacles: Colliders) {
    super(-w / 2 - 1, -d / 2 - 1, w / 2 + 1, d / 2 + 3, 0.2, obstacles, 0.34);
  }

  override path(ax: number, az: number, bx: number, bz: number, toward = false) {
    const route = super.path(ax, az, bx, bz, toward);
    if (route || toward) return route;
    if (this.fine) return this.fine.path(ax, az, bx, bz);
    // Centres a walking radius from the actual edges, including round ends and corners.
    const fixed = new Colliders(); fixed.orientedBoxes.push(...this.obstacles.orientedBoxes);
    const fine = this.fine = new NavGrid(this.minX, this.minZ, this.w / 2 + 1, this.d / 2 + 3, 0.1, fixed, 0.38);
    const mark = (x0: number, z0: number, x1: number, z1: number, r: number) => {
      const col = (x: number) => Math.floor((x - fine.minX) / fine.cell), row = (z: number) => Math.floor((z - fine.minZ) / fine.cell);
      const last = Math.min(fine.rows - 1, row(z1 + r)), right = Math.min(fine.cols - 1, col(x1 + r));
      for (let j = Math.max(0, row(z0 - r)); j <= last; j++) {
        const z = fine.minZ + (j + 0.5) * fine.cell, dz = Math.max(z0 - z, z - z1, 0);
        for (let i = Math.max(0, col(x0 - r)); i <= right; i++) {
          const x = fine.minX + (i + 0.5) * fine.cell, dx = Math.max(x0 - x, x - x1, 0);
          if (dx * dx + dz * dz < r * r - 1e-8) fine.blocked[j * fine.cols + i] = 1;
        }
      }
    };
    for (const b of this.obstacles.boxes) if (b.bottom === undefined) mark(b.minX, b.minZ, b.maxX, b.maxZ, 0.38);
    for (const c of this.obstacles.circles) mark(c.x, c.z, c.x, c.z, c.r + 0.38);
    return fine.path(ax, az, bx, bz);
  }
}
