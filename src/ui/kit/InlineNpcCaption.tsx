import { useNpcCaption, type CaptionLine } from "../../game/kit/npcCaption";
import { NpcCaption } from "./NpcCaption";

/** Keeps the caption in a mode's speech slot while that slot is open. The fixed layer covers transitions. */
export function InlineNpcCaption({ line, hint, bodyClass }: { line: CaptionLine; hint?: string; bodyClass?: string }) {
  const active = useNpcCaption((state) => {
    const current = state.caption;
    return current?.line.key === line.key && current.line.situationId === line.situationId &&
      current.line.sentence.en === line.sentence.en ? current : null;
  });
  return <div className="inline-npc-caption" data-inline-caption={active?.id}>
    <NpcCaption key={line.key} line={active?.line ?? line} hint={hint} bodyClass={bodyClass} />
  </div>;
}
