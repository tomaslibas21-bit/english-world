import { DirectionalLight, Vector3 } from "three";

/** Keep the sun's orthographic shadow projection on a fixed grid in light space. */
export class SunShadowAnchor {
  private readonly offset = new Vector3();
  private readonly right = new Vector3();
  private readonly up = new Vector3();
  private readonly target = new Vector3();

  snap(sun: DirectionalLight) {
    const camera = sun.shadow.camera;
    this.offset.subVectors(sun.position, sun.target.position);
    if (this.offset.lengthSq() < 1e-8) return;
    this.right.crossVectors(camera.up, this.offset).normalize();
    this.up.crossVectors(this.offset, this.right).normalize();
    this.target.copy(sun.target.position);
    const texelX = (camera.right - camera.left) / (camera.zoom * sun.shadow.mapSize.x);
    const texelY = (camera.top - camera.bottom) / (camera.zoom * sun.shadow.mapSize.y);
    const x = this.target.dot(this.right), y = this.target.dot(this.up);
    this.target.addScaledVector(this.right, Math.round(x / texelX) * texelX - x);
    this.target.addScaledVector(this.up, Math.round(y / texelY) * texelY - y);
    sun.target.position.copy(this.target);
    sun.position.copy(this.target).add(this.offset);
  }
}
