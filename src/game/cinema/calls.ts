import { NPCS } from "../../content/npcs";
import { SURF_DIRECTIONS } from "../../content/surf-directions";
import { npcVoice } from "../../content/voices";

const maren = NPCS.maren;
const call = (side: keyof typeof SURF_DIRECTIONS) => {
  const { en, nat } = SURF_DIRECTIONS[side];
  return { text: en, gloss: nat, voice: npcVoice(maren), speed: maren.speed ?? 1 };
};
export const cinemaCalls = { [-1]: call("left"), [1]: call("right") };
