import { L } from "./i18n";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { backpackColor } from "../content/backpack";
import { useStore } from "../state/store";
import { Icon } from "./icons";

export function usePackFabric() {
  const top = useStore((s) => s.progress.profile?.look.top);
  return { "--pack-fabric": top ? backpackColor(top) : "#1d3557" } as CSSProperties;
}

export function BackpackTool({ due, picture = false, showName = false }: { due: number; picture?: boolean; showName?: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  const openedHere = useRef(false);
  const panel = useStore((s) => s.hud.panel);
  const fabric = usePackFabric();
  const name = L("Kuprinė");
  useLayoutEffect(() => {
    if (!openedHere.current || panel === "phrasebook") return;
    openedHere.current = false;
    if (!panel) button.current?.focus({ preventScroll: true });
  }, [panel]);
  return <button ref={button} className={(picture ? "lh-tool" : "icon-btn") + " phrasebook-tool"}
    data-pad-tool="phrasebook" title={name} aria-label={due ? L("Kuprinė ({n})", { n: due }) : name}
    style={fabric} onClick={() => {
      openedHere.current = true;
      useStore.getState().setHud({ panel: "phrasebook" });
    }}>
    {showName && <span className="backpack-name">{name}</span>}
    <Icon name="backpack" size={35} strokeWidth={1.3} />{picture && <span>{name}</span>}
    {!!due && <span className="due-badge" aria-hidden>{due}</span>}
  </button>;
}
