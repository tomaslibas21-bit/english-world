// The marimba's name sits between the painted flowers on the instrument sheet.
// Use the existing canvas before upload, so the lettering stays with the instrument.
import { instrument } from "@/game/real/band";
import type { Tier } from "@/game/real/materials";
import type { MeshStandardMaterial } from "three";

const lettered=new WeakSet<HTMLCanvasElement>();
export function bandName(tier:Tier) {
  const panel=instrument("marimba",tier).material as MeshStandardMaterial;
  const canvas=panel.map?.image as HTMLCanvasElement|undefined;
  if(!canvas?.getContext || !canvas.width || lettered.has(canvas)) return;
  const g=canvas.getContext("2d");
  if(!g) return;
  g.save();
  const scale=canvas.width/1024;
  g.setTransform(scale,0,0,scale,0,0);
  g.fillStyle="#193c37";
  g.fillRect(308,887,408,114);
  g.strokeStyle="#d6b162"; g.lineWidth=3;
  g.strokeRect(316,895,392,98);
  for(const x of [330,694]) {
    g.fillStyle="#d6b162";
    g.beginPath(); g.arc(x,944,5,0,Math.PI*2); g.fill();
  }
  g.textAlign="center"; g.textBaseline="middle";
  g.fillStyle="#fff0cc"; g.font="bold italic 65px Georgia, serif";
  g.fillText("Harbor Trio",512,948,330);
  g.restore();
  lettered.add(canvas);
}
