// Nearest vertex queries during dressing. Build the neighbourhoods once.
// A cell is the width of the query radius. A point within that radius
// must be in the same cell or one of its 26 neighbours.
interface Cell {
  indices: number[];
  x0: number; x1: number;
  y0: number; y1: number;
  z0: number; z1: number;
}

const key = (x: number, y: number, z: number, h: number) =>
  Math.floor(x/h)*1048576 + Math.floor(y/h)*1024 + Math.floor(z/h);

export class VertexGrid {
  private around = new Map<number, Cell[]>();
  distance2 = 0;

  constructor(private p: ArrayLike<number>, private h: number, use?: (i: number) => boolean) {
    const cells = new Map<number, Cell>();
    for (let j = 0; j < p.length; j += 3) {
      if (use && !use(j/3)) continue;
      const x = p[j], y = p[j+1], z = p[j+2], k = key(x,y,z,h);
      const c = cells.get(k);
      if (!c) {
        cells.set(k, { indices: [j], x0:x, x1:x, y0:y, y1:y, z0:z, z1:z });
        continue;
      }
      c.indices.push(j);
      c.x0 = Math.min(c.x0,x); c.x1 = Math.max(c.x1,x);
      c.y0 = Math.min(c.y0,y); c.y1 = Math.max(c.y1,y);
      c.z0 = Math.min(c.z0,z); c.z1 = Math.max(c.z1,z);
    }
    // Preserve the old traversal order for equal distances at a seam.
    for (const k of Array.from(cells.keys()).sort((a,b) => a-b)) {
      const cell = cells.get(k)!;
      for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) for (let c=-1;c<=1;c++) {
        const to = k + a*1048576 + b*1024 + c, list = this.around.get(to);
        if (list) list.push(cell); else this.around.set(to,[cell]);
      }
    }
  }

  // With a larger far limit this also gives the nearest vertex anywhere
  // in the original 3x3x3 search cube used for the spacing under folds.
  nearest(x: number, y: number, z: number, far = this.h*this.h) {
    const { p, h, around } = this, cells = around.get(key(x,y,z,h));
    let best = -1;
    if (cells) for (let k=0;k<cells.length;k++) {
      const c = cells[k];
      const dx = Math.max(c.x0-x,0,x-c.x1);
      const dy = Math.max(c.y0-y,0,y-c.y1);
      const dz = Math.max(c.z0-z,0,z-c.z1);
      if (dx*dx + dy*dy + dz*dz >= far) continue;
      const ids = c.indices;
      for (let t=0;t<ids.length;t++) {
        const j = ids[t];
        const d = (p[j]-x)**2+(p[j+1]-y)**2+(p[j+2]-z)**2;
        if (d < far) { best = j; far = d; }
      }
    }
    this.distance2 = far;
    return best < 0 ? -1 : best/3;
  }
}
