import type { Sentence } from "../../convo/compose";
import { POOL_LINES } from "../../content/pool-lines";
import { POOL_SITUATION } from "../world/pool";
import { conversationLine } from "../kit/lines";
import { plainCaptionSentence, showNpcCaption, type CaptionLine } from "../kit/npcCaption";
import { poolCallGloss, poolCalls, type PoolCall } from "./calls";

export function poolCallCaption(name: PoolCall): CaptionLine {
  const call = poolCalls[name];
  return {
    key: `pool_${name}`, situationId: POOL_SITUATION, speakerId: call.speaker,
    // Context-bound calls show no stand-alone gloss, as in the other fast games.
    sentence: plainCaptionSentence(call.text, poolCallGloss(name) ?? ""),
  };
}

export function captionPoolVoice(key: string, speakerId: string, seconds: number, call?: PoolCall, queued?: Sentence) {
  if (call) return showNpcCaption(poolCallCaption(call), seconds);
  const sentence = queued ?? conversationLine(POOL_SITUATION, speakerId, key, POOL_LINES, false);
  if (sentence) return showNpcCaption({ key, sentence, situationId: POOL_SITUATION, speakerId }, seconds);
}
