// Paint a half panorama in the same projection as the photographs. The glass still gives parallax as we walk.
// Use the sea flag for a view across the moorings. All the other windows overlook the autumn street.
import { CanvasTexture } from "three";
import { loose } from "@/game/real/squeeze";
import type { RoomSpec, Side } from "@/game/real/rooms/set";
import { outside } from "./in-coast";
import "./in-surfaces";

export function harborView(spec: RoomSpec, side: Side, pc: boolean) {
  const c=document.createElement("canvas");
  c.width=pc ? 1920 : 1024; c.height=pc ? 1408 : 752;
  const seed=Array.from(spec.id+side).reduce((a,b)=>(a*31+b.charCodeAt(0))%65521, 17);
  outside(c.getContext("2d")!,c.width,c.height,seed,!!spec.sea?.[side]);
  const t=new CanvasTexture(c); loose(2,t); return t;
}
