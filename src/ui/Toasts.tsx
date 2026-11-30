import { memo, type ReactNode } from "react";
import { KEEPER_SIT } from "../content/situations/catalog";
import { useStore, usesTownNotes, type Toast } from "../state/store";
import { STREET_WORDS } from "../game/street/words";
import { useSurf } from "../game/surf/store";
import { townNote } from "../state/townNotes";
import { SitIcon } from "./SitIcon";
import { Icon, Stars, splitLead, withIcons, type IconName } from "./icons";
import { resolvePhrase } from "./kit/phraseLine";
import { PhraseSave } from "./kit/PhraseSave";
import { PassingLinePin, PassingLineTap, usePassingLine } from "./PassingLineTap";

/** A toast from the UI can name its own icon (game toasts put an emoji at the start of the title). */
export type ToastInput = Omit<Toast, "id"> & { icon?: IconName };
export function showToast(t: ToastInput) { useStore.getState().toast(t); }

const KIND_ICON: Record<Toast["kind"], IconName> = { tip: "bulb", stamp: "medal", success: "checkCircle", info: "info" };

export function Toasts({ placement = "root" }: { placement?: "root" | "conversation" }) {
  // The surf picker and lesson can change screens without changing the main store.
  useSurf((s) => s.active || s.picking);
  const toasts = useStore((s) => usesTownNotes(s) ? null : s.toasts);
  const modeMenu = useStore((s) => s.hud.modeScreen?.kind === "menu");
  const inConversation = useStore((s) => s.conv.active && !s.hud.panel);
  const visitingKeeper = useStore((s) => s.conv.active && s.conv.sitId === KEEPER_SIT);
  // the end card says the same as this conversation's own stamp ("Užduotis įvykdyta!", the stars): a short screen
  // hides the stamp under it (styles.css), so the closing reply keeps its room in the transcript
  const endedSit = useStore((s) => s.conv.active && s.conv.phase === "ended" ? s.conv.sitId : null);
  if (inConversation !== (placement === "conversation")) return null;
  const visible = toasts?.filter((t) => (!modeMenu || t.rideHint) && (!visitingKeeper || t.source !== "keeper-greeting"));
  return <ToastList toasts={visible ?? []} inConversation={inConversation} endedSit={endedSit} />;
}

export function useTownToast() {
  const picking = useSurf((s) => s.picking);
  const toast = useStore((s) => usesTownNotes(s) && townNote(s.hud) === "toast" && s.townToasts[0]?.startedAt != null ? s.townToasts[0].toast : null);
  return picking ? null : toast;
}

export function TownToast({ toast }: { toast: Toast | null }) {
  return <ToastList toasts={toast ? [toast] : []} town />;
}

/** A spoken town line keeps its own save, as the chatter bubbles and the conversations do. */
const SpokenToastSave = memo(function SpokenToastSave({ phrase }: { phrase: NonNullable<Toast["phrase"]> }) {
  const sentence = resolvePhrase({ targetText: phrase.en, helperText: phrase.lt });
  return sentence && <PhraseSave sentence={sentence} situationId="street" sourceLabel={STREET_WORDS.overheard} />;
});

function SpokenToastText({ toast, children }: { toast: Toast; children: ReactNode }) {
  const passing = usePassingLine(toast.passing!);
  return <div className="t-text passing-toast-text">
    {children}
    {passing.translated && toast.phrase && toast.body !== toast.phrase.lt && <p lang="lt">{toast.phrase.lt}</p>}
    <PassingLineTap line={passing} className="passing-toast-tap" />
  </div>;
}

function ToastList({ toasts, town, inConversation, endedSit }: { toasts: Toast[]; town?: boolean; inConversation?: boolean; endedSit?: string | null }) {
  const dismiss = useStore((s) => s.dismissToast);
  return (
    <div className={"toasts" + (town ? " town-toasts" : "")} aria-live="polite" tabIndex={inConversation && toasts.length > 0 ? 0 : undefined}>
      {toasts.map((t) => {
        const lead = splitLead(t.title);
        const icon = (t as ToastInput).icon ?? lead.icon ?? KIND_ICON[t.kind] ?? "info";
        const text = <>
          <b lang={t.phrase ? "en" : undefined}>{t.passing && <PassingLinePin line={t.passing} />}{lead.stars > 0 && <Stars n={lead.stars} of={lead.stars} size={17} label={`${lead.stars} iš 3`} />}{withIcons(lead.rest)}</b>
          {t.body && <p lang={t.phrase ? "lt" : undefined}>{withIcons(t.body)}</p>}
          {t.better && <div className="better">{t.better}</div>}
        </>;
        return (
          <div key={t.id} className={"toast " + t.kind + (endedSit && t.kind === "stamp" && t.sitId === endedSit ? " end-card-stamp" : "")} data-ride-hint={t.rideHint}>
            {t.sitId
              ? <SitIcon id={t.sitId} size="1.25em" className="t-situation" />
              : <span className="t-icon"><Icon name={icon} size={22} /></span>}
            {t.passing ? <SpokenToastText toast={t}>{text}</SpokenToastText> : <div className="t-text">{text}</div>}
            {t.phrase && <SpokenToastSave phrase={t.phrase} />}
            <button className="x" onClick={() => dismiss(t.id)} aria-label="Uždaryti"><Icon name="close" size={18} /></button>
          </div>
        );
      })}
    </div>
  );
}
