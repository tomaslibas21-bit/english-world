import { Vector3, type Object3D } from "three";
import { bindTalkRoom, type TalkRoomAnchors, type TalkReferent } from "@/game/world/talkNatural";
import { PEPE, RUINS } from "@/game/world/mexican";
import { THEME } from "@/game/world/theme";

export function ruinsTalkReferent(sit: string | null): TalkReferent | undefined {
  const ruins = THEME.ruins;
  if (!ruins?.walk) return;
  const { stairs, easel, rock } = RUINS;
  const at = (x: number, y: number, z: number) => new Vector3(ruins.x + x, y, ruins.z + z);
  switch (sit) {
    case "x06-custodio":
      return { lines: ["climb", "up"], kind: "point", prop: "stairs", point: at(0, stairs.rise / stairs.treads + 0.02,
        stairs.foot - (stairs.foot - stairs.top) / stairs.treads / 2),
        frame: [at(-stairs.half, 0.15, stairs.foot + 0.18), at(stairs.half, 0.9, stairs.foot - 0.85)] };
    case "x07-pintora": {
      const paintAt = (u: number, v: number) => at(easel.x + u, v * Math.cos(0.12) - 0.028 * Math.sin(0.12),
        easel.z + 0.212 + v * Math.sin(0.12) + 0.028 * Math.cos(0.12));
      const samples = [1.04, 1.24, 1.47].flatMap((v) => [-0.31, 0, 0.31].map((u) => paintAt(u, v)));
      return { lines: ["greet"], kind: "brush", prop: "canvas", point: paintAt(0, 1.23).add(new Vector3(0, 0, 0.055)),
        frame: [paintAt(-0.35, 0.99), paintAt(0.35, 1.51)],
        silhouette: { samples, normal: new Vector3(0, -Math.sin(0.12), Math.cos(0.12)), minSpan: 38, depth: 0.012 } };
    }
    case "x08-rosario": {
      const profile = (u: number, y: number) => at(rock.x + PEPE.x + u * PEPE.scale * Math.cos(PEPE.yaw),
        PEPE.y + y * PEPE.scale, rock.z + u * PEPE.scale * Math.sin(PEPE.yaw));
      const samples = [[-0.77, 0.06], [-0.61, 0.06], [-0.44, 0.06], [-0.25, 0.07],
        [-0.12, 0.08], [0.02, 0.08], [0.16, 0.09], [0.24, 0.13], [0.35, 0.16]].map(([u, y]) => profile(u, y));
      return { lines: ["is_iguana"], kind: "look", prop: "stone", point: profile(0, 0.08),
        frame: samples, silhouette: { samples, minSpan: 24, depth: 0.12 } };
    }
  }
}

export function talkRoomAnchors(zone: string, room: Object3D): TalkRoomAnchors {
  if (zone === "sunny-cup") return bindTalkRoom(room, { menu: [-3.6, 2.75, -5.8] }, [-2, 1.08, -3.2, 7.12, 1.22]);
  if (zone === "station") return bindTalkRoom(room, { machine: [-1.55, 1.30, -8.37] }, [-6, 1.08, -6, 6.12, 1.22]);
  if (zone === "gas-station") return bindTalkRoom(room, {}, [-3, 1.08, -2.8, 4.12, 1.12]);
  return bindTalkRoom(room, {}, undefined, zone === "visitor-center");
}
