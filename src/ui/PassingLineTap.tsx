import { useSyncExternalStore, type ReactNode, type Ref } from "react";
import { L } from "./i18n";
import type { PassingLine } from "../game/life/passingLine";
import { Icon } from "./icons";
import "./passingLine.css";

export function usePassingLine(line: PassingLine) {
  useSyncExternalStore(line.subscribe, line.snapshot, line.snapshot);
  return line;
}

/** Decorative marker beside the first row of a pinned line. */
export function PassingLinePin({ line }: { line: PassingLine }) {
  usePassingLine(line);
  return line.pinned && !line.dismissed ? <Icon name="pushpin" size={15} className="passing-line-pin" /> : null;
}

/** Shared text/overlay button. PhraseSave and close controls remain sibling actions. */
export function PassingLineTap({ line, className, children, onTap, tool, labelledBy, expanded, buttonRef }: {
  line: PassingLine; className: string; children?: ReactNode; onTap?(action: "pin" | "dismiss"): void; tool?: string; labelledBy?: string; expanded?: boolean; buttonRef?: Ref<HTMLButtonElement>;
}) {
  usePassingLine(line);
  return <button ref={buttonRef} type="button" className={className} data-pad-aux data-pad-tool={tool} data-passing-body
    data-passing-pinned={line.pinned || undefined}
    aria-labelledby={labelledBy} aria-label={children || labelledBy ? undefined : line.pinned ? L("Uždaryti") : L("Vertimas")} aria-expanded={expanded ?? line.translated}
    onMouseDown={(event) => event.preventDefault()}
    onClick={() => { const action = line.tap(); onTap?.(action); }}>
    {children}
  </button>;
}

/** A separate action beside the body and save, with a full touch target around the small icon. */
export function PassingLineClose({ line, onDismiss }: { line: PassingLine; onDismiss(): void }) {
  usePassingLine(line);
  if (!line.pinned || line.dismissed) return null;
  return <button type="button" className="passing-line-close" data-passing-close data-pad-aux
    aria-label={L("Uždaryti")} title={L("Uždaryti")} onClick={(event) => {
      event.stopPropagation();
      line.dismiss();
      onDismiss();
    }}>
    <Icon name="close" size={16} />
  </button>;
}
