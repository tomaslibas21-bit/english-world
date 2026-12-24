import * as THREE from "three";
import { frame } from "./cut";
import { Nayeli } from "./nayeli";
import { filmRect, type FilmRect } from "./program";
import { bead, Colibri, PuppetBatch } from "./puppets";
import { Scenery, rack, sandal } from "./scenery";
import type { Delivery } from "./speech";
import { Water } from "./water";

const { smoothstep, lerp } = THREE.MathUtils;
const blue = new THREE.Color("#162f43");

export class WaveFilm {
  readonly coach = new Nayeli();
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(12, 4/3, .1, 24);
  private set = new Scenery();
  private boards = rack();
  private shoe = sandal();
  private sea = new Water();
  private cast = new PuppetBatch();
  readonly bird = new Colibri(this.cast);
  readonly bead = bead(this.cast);
  private clear = new THREE.Color();
  private viewport = new THREE.Vector4();
  private scissor = new THREE.Vector4();

  constructor() {
    this.cast.finish();
    const sun = new THREE.DirectionalLight("#fff1da", 1.65);
    sun.position.set(-4,7,5);
    this.scene.add(new THREE.HemisphereLight("#fffbf0","#e5bcb4",1.77), sun, this.coach.actor.root,
      this.cast.mesh, this.sea.mesh, this.boards, this.shoe);
  }

  pose(t: number, aspect: number, delivery?: Delivery) {
    const { n,b,w,place,drop,dropX,dropY,stretch,shoe,onTie,onNose,pan,zoom } = frame(t, aspect, delivery);
    this.camera.aspect = aspect;
    this.camera.zoom = zoom;
    this.camera.position.set(pan, .5, .5 / Math.tan(Math.PI/30));
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.scene.background = place === "house" ? blue : this.set.paint(place,aspect);
    this.boards.visible = t>=5.5 && t<12.5;
    this.boards.position.set(((t<7?.195:t<9?.957:.059)-.5)*aspect, t<9?0:-.07,-.29);
    this.boards.scale.setScalar(t<7?.94:t<9?1.12:1.55);
    this.shoe.visible = shoe>0;
    this.shoe.position.set((shoe-1)*1.62, .46+(1-shoe)*.72, .09+(1-shoe)*.56);
    this.shoe.scale.set(.92*aspect,1,1);
    this.shoe.rotation.set(.43*(1-shoe),-.32*(1-shoe),.16+.44*(1-shoe));
    this.coach.pose(n,aspect,delivery);
    const { nose,tie } = this.coach;
    const d = this.bead.position;
    d.set((dropX-.5)*aspect,dropY,.25);
    if (onTie) {
      // The crest of the braid becomes a second, highly unreliable board.
      b.x=.5+(tie.x+.08)/aspect;
      b.y=tie.y+.039;
      b.y += b.lift*b.size;
      b.lift=0;
      const fall = smoothstep(t,50.43,51.57);
      d.set(tie.x, tie.y-.092-1.42*fall, .21);
    } else if(onNose) {
      const tag = t>75;
      const arc = tag ? smoothstep(t,78.49,78.96) : smoothstep(t,64,64.71);
      const bounce = .042*Math.sin(32*(t-64.7))*(1-smoothstep(t,64.71,65.11));
      const off = smoothstep(t,69.64,70.08)*(tag?0:1);
      const x = (b.x-.5)*aspect + (tag?-.196:.14);
      d.set(lerp(x,nose.x,arc)-.38*off, lerp(b.y+.093,nose.y+.021,arc)+.84*arc*(1-arc)+.61*off + (arc===1?bounce:0),
        lerp(.24,nose.z+.052,arc));
    }
    this.bead.scale.set(drop,drop*stretch,drop);
    this.sea.pose(t,aspect,w,b);
    this.bird.pose(b,t,aspect);
    this.cast.mesh.visible = b.size>0 || drop>0;
    if (this.cast.mesh.visible) this.cast.update();
  }
  draw(renderer: THREE.WebGLRenderer, w: number, h: number, rect = filmRect(w, h), alone = false) {
    const { width, height, left: x, bottom: y } = rect;
    renderer.getClearColor(this.clear);
    const alpha = renderer.getClearAlpha();
    renderer.getViewport(this.viewport);
    renderer.getScissor(this.scissor);
    const scissorTest = renderer.getScissorTest();
    renderer.setClearColor(0x141525, 1);
    renderer.setScissorTest(false);
    if (!alone) renderer.clear();
    renderer.setViewport(x, y, width, height);
    renderer.setScissor(x, y, width, height); renderer.setScissorTest(true);
    try { renderer.render(this.scene, this.camera); }
    finally {
      renderer.setScissor(this.scissor); renderer.setScissorTest(scissorTest);
      renderer.setViewport(this.viewport);
      renderer.setClearColor(this.clear, alpha);
    }
  }

  dispose() {
    this.coach.actor.dispose();
    this.set.dispose();
    this.sea.dispose();
    this.cast.dispose();
    for (const mesh of [this.boards, this.shoe]) { mesh.geometry.dispose(); mesh.material.dispose(); }
    this.scene.clear();
  }
}
