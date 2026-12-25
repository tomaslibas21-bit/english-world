// The portraits are stored as square roots of linear reflectance. Convert contrast
// at two physical scales to slope and cavity, once at construction. The roughness
// field is in colour.a so this costs no additional fetches while moving.
import * as THREE from "three";
import { still } from "./squeeze";
import type { Sheets } from "./hero-skin";

export function portraitSheets(renderer: THREE.WebGLRenderer, source: THREE.Texture, man: boolean): Sheets {
  const { width, height } = source.image as HTMLImageElement;
  const target = new THREE.WebGLRenderTarget(width, height, {
    count: 2, depthBuffer: false, generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4,
  });
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    uniforms: { scan: { value: source }, male: { value: Number(man) } },
    vertexShader: `out vec2 st;
      void main(){ st = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `
      in vec2 st;
      uniform sampler2D scan;
      uniform float male;
      layout(location=0) out vec4 paint;
      layout(location=1) out vec4 relief;

      float density(vec3 c) { return log(max(.003, dot(c*c, vec3(.24,.62,.14)))); }
      float sampleAt(vec2 uv, float level) { return density(textureLod(scan, uv, level).rgb); }
      float heightAt(vec2 uv) {
        float a = sampleAt(uv, 0.), b = sampleAt(uv, 1.9), c = sampleAt(uv, 3.8);
        // A freckle is pigment. Only the finer part of the signal displaces skin.
        return clamp(a-b,-.24,.21)*.22 + clamp(b-c,-.32,.23)*.10;
      }
      float spot(vec2 p, vec2 c, vec2 r) { vec2 t = (p-c)/r; return exp(-dot(t,t)); }
      void main(){
        vec2 dotSize = 1./vec2(textureSize(scan,0));
        vec3 c = textureLod(scan, st, 0.).rgb;
        float fine = density(c) - sampleAt(st, 2.2);
        float lines = sampleAt(st, 1.4) - sampleAt(st, 3.8);
        vec2 p = vec2(abs(st.x-.5)*360., st.y*268.-170.);
        float nose = spot(p, vec2(0.,-33.-6.*male), vec2(14.,21.));
        float forehead = spot(p, vec2(0.,42.), vec2(45.,26.));
        float cheeks = spot(p, vec2(44.,-24.), vec2(21.,15.));
        float lips = spot(p, vec2(0.,-70.-7.*male), vec2(22.,9.)) * smoothstep(1.50,1.92,c.r/max(.01,c.g));
        float hair = 1.-smoothstep(.20,.52,c.r);
        float roughness = .545 - .158*nose - .104*forehead - .067*cheeks - .18*lips;
        roughness += .025*male - .32*fine - .16*lines;
        paint = vec4(c, mix(clamp(roughness,.29,.72), .81, hair));
        vec2 d = vec2(heightAt(st+vec2(dotSize.x,0.))-heightAt(st-vec2(dotSize.x,0.)),
                      heightAt(st+vec2(0.,dotSize.y))-heightAt(st-vec2(0.,dotSize.y)));
        d /= 2.*dotSize*vec2(360.,268.);
        relief = vec4(.5+.5*normalize(vec3(-d,1.)).xy,clamp(.5+.90*fine+.42*lines,0.,1.),1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(mesh, new THREE.OrthographicCamera());
  renderer.setRenderTarget(previous);
  mesh.geometry.dispose();
  mat.dispose();
  const [colour, normal] = target.textures;
  still(colour, normal);
  return { colour, normal, player: man ? "man" : "woman", dispose: () => target.dispose() };
}
