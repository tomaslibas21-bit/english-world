import { memo, useLayoutEffect, useRef, type ReactNode } from "react";
import { useStore, usesTownNotes, type Toast } from "../state/store";
import { STREET_WORDS } from "../game/street/words";
import { useSurf } from "../game/surf/store";
import { SitIcon } from "./SitIcon";
import { Icon, Stars, splitLead, withIcons, type IconName } from "./icons";
import { HL, L, TL } from "./i18n";
import { resolvePhrase } from "./kit/phraseLine";
import { PhraseSave } from "./kit/PhraseSave";
import { ipaForSentence } from "../convo/ipa";
import { CaptionToggles } from "./kit/NpcCaption";
import { PassingLineTap, usePassingLine } from "./PassingLineTap";

/** A toast from the UI can name its own icon (game toasts put an emoji at the start of the title). */
export type ToastInput = Omit<Toast, "id"> & { icon?: IconName };
export function showToast(t: ToastInput) { useStore.getState().toast(t); }

const KIND_ICON: Record<Toast["kind"], IconName> = { tip: "bulb", stamp: "medal", success: "checkCircle", info: "info" };

export function Toasts({ placement = "root", phone, panelsMounted }: { placement?: "root" | "conversation"; phone?: boolean; panelsMounted?: boolean }) {
  // The surf picker and lesson can change screens without changing the main store.
  useSurf((s) => s.active || s.picking);
  const toasts = useStore((s) => !phone && ((panelsMounted && s.hud.panel === "phone") || usesTownNotes(s)) ? null : s.toasts);
  const modeMenu = useStore((s) => s.hud.modeScreen?.kind === "menu");
  const inConversation = useStore((s) => s.screen === "play" && s.conv.active && !s.hud.panel && !s.hud.glyph);
  if (!toasts || (!phone && inConversation !== (placement === "conversation"))) return null;
  return <ToastList toasts={modeMenu ? toasts.filter((toast) => toast.rideHint) : toasts} placement={phone ? "phone" : placement} />;
}

export function useTownToast(visible: boolean) {
  return useStore((s) => {
    const first = s.townToasts[0];
    return visible && first?.startedAt != null ? first.toast : null;
  });
}

export function TownToast({ toast }: { toast: Toast | null }) {
  return <ToastList toasts={toast ? [toast] : []} placement="town" />;
}

const SpokenToastSave = memo(function SpokenToastSave({ phrase }: { phrase: NonNullable<Toast["phrase"]> }) {
  const sentence = resolvePhrase({ targetText: phrase.en, helperText: phrase.lt });
  return sentence && <PhraseSave sentence={sentence} situationId="street" sourceLabel={STREET_WORDS.overheard} />;
});

function SpokenToastText({ toast, title, children }: { toast: Toast; title: ReactNode; children: ReactNode }) {
  const passing = usePassingLine(toast.passing!);
  const lt = useStore((s) => s.settings.lt);
  const ipa = useStore((s) => s.settings.townIpa);
  const phrase = toast.phrase;
  const translation = !!phrase?.lt && (lt || passing.translated);
  const sounds = ipa && phrase ? ipaForSentence([phrase.en], phrase.en)[0] : "";
  return <>
    <div className="t-text passing-toast-text">
      {title}
      {sounds && <p className="ipa">{sounds}</p>}
      {translation && <p className="street-tr" lang={HL}>{phrase.lt}</p>}
      {children}
      <PassingLineTap line={passing} className="passing-toast-tap" expanded={translation} />
    </div>
    {phrase && <CaptionToggles lt={lt} ipa={ipa} onTranslation={() => { if (lt) passing.hideTranslation(); }} />}
  </>;
}

function ToastList({ toasts, placement }: { toasts: Toast[]; placement: "root" | "conversation" | "phone" | "town" }) {
  const dismiss = useStore((s) => s.dismissToast);
  const inConversation = placement === "conversation";
  const endedSit = useStore((s) => inConversation && s.conv.phase === "ended" ? s.conv.sitId : null);
  const outletRef = useRef<HTMLDivElement>(null);
  const latestId = inConversation ? toasts.at(-1)?.id : undefined;
  const previousLatest = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const outlet = outletRef.current;
    if (!outlet) return;
    const notices = Array.from(outlet.children) as HTMLElement[];
    const measure = (showLatest: boolean) => {
      const visible = notices.filter((notice) => notice.offsetHeight > 0);
      const top = outlet.getBoundingClientRect().top;
      const active = document.activeElement;
      const target = visible.find((notice) => notice.contains(active)) ??
        (showLatest && !outlet.contains(active) ? visible.at(-1)
          : visible.find((notice) => notice.getBoundingClientRect().bottom > top + 1));

      // Measure the natural notices before giving each page the same height.
      outlet.style.removeProperty("--toast-page-height");
      outlet.removeAttribute("data-paged");
      const heights = visible.map((notice) => notice.getBoundingClientRect().height);
      const limit = parseFloat(getComputedStyle(outlet).maxHeight);
      if (heights.reduce((height, notice) => height + notice, 0) <= limit || !heights.length) return;

      outlet.style.setProperty("--toast-page-height", `${Math.ceil(Math.max(...heights))}px`);
      outlet.setAttribute("data-paged", "");
      if (target) outlet.scrollTop += target.getBoundingClientRect().top - top;
    };
    measure(previousLatest.current !== latestId);
    previousLatest.current = latestId;
    const observer = new ResizeObserver(() => measure(false));
    observer.observe(outlet);
    for (const notice of notices) {
      const text = notice.querySelector(".t-text");
      if (text) observer.observe(text);
    }
    return () => observer.disconnect();
  }, [latestId, toasts]);
  return (
    <div className={"toasts" + (placement === "phone" || placement === "town" ? ` ${placement}-toasts` : "")} aria-live="polite"
      ref={inConversation ? outletRef : undefined} tabIndex={inConversation && toasts.length ? 0 : undefined}>
      {toasts.map((t) => {
        const lead = splitLead(t.title);
        const icon = (t as ToastInput).icon ?? lead.icon ?? KIND_ICON[t.kind] ?? "info";
        const title = <b lang={t.phrase ? TL : undefined}>{lead.stars > 0 && <Stars n={lead.stars} of={lead.stars} size={17} label={L("{n} iš 3", { n: lead.stars })} />}{withIcons(lead.rest)}</b>;
        const details = <>
          {t.body && t.body !== t.phrase?.lt && <p lang={t.phrase ? HL : undefined}>{withIcons(t.body)}</p>}
          {t.better && <div className="better">{t.better}</div>}
        </>;
        return (
          <div key={t.id} className={"toast " + t.kind + (t.kind === "stamp" && t.sitId === endedSit ? " end-card-stamp" : "")} data-ride-hint={t.rideHint}>
            {t.sitId
              ? <SitIcon id={t.sitId} size="1.25em" className="t-situation" />
              : <span className="t-icon"><Icon name={icon} size={22} /></span>}
            {t.passing ? <SpokenToastText toast={t} title={title}>{details}</SpokenToastText> : <div className="t-text">{title}{details}</div>}
            {t.phrase && <SpokenToastSave phrase={t.phrase} />}
            <button className="x" onClick={() => t.passing ? t.passing.dismiss() : dismiss(t.id)} aria-label={L("Uždaryti")}><Icon name="close" size={18} /></button>
          </div>
        );
      })}
    </div>
  );
}
