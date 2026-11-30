import * as THREE from "three";

/** One surface for the pane and its painted divisions. Filter the ink over a pixel footprint
 * instead of rasterising separate, subpixel strips on the low-quality phone renderer. */
export function facadeWindowGeometry(width: number, height: number, cross: boolean) {
  const geometry = new THREE.PlaneGeometry(width + 0.14, height + 0.095).translate(0, 0.0175, 0.04);
  const spec: number[] = [];
  for (let i = 0; i < geometry.attributes.position.count; i++) spec.push(width, height, Number(cross), 1);
  geometry.setAttribute("facadeSpec", new THREE.Float32BufferAttribute(spec, 4));
  return geometry;
}

/** All geometry sharing the material needs the same attribute layout before town merging.
 * Zero means ordinary glass (doors, warehouse panes and the airport control tower). */
export function completeFacadeAttributes(material: THREE.Material, geometry: THREE.BufferGeometry) {
  if (material.userData.facadeWindows && !geometry.hasAttribute("facadeSpec")) {
    geometry.setAttribute("facadeSpec", new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 4), 4));
  }
}

export function filterFacadeWindows(material: THREE.Material) {
  if (material.userData.facadeWindows) return material;
  material.userData.facadeWindows = true;
  material.alphaTest = 0.5;
  const original = material.onBeforeCompile;
  material.onBeforeCompile = function (shader, renderer) {
    original.call(this, shader, renderer);
    shader.vertexShader = "attribute vec4 facadeSpec; varying vec4 vFacadeSpec; varying vec2 vFacadeUv;\n" + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvFacadeSpec = facadeSpec; vFacadeUv = uv;");
    shader.fragmentShader = `varying vec4 vFacadeSpec; varying vec2 vFacadeUv;
      float facadeRect(vec2 p, vec2 center, vec2 halfSize, vec2 footprint) {
        vec2 low = max(p - footprint * 0.5, center - halfSize);
        vec2 high = min(p + footprint * 0.5, center + halfSize);
        vec2 coverage = clamp((high - low) / footprint, 0.0, 1.0);
        return coverage.x * coverage.y;
      }\n` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
      float facadeFrame = 0.0;
      if (vFacadeSpec.w > 0.5) {
        vec2 size = vFacadeSpec.xy;
        vec2 p = (vFacadeUv - 0.5) * (size + vec2(0.14, 0.095)) + vec2(0.0, 0.0175);
        vec2 footprint = max(fwidth(p), vec2(0.00001));
        float pane = facadeRect(p, vec2(0.0), size * 0.5, footprint);
        float top = facadeRect(p, vec2(0.0, size.y * 0.5 + 0.02), vec2((size.x + 0.14) * 0.5, 0.045), footprint);
        float sides = max(
          facadeRect(p, vec2(-size.x * 0.5 - 0.02, 0.0), vec2(0.04, (size.y + 0.06) * 0.5), footprint),
          facadeRect(p, vec2( size.x * 0.5 + 0.02, 0.0), vec2(0.04, (size.y + 0.06) * 0.5), footprint));
        facadeFrame = max(top, sides);
        if (vFacadeSpec.z > 0.5) {
          facadeFrame = max(facadeFrame, max(
            facadeRect(p, vec2(0.0), vec2(0.025, size.y * 0.5), footprint),
            facadeRect(p, vec2(0.0, size.y * 0.12), vec2(size.x * 0.5, 0.025), footprint)));
        }
        diffuseColor.a *= max(pane, facadeFrame);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8962694, 0.8549926, 0.7758222), facadeFrame);
      }
    `);
    // The original slant reflection and pane glow stop at the painted frame.
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1.0 - facadeFrame;");
    shader.fragmentShader = shader.fragmentShader.replace("* pow(slant, 2.5) * 0.55;", "* pow(slant, 2.5) * 0.55 * (1.0 - facadeFrame);");
  };
  material.needsUpdate = true;
  return material;
}
