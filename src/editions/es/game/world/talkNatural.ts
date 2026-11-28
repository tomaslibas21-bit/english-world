import { Vector3, type Object3D } from "three";
import { bindTalkRoom, type TalkRoomAnchors, type TalkReferent } from "@/game/world/talkNatural";
import { RUINS } from "@/game/world/mexican";
import { THEME } from "@/game/world/theme";

export function ruinsTalkReferent(sit: string | null): TalkReferent | undefined {
  const ruins = THEME.ruins;
  if (!ruins?.walk) return;
  const { stairs, easel, rock } = RUINS;
  const at = (x: number, y: number, z: number) => new Vector3(ruins.x + x, y, ruins.z + z);
  switch (sit) {
    case "x06-custodio":
      return { lines: ["climb", "up"], kind: "point", prop: "stairs", point: at(0, 0.38, stairs.foot + 0.18),
        frame: [at(-stairs.half, 0.15, stairs.foot + 0.18), at(stairs.half, 0.9, stairs.foot - 0.85)] };
    case "x07-pintora":
      return { lines: ["greet"], kind: "brush", prop: "canvas", point: at(easel.x, 1.24, easel.z + 0.38),
        frame: [at(easel.x - 0.39, 0.94, easel.z + 0.34), at(easel.x + 0.39, 1.56, easel.z + 0.41)] };
    case "x08-rosario":
      return { lines: ["is_iguana"], kind: "look", prop: "stone", point: at(rock.x + 0.05, 0.74, rock.z),
        frame: [at(rock.x - 0.58, 0.38, rock.z), at(rock.x + 0.6, 0.67, rock.z)] };
  }
}

export function talkRoomAnchors(zone: string, room: Object3D): TalkRoomAnchors {
  if (zone === "sunny-cup") return bindTalkRoom(room, { menu: [-3.6, 2.75, -5.8] }, [-2, 1.08, -3.2, 7.12, 1.22]);
  if (zone === "station") return bindTalkRoom(room, { machine: [-1.55, 1.30, -8.37] }, [-6, 1.08, -6, 6.12, 1.22]);
  if (zone === "gas-station") return bindTalkRoom(room, {}, [-3, 1.08, -2.8, 4.12, 1.12]);
  return bindTalkRoom(room, {}, undefined, zone === "visitor-center");
}
