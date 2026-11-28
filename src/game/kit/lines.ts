import { NPCS } from "../../content/npcs";
import { getSituation } from "../../content/situations/catalog";
import type { SentSrc } from "../../content/types";
import { addressInformal, compose } from "../../convo/compose";
import { useStore } from "../../state/store";

export function conversationLine(situation: string, npcId: string, key: string, fallback: Record<string, SentSrc[]> | undefined, learner: boolean) {
  const source = getSituation(situation)?.lines[key]?.[0] ?? fallback?.[key]?.[0];
  if (!source) return null;
  const npc = NPCS[npcId], me = useStore.getState().progress.profile?.gender ?? "f", other = npc?.gender ?? "f";
  return compose(source, {}, {
    look: () => undefined, addressee: learner ? other : me, speaker: learner ? me : other, formal: !npc || !addressInformal(npc),
  });
}

export { learnerTurn, bestAnswer, surfAnswer } from "./learnerTurn";
