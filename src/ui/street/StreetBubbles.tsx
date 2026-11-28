import { useLayoutEffect, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { game } from "../../game/gameRef";
import { useStreet } from "../../game/street/StreetLife";
import { STREET_WORDS } from "../../game/street/words";
import { NpcCaption } from "../kit/NpcCaption";
import { createChatterLayout } from "./chatterLayout";
import "./street.css";

export default function StreetBubbles() {
  const [key, id, line, translate, passing] = useStreet(useShallow(({ bubble }) =>
    [bubble?.key, bubble?.id, bubble?.line, bubble?.translate, bubble?.passing] as const));
  const bubbleRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const group = bubbleRef.current, hud = group?.parentElement;
    if (!group || !hud) return;
    return game?.watchNametagLayout?.((layer) => createChatterLayout(group, hud, layer, () => {
      const bubble = useStreet.getState().bubble;
      return bubble && bubble.key === key ? bubble.anchor : null;
    }));
  }, [key]);

  return line && passing ? <NpcCaption key={key} bubbleRef={bubbleRef} className="street-bubble" chatter={id}
    line={{ ...line, situationId: "street", sourceLabel: STREET_WORDS.overheard }}
    passing={{ line: passing, onTap: translate, onDismiss: () => translate?.(), tool: "street-bubble" }} /> : null;
}
