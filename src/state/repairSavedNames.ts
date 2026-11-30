import { loadSituation } from "../content/situations/catalog";
import { useCards } from "./cards";
import { repairSavedPhraseNames } from "./progress";
import { useStore } from "./store";

/** Load only the situations referenced by saved text, one at a time. Re-read the stores
 * after each load so a review or a new phrase earned meanwhile keeps its latest state. */
export async function repairSavedNames() {
  const ids = new Set([
    ...Object.values(useStore.getState().progress.phrases).map((phrase) => phrase.sitId),
    ...useCards.getState().cards.map((card) => card.situationId),
  ]);
  for (const id of ids) {
    const sit = await loadSituation(id).catch(() => null);
    if (!sit) continue;
    const { progress, updateProgress } = useStore.getState();
    const phrases = repairSavedPhraseNames(progress.phrases, sit);
    if (phrases !== progress.phrases) updateProgress((p) => { p.phrases = phrases; });
    useCards.getState().repairNames(sit);
  }
}
