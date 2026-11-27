import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AD_VOICE, adGloss, adSentences } from "../content/ads";
import { adCourseHref } from "../content/ads/course";
import { adPictureUrl, sponsorArt } from "../content/ads/pictures";
import type { Ad } from "../content/ads/types";
import { audio } from "../game/audio";
import { useStore } from "../state/store";
import { Interlinear } from "./Interlinear";
import { HL, L, TL } from "./i18n";
import { Icon } from "./icons";
import "./ads.css";

export default function AdCard({ close }: { close: () => void }) {
  const ad = useStore((s) => s.hud.ad);
  return ad ? <ReadingCard key={ad.id} ad={ad} close={close} /> : null;
}

function ReadingCard({ ad, close }: { ad: Ad; close: () => void }) {
  const { lt, ipa, ltNatural } = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const lines = useMemo(() => adSentences(ad), [ad]);
  const [ready, setReady] = useState(audio.ready);
  const [picture, setPicture] = useState<string>();
  const [listening, setListening] = useState(false);
  const playback = useRef<AbortController | null>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const recordings = ready ? lines.filter((line) => audio.hasClip(AD_VOICE, 1, line.say)) : [];
  const href = adCourseHref(ad.open);
  const { color, icon } = sponsorArt(ad);

  useLayoutEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dismiss.current?.focus({ preventScroll: true });
    return () => {
      queueMicrotask(() => {
        const { hud, conv } = useStore.getState();
        if (hud.panel || conv.active) return;
        const target = opener !== document.body && opener?.isConnected ? opener
          : document.querySelector<HTMLElement>(".hud .prompt, .stage canvas");
        target?.focus({ preventScroll: true });
      });
    };
  }, []);
  useEffect(() => {
    let active = true;
    void adPictureUrl(ad).then((url) => { if (active) setPicture(url); }, () => {});
    void audio.init().then(() => { if (active) setReady(audio.ready); });
    return () => { active = false; playback.current?.abort(); };
  }, [ad]);

  async function listen() {
    if (playback.current) {
      playback.current.abort();
      return;
    }
    const request = playback.current = new AbortController();
    setListening(true);
    try {
      for (const { say } of recordings) {
        if (!await audio.play(AD_VOICE, 1, say, { signal: request.signal, optional: true, recordingOnly: true })) break;
      }
    } finally {
      playback.current = null;
      if (!request.signal.aborted || useStore.getState().hud.ad === ad) setListening(false);
    }
  }

  return <div className="ad-overlay" data-pad-scope="panel" data-pad-phase="ad">
    <section className="sheet ad-card" role="dialog" aria-label={lines[0].en} onKeyDown={(event) => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.repeat) return;
      const settings = useStore.getState();
      if (event.key.toLowerCase() === "i") settings.setSettings({ ipa: !settings.settings.ipa });
      if (event.key.toLowerCase() === "l") settings.setSettings({ lt: !settings.settings.lt });
      if (event.key.toLowerCase() === "n") settings.setSettings({ ltNatural: !settings.settings.ltNatural });
    }}>
      <header className="ad-card-head">
        <div className="ad-card-picture" style={{ backgroundColor: color }} aria-hidden="true">
          <span>{icon}</span>
          {picture && <img src={picture} alt="" onError={() => setPicture(undefined)} />}
        </div>
        <div className="ad-card-signature">
          <b lang={TL}>{ad.signature.es}</b>
          {lt && <span lang={HL}>{adGloss(ad.signature)}</span>}
        </div>
        <button type="button" className="close-x" data-pad-back ref={dismiss} onClick={close} aria-label={L("Uždaryti")}>
          <Icon name="close" />
        </button>
      </header>
      <div className="ad-card-reading">
        {lines.map((line, i) => <div key={i} className={i === 0 ? "ad-card-title" : undefined}>
          <Interlinear s={line} lt={lt} ipa={ipa} nat={ltNatural} natTip keyboard mexican
            source={{ situationId: "", sourceLabel: adGloss(ad.signature) }} />
        </div>)}
      </div>
      <div className="ad-card-controls">
        <div className="ad-card-toggles" role="group" aria-label={L("Skaitymo parinktys")}>
          <button className="btn ghost small" type="button" aria-label={L("Vertimas")} aria-pressed={lt} onClick={() => setSettings({ lt: !lt })}>{HL.toUpperCase()}</button>
          <button className="btn ghost small" type="button" aria-label={L("Tarimo užrašas")} aria-pressed={ipa} onClick={() => setSettings({ ipa: !ipa })}>IPA</button>
          {lt && <button className="btn ghost small" type="button" aria-pressed={ltNatural}
            onClick={() => setSettings({ ltNatural: !ltNatural })}>{L("Visas sakinys")}</button>}
        </div>
        <footer className="ad-card-actions" lang={HL}>
          {recordings.length > 0 && <button type="button" className="btn small" aria-pressed={listening} onClick={() => void listen()}>
            <Icon name="speaker" size={18} />{listening ? L("Sustabdyti") : L("Klausyti")}
          </button>}
          {ad.find && <button type="button" className="btn soft small" onClick={() => {
            useStore.getState().setHud({ panel: "map", mapPlace: ad.find! });
          }}>{L("Rasti mieste")}</button>}
          {href && <a className="btn ghost small" href={href} target="_blank" rel="noopener noreferrer">{L("Atverti kurse")}</a>}
        </footer>
      </div>
    </section>
  </div>;
}
