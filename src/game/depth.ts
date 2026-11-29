import * as THREE from "three";

export type DepthMode = "base" | "near" | "log" | "reversed";

export function depthMode(): DepthMode {
  if (import.meta.env.DEV && typeof window !== "undefined") {
    const value = new URLSearchParams(window.location?.search ?? "").get("depth");
    if (value === "base" || value === "log" || value === "reversed") return value;
  }
  return "near";
}

export function depthRendererOptions(mode: DepthMode): THREE.WebGLRendererParameters {
  if (import.meta.env.DEV && mode === "log") {
    enableLogDepthForCustomShaders();
    return { logarithmicDepthBuffer: true };
  }
  // Three falls back to conventional depth when EXT_clip_control is unavailable.
  return import.meta.env.DEV && mode === "reversed" ? { reversedDepthBuffer: true } : {};
}

let logInstalled = false;
/** Three's built-in materials carry the log-depth chunks already. The DEV experiment also needs
 * our ShaderMaterials (water, signs, particles) to share the same depth encoding. */
function enableLogDepthForCustomShaders() {
  if (logInstalled) return;
  logInstalled = true;
  const original = THREE.ShaderMaterial.prototype.onBeforeCompile;
  THREE.ShaderMaterial.prototype.onBeforeCompile = function (shader, renderer) {
    original.call(this, shader, renderer);
    if (!renderer.capabilities.logarithmicDepthBuffer || (!this.depthTest && !this.depthWrite)) return;
    shader.vertexShader = withLogDepth(shader.vertexShader, "vertex");
    shader.fragmentShader = withLogDepth(shader.fragmentShader, "fragment");
  };
}

function withLogDepth(source: string, stage: "vertex" | "fragment") {
  if (source.includes("#include <logdepthbuf_")) return source;
  const main = /\bvoid\s+main\s*\(\s*(?:void\s*)?\)\s*\{/.exec(source);
  if (!main) return source;
  let end = main.index + main[0].length;
  for (let braces = 1; braces && end < source.length; end++) {
    if (source[end] === "{") braces++;
    if (source[end] === "}") braces--;
  }
  return `#include <logdepthbuf_pars_${stage}>\n${source.slice(0, end - 1)}\n#include <logdepthbuf_${stage}>\n${source.slice(end - 1)}`;
}
