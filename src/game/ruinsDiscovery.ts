import { Vector3, type PerspectiveCamera } from "three";

const HOLD_SECONDS = 0.5;
const RANGE = 2;
const FACING = Math.cos(35 * Math.PI / 180);

/** Optional, once per visit after Rosario has pointed out the stone. */
export class PepeDiscovery {
  private held = 0;
  private pending = false;
  private readonly projected = new Vector3();
  private readonly eye = new Vector3();

  constructor(readonly point: Vector3) {}

  get waiting() { return this.pending; }

  arm() {
    this.held = 0;
    this.pending = true;
  }

  update(dt: number, player: Vector3, heading: number, camera: PerspectiveCamera, onLawn: boolean,
    clear: (eye: Vector3, point: Vector3) => boolean) {
    if (!this.pending) return false;
    const dx = this.point.x - player.x, dz = this.point.z - player.z;
    const distance = Math.hypot(dx, dz);
    if (!onLawn || distance > RANGE || dx * Math.sin(heading) + dz * Math.cos(heading) < distance * FACING) {
      this.held = 0;
      return false;
    }
    this.eye.copy(player).y += 1.4;
    camera.updateMatrixWorld();
    this.projected.copy(this.point).project(camera);
    const { x, y, z } = this.projected;
    if (Math.abs(x) > 0.9 || Math.abs(y) > 0.9 || Math.abs(z) >= 1 || !clear(this.eye, this.point) || !clear(camera.position, this.point)) {
      this.held = 0;
      return false;
    }
    this.held += dt;
    if (this.held + 1e-8 < HOLD_SECONDS) return false;
    this.pending = false;
    return true;
  }
}
