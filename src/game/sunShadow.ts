import { DirectionalLight, ShaderChunk, Vector3 } from "three";

let filterInstalled = false;
/** Keep the five hardware-PCF taps stable and fade the moving edge of the finite sun map.
 * No extra samples, materials or passes; the existing shadow radius and bias stay intact. */
export function installStableSunShadowFilter() {
  if (filterInstalled) return;
  const source = ShaderChunk.shadowmap_pars_fragment;
  const start = source.indexOf("float getShadow( sampler2DShadow");
  const end = source.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )", start);
  const noise = "float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;";
  if (start < 0 || end < 0 || !source.slice(start, end).includes(noise)) return;
  const filtered = source.slice(start, end).replace(noise, "float phi = 0.0;")
    .replace("return mix( 1.0, shadow, shadowIntensity );", `
      vec2 border = min(shadowCoord.xy, 1.0 - shadowCoord.xy);
      float coverage = smoothstep(0.0, 0.04, min(border.x, border.y));
      return mix(1.0, shadow, shadowIntensity * coverage);`);
  ShaderChunk.shadowmap_pars_fragment = source.slice(0, start) + filtered + source.slice(end);
  filterInstalled = true;
}

/** Keep the sun's orthographic shadow projection on a fixed grid in light space. */
export class SunShadowAnchor {
  private readonly offset = new Vector3();
  private readonly stableOffset = new Vector3();
  private hasOffset = false;
  private readonly forward = new Vector3();
  private readonly right = new Vector3();
  private readonly up = new Vector3();
  private readonly target = new Vector3();

  snap(sun: DirectionalLight) {
    const camera = sun.shadow.camera;
    this.offset.subVectors(sun.position, sun.target.position);
    if (this.offset.lengthSq() < 1e-8) return;
    // Player + offset - player can change the final bits of the light direction.
    if (!this.hasOffset || this.offset.distanceToSquared(this.stableOffset) > 1e-12) {
      this.stableOffset.copy(this.offset);
      this.hasOffset = true;
    }
    this.offset.copy(this.stableOffset);
    this.forward.copy(this.offset).normalize();
    this.right.crossVectors(camera.up, this.offset).normalize();
    this.up.crossVectors(this.offset, this.right).normalize();
    this.target.copy(sun.target.position);
    const texelX = (camera.right - camera.left) / (camera.zoom * sun.shadow.mapSize.x);
    const texelY = (camera.top - camera.bottom) / (camera.zoom * sun.shadow.mapSize.y);
    const x = this.target.dot(this.right), y = this.target.dot(this.up);
    this.target.addScaledVector(this.right, Math.round(x / texelX) * texelX - x);
    this.target.addScaledVector(this.up, Math.round(y / texelY) * texelY - y);
    // XY snapping alone leaves the shadow depth origin moving continuously. Keep the depth
    // phase fixed too, in coarse, binary subdivisions of the same orthographic depth span.
    const depthStep = (camera.far - camera.near) / 256;
    const z = this.target.dot(this.forward);
    this.target.addScaledVector(this.forward, Math.round(z / depthStep) * depthStep - z);
    sun.target.position.copy(this.target);
    sun.position.copy(this.target).add(this.offset);
  }
}
