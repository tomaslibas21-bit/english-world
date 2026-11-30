import { compose } from "../../convo/compose";
import { NPCS } from "../../content/npcs";
import { SURF_DIRECTIONS } from "../../content/surf-directions";
import { npcVoice } from "../../content/voices";

const maren = NPCS.maren;
const call = (side: keyof typeof SURF_DIRECTIONS) => {
  const sentence = compose(SURF_DIRECTIONS[side], {}, { look: () => undefined });
  return { key: `sg_${side}_short`, sentence, text: sentence.say, voice: npcVoice(maren), speed: maren.speed ?? 1 };
};
export const cinemaCalls = { [-1]: call("left"), [1]: call("right") };
