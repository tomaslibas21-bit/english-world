import { audioDiagnosticsReport, recoveryLogOptedIn, setRecoveryLogOptIn } from "../convo/audioDiagnostics";
import { IOS_AUDIO_RECOVERY, isIOSAudioDevice } from "../convo/iosAudio";
import { isTownQuest } from "../content/townQuests";
import { clearPhotos } from "../game/photowalk/photos";
import { PhotoBookContact } from "./PhotoWalkHud";
import { useKeyboardHints } from "./keyboardHints";
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { picturesOn, useStore, type HudState } from "../state/store";
import { game } from "../game/gameRef";
import { switchPlayMode } from "./playMode";
// The route is the town's tasks. Off-route conversations appear in the journal once completed.
import { SITUATION_BY_ID, SITUATIONS as CATALOG } from "../content/situations/catalog";
import { CENOTE_TOUR, LIGHT_ROUTE, pickerSituations, ROUTE as SITUATIONS } from "../content/route";
import { LOCATIONS, TOWN_LT, placeLt } from "../content/locations";
import { keepsakeFor } from "../content/keepsakes";
import { PHONE_CALLS } from "../content/phoneCalls";
import { TEXT_THREADS } from "../content/texts";
import { TextList, TextThread } from "./TextThread";
import { NPCS } from "../content/npcs";
import { AIRPORT_EXIT, OUTDOOR_NPCS } from "../game/world/layout";
import { CAVE_ZONE, preferredCaveEntry } from "../game/cave/groundsPlan";
import { drawTownMap, groundBounds, mapPoint, townBounds } from "./worldMap";
import { takeMapOpener } from "./mapOpener";
import { sitProgress, stars, emptyProgress, type Progress } from "../state/progress";
import { audio } from "../game/audio";
import { selectedStyle, STYLES_ENABLED } from "../game/worldStyles";
import { speechSupported, whySpeechOff, installLocal, refreshLocalState, type LocalAvailability } from "../convo/speech";
import { avatarColor } from "./Conversation";
import { isPhone, locIcon, walkToSituation } from "./objective";
import { SitIcon } from "./SitIcon";
import { Icon, InlineIcon, KeepsakeIcon, Stars, type IconName } from "./icons";
import type { SituationMeta } from "../content/types";
import { Notebook } from "./Notebook";
import { Toasts } from "./Toasts";
import { HL, L, Lx, TL } from "./i18n";
import { EDITION } from "../edition";
import { chooseVariety, loadVariety } from "../state/variety";
import { courseGuideUrl, setSectionHelp, useSectionHelp } from "./sectionHelp";
import { COACH_STEPS, coach } from "../game/coach";
import { COACH_ICON, coachWords } from "./Guide";
import { useRadio } from "../radio";
import { GYM_ENTRY } from "../content/gym-entry";
import { NoticeboardSheet } from "./NoticeboardSheet";
import { SURF } from "../content/surf";

const PhoneBooth = lazy(() => import("../editions/es/ui/PhoneBooth"));
const AdCard = lazy(() => import("./AdCard"));
const TruckSubtitle = lazy(() => import("./TruckSubtitle"));
const Passport = lazy(() => import("./Passport"));

export const CHAPTERS: Record<number, string> = { 1: L("Atvykimas"), 2: L("Pirmosios dienos mieste"), 3: L("Įsikūrimas"), 4: L("Darbas"), 5: L("Žmonės"), 6: L("Kelionės"), 7: L("Pagalba"), 8: L("Pažengusiems"), 9: L("Gyva kalba") };

/** The NPC shown for a situation (the date is with the partner the player chose). */
function mainNpc(s: SituationMeta) {
  if (s.npc !== "sam" && s.npc !== "emma") return NPCS[s.npc];
  const p = useStore.getState().progress.profile;
  return NPCS[p?.datePartner ?? (p?.gender === "f" ? "sam" : "emma")];
}

/** The Spanish edition: Mexican Spanish (the default), neutral Latin American Spanish or Spain's Spanish
 *  (docs/es/STYLE.md). Its words are English: it is only shown in that edition. */
function VarietyToggle({ film }: { film: boolean }) {
  const [v, setV] = useState(loadVariety);
  const OPTIONS = [["default", "México"], ["neutral", "Latinoamérica"], ["spain", "España"]] as const;
  return (
    <div className="set-row">
      <div className="txt"><b>{L("Kokia ispanų kalba")}</b><span>{L("Meksikietiška (ahorita, el camión, ¿mande?), neutrali Lotynų Amerikos arba Ispanijos (vosotros, coche, vale; kavinėje ir parduotuvėse – tú). Kartu keičiasi ir balsai. Tavo atsakymai suprantami bet kuria iš jų.")}</span></div>
      <div className="seg seg-variety" role={film ? "group" : undefined} aria-label={film ? L("Kokia ispanų kalba") : undefined}>{OPTIONS.map(([k, n]) => <button key={k} className={v === k ? "on" : ""} aria-pressed={v === k} onClick={() => { chooseVariety(k); setV(k); game?.refreshNameTags(); }}>{n}</button>)}</div>
    </div>
  );
}

export function Panels() {
  const panel = useStore((s) => s.hud.panel);
  const overlay = usePanelFocus(panel);
  useEffect(() => {
    if (!panel || panel === "phonebooth") return;
    if (panel === "passport") return () => {
      if (!useStore.getState().hud.panel) document.querySelector<HTMLButtonElement>(".hud .prompt")?.focus();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); useStore.getState().setHud({ panel: null }); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel]);
  const fromBooth = useRef(false);
  useLayoutEffect(() => {
    if (panel === "phonebooth") fromBooth.current = true;
    else if (!panel && fromBooth.current) {
      fromBooth.current = false;
      document.querySelector<HTMLButtonElement>(".hud .prompt")?.focus({ preventScroll: true });
    }
  }, [panel]);
  if (!panel) return <TruckAdStrip />;
  const close = () => useStore.getState().setHud({ panel: null });
  if (panel === "ad") return <Suspense fallback={null}><AdCard close={close} /></Suspense>;
  if (panel === "noticeboard" && game?.noticeboard) return <NoticeboardSheet board={game.noticeboard} close={close} />;
  if (panel === "passport") return <div className="overlay passport-layer" data-pad-scope="panel" data-pad-phase="passport">
    <Suspense fallback={<button data-pad-back onClick={close} onKeyDown={e => { if (e.key === "Escape") close(); }} autoFocus>{L("Uždaryti")}</button>}><Passport close={close} /></Suspense>
  </div>;
  return (
    <div ref={overlay} className="overlay" data-pad-scope="panel" data-pad-phase={panel} onClick={(e) => { if (panel !== "phonebooth" && e.target === e.currentTarget) close(); }}>
      {panel === "map" && <MapPanel close={close} />}
      {panel === "journal" && <Journal close={close} />}
      {panel === "phone" && <Phone close={close} />}
      {panel === "phonebooth" && <Suspense fallback={<button data-pad-back onClick={close}>{L("Uždaryti")}</button>}>
        <PhoneBooth close={close} />
      </Suspense>}
      {panel === "settings" && <Settings close={close} />}
      {panel === "phrasebook" && <Notebook close={close} />}
      {panel === "scenarios" && <Scenarios close={close} />}
      {panel === "help" && <Help close={close} />}
    </div>
  );
}

function Help({ close }: { close: () => void }) {
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    sheet.current?.querySelector<HTMLButtonElement>("button")?.focus();
    return () => { if (previous?.isConnected) previous.focus(); };
  }, []);
  return <div ref={sheet} className="sheet narrow" role="dialog" aria-modal="true" aria-label={L("Kaip žaisti?")}
    onKeyDown={(e) => {
      if (e.key !== "Tab") return;
      const controls = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], summary")].filter((el) => el.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    }}>
    <SheetHead icon="help" title={L("Kaip žaisti?")} close={close} />
    <div className="sheet-body">
      <p>{L("Pasirink situaciją, išklausyk pašnekovą ir atsakyk angliškai. Gali kalbėti arba rašyti. Atsakymų pavyzdžius rasi po užrašu „Tavo eilė“.")}</p>
      <details className="howto">
        <summary>{L("Žingsnis po žingsnio")} <Icon name="arrowRight" size={20} /></summary>
        <ol>
          <li>{L("Spausk „Visos situacijos“ ir pasirink pokalbį. Jei žaidi 3D mieste, gali prieiti prie pašnekovo.")}</li>
          <li>{L("Palauk, kol pašnekovas baigs kalbėti. Jei garsas sustoja, spausk „Klausyti“.")}</li>
          <li>{L("Pašnekovui baigus kalbėti, mikrofonas įsijungia automatiškai – atsakyk angliškai. Mikrofono mygtuku gali bandyti dar kartą arba baigti savo atsakymą. Jei nori rašyti, spausk klaviatūros ikonėlę. Garsiakalbio ikonėlė prie pavyzdžio leidžia išgirsti atsakymą, o mikrofono ikonėlė šalia jo – jį ištarti ir pasitikrinti.")}</li>
          <li>{L("Spausk „LT“, kad matytum vertimą, arba „IPA“, kad matytum tarimo užrašą. Vėžliuko ikonėlė sulėtina balsą, o „i“ prie paveikslėlio atveria informaciją apie pašnekovą ir vietą.")}</li>
        </ol>
      </details>
      <TownHelp open />
      {courseGuideUrl() && <a className="btn soft" href={courseGuideUrl()} target="_blank" rel="noopener noreferrer">{L("Išsamus naudojimo gidas")} <Icon name="arrowRight" size={18} /></a>}
    </div>
  </div>;
}

function SheetHead({ icon, title, close, tools, onTitleClick }: { icon: IconName; title: ReactNode; close: () => void; tools?: ReactNode; onTitleClick?: () => void }) {
  return (
    <div className="sheet-head">
      <span className="sheet-ico" aria-hidden><Icon name={icon} size={24} /></span>
      <h2 onClick={onTitleClick}>{title}</h2>
      {tools}
      <button className="close-x" data-pad-back onClick={close} aria-label={L("Uždaryti")}><Icon name="close" /></button>
    </div>
  );
}

function SitActions({ s, close }: { s: SituationMeta; close: () => void }) {
  const progress = useStore((st) => st.progress);
  const light = useStore((st) => st.settings.play === "light");
  const current = progress.objective === s.id, grotto = s.location === CAVE_ZONE, billiards = s.location === "pool-hall";
  return (
    <div className="sit-actions">
      {!grotto && <button className="btn small" onClick={() => { close(); game?.startScenario(s.id); }}><Icon name="play" size={15} /> {L("Pradėti dabar")}</button>}
      {!billiards && !current && !light && <button className="btn ghost small" onClick={() => { game?.setObjective(s.id); close(); }}><Icon name="target" size={17} /> {L("Pasirinkti užduotimi")}</button>}
      {light ? null : isPhone(s) ? (
        <button className="btn warm small" onClick={() => { close(); game?.call(s.id); }}><Icon name="smartphone" size={17} /> {L("Skambinti dabar")}</button>
      ) : (
        <>
          <button className="btn soft small" onClick={() => { if (billiards) { close(); game?.guideToPoolHall?.(); } else walkToSituation(s.id, close); }}><Icon name="walk" size={17} /> {L("Nuvesk mane")}</button>
          {!grotto && <button className="btn ghost small" onClick={() => { if (!billiards) game?.setObjective(s.id); close(); game?.teleportTo(s.location); }}><Icon name="taxi" size={17} /> {L("Nuvykti taksi")}</button>}
        </>
      )}
    </div>
  );
}

function SitCard({ s, onClick, open }: { s: SituationMeta; onClick?: () => void; open?: boolean }) {
  const progress = useStore((st) => st.progress);
  const sp = sitProgress(progress, s.id);
  const loc = LOCATIONS[s.location];
  const keepsake = keepsakeFor(s.id);
  const Row = onClick ? "button" : "div";
  return (
    <Row className={"sit-card" + (progress.objective === s.id ? " current" : "")} data-sit={s.id} onClick={onClick} aria-expanded={open}>
      <span className="ico"><SitIcon id={s.id} size={24} /></span>
      <span className="txt">
        <b>{s.title.lt}</b>
        <span><i style={{ fontFamily: "var(--en)", fontSize: "1.1em" }}>{s.title.en}</i> · {loc?.lt}{s.song !== "" && <> · {L("daina {song}", { song: s.song })}</>}</span>
      </span>
      {sp.completions > 0 && keepsake && <KeepsakeIcon kind={keepsake} named />}
      <Stars n={stars(sp)} />
    </Row>
  );
}

/** Pilot: a short, varied set to start with (shown first in the picker). */
export const START_WITH = ["s72-cafe", "s66-taxi", "s68-hotel", "s75-pharmacy", "s74-clothes", "s90-running-late", "s84-date"];

function HowToPlay({ open }: { open?: boolean }) {
  const keyboardHints = useKeyboardHints();
  const micKeys = { mic: <InlineIcon name="mic" label={L("Mikrofono mygtuku")} />, keyboard: <InlineIcon name="keyboard" label={L("klaviatūra")} /> };
  return (
    <details className="howto" open={open}>
      <summary><Icon name="help" size={21} className="howto-ico" /> {L("Kaip žaisti?")}<Icon name="chevronDown" size={18} className="chev" /></summary>
      <ol>
        <li>{L("Pasirink situaciją – iškart atsidursi pokalbyje.")}</li>
        <li>{Lx("Viršuje matysi užduočių sąrašą, o prie „{arrow}“ – ką daryti dabar.", { arrow: <InlineIcon name="next" label={L("rodyklės")} /> })}</li>
        <li>{(keyboardHints ? Lx("Pašnekovui baigus kalbėti, mikrofonas įsijungia automatiškai – kalbėk angliškai. {mic} (arba tarpo klavišu) gali bandyti dar kartą arba baigti atsakymą. Galima ir rašyti {keyboard}.", micKeys) : Lx("Pašnekovui baigus kalbėti, mikrofonas įsijungia automatiškai – kalbėk angliškai. {mic} gali bandyti dar kartą arba baigti atsakymą. Galima ir rašyti {keyboard}.", micKeys))}</li>
        <li>{Lx("Nežinai, ką pasakyti? Po „Tavo eilė“ yra pavyzdžiai – {speaker} juos perskaito. „Daugiau frazių“ – dar daugiau būdų tai pasakyti.", { speaker: <InlineIcon name="speaker" label={L("garsiakalbio mygtukas")} /> })}</li>
        <li>{Lx("Viršuje {lt} ir {ipa} įjungia pašnekovo sakinių vertimą ir tarimą, o prie „Tavo eilė“ esantys {translation} ir {ipa} – tavo atsakymų pavyzdžių. {restart} – pradėti iš naujo, {list} – kitos situacijos.", { lt: <b>{L("LT")}</b>, ipa: <b>IPA</b>, translation: <b>{L("Vertimas")}</b>, restart: <InlineIcon name="restart" label={L("Rodyklė ratu")} />, list: <InlineIcon name="list" label={L("Sąrašas")} /> })}</li>
        <li>{Lx("Paspausk bet kurį anglišką žodį – galėsi jį išsaugoti kortelėse ir vėliau pakartoti ({book} → „Išsaugotos kortelės“).", { book: <InlineIcon name="backpack" label={L("Kuprinė")} /> })}</li>
        <li>{Lx("Jei žaidimas tavęs nesupranta – spausk {copy} ir atsiųsk pokalbį mokytojui.", { copy: <b><InlineIcon name="clipboard" /> {L("Kopijuoti")}</b> })}</li>
      </ol>
    </details>
  );
}

/** Everything the town's hints say (game/coach.ts: each comes up once, when its thing first matters), the other keys,
 *  and the choice between the 3D view and the pictures: here to come back to. Only in the 3D town. */
function TownHelp({ open }: { open?: boolean }) {
  const light = useStore((st) => st.settings.play === "light");
  const touch = useStore((st) => st.hud.showTouch);
  const hasRadio = useRadio((s) => s.available);
  // (the surf lesson's hint only where the town has a surf school)
  const hasSurf = !!SURF;
  const [again, setAgain] = useState(false);
  if (light) return null;
  return (
    <details className="howto town-help" open={open}>
      <summary><Icon name="walk" size={21} className="howto-ico" /> {L("Kaip judėti mieste?")}<Icon name="chevronDown" size={18} className="chev" /></summary>
      <ul>
        {COACH_STEPS.filter((s) => (s !== "radio" || hasRadio) && (s !== "surf" || hasSurf)).map((s) => {
          const [title, body] = coachWords(s, touch);
          return <li key={s}><Icon name={COACH_ICON[s]} size={19} strokeWidth={2} /><span><b>{title}.</b> {body}</span></li>;
        })}
        {!touch && <li><Icon name="keyboard" size={19} strokeWidth={2} /><span><b>{L("Klavišai.")}</b> {Lx("Spustelėk žemę – nueisi ten. {g} – nueiti iki užduoties, {m} – žemėlapis, {j} – užduotys, {p} – telefonas.", { g: <kbd>G</kbd>, m: <kbd>M</kbd>, j: <kbd>J</kbd>, p: <kbd>P</kbd> })}</span></li>}
        <li><Icon name="frame" size={19} strokeWidth={2} /><span><b>{L("Pokalbių vaizdas")}.</b> {L("Kalbiesi su žmogumi 3D mieste, jo lūpos juda pagal balsą. Įjungus iliustruotas scenas, pokalbio metu rodomas vietos piešinys. Per pokalbį vaizdą perjungsi mažu paveikslėliu vaizdo kampe.")}</span></li>
      </ul>
      <button className="btn ghost small" disabled={again} onClick={() => { useStore.getState().updateProgress((p) => { p.coach = { view: p.coach?.view }; }); coach.begin(); setAgain(true); }}>{again ? L("Patarimai vėl bus rodomi") : L("Rodyti patarimus iš naujo")}</button>
    </details>
  );
}

/** The situation picker: every conversation, one tap to start (no walking needed). */
function Scenarios({ close }: { close: () => void }) {
  const progress = useStore((st) => st.progress);
  const light = useStore((s) => s.settings.play === "light");
  const byCh = useMemo(() => {
    const m = new Map<number, SituationMeta[]>();
    for (const s of pickerSituations(light)) {
      const l = m.get(s.chapter) ?? []; l.push(s); m.set(s.chapter, l);
    }
    return [...m.entries()];
  }, [light]);
  const route = light ? LIGHT_ROUTE : SITUATIONS;
  const done = route.filter((s) => sitProgress(progress, s.id).completions > 0).length;
  return (
    <div className="sheet scenarios">
      <SheetHead icon="clapper" title={L("Pasirink situaciją · {done}/{total}", { done, total: route.length })} close={close} />
      <div className="sheet-body">
        <p className="scn-lead">{L("Paspausk situaciją – iškart atsidursi vietoje ir kalbėsi su žmogumi. Po pokalbio galėsi pakartoti arba rinktis kitą.")}</p>
        <HowToPlay />
        <TownHelp />
        <div className="chapter">
          <h3 className="start-here"><Icon name="star" size={18} /> {L("Pradėk nuo šių")}</h3>
          <div className="scn-grid">{START_WITH.map((id) => SITUATION_BY_ID[id]).filter(Boolean).map((s) => <ScenarioCard key={s.id} s={s} close={close} />)}</div>
        </div>
        {byCh.map(([ch, list]) => (
          <div className="chapter" key={ch}>
            <h3>{ch}. {CHAPTERS[ch] ?? ""}</h3>
            <div className="scn-grid">{list.map((s) => <ScenarioCard key={s.id} s={s} close={close} />)}</div>
          </div>
        ))}
        <div className="scn-foot" style={{ flexWrap: "wrap", gap: 8 }}>
          <button className="btn ghost" onClick={close}><Icon name="walk" size={19} /> {L("Vaikščioti po miestą")}</button>
          {!light && <button type="button" className="btn soft small" style={{ minHeight: 44 }} onClick={() => { close(); game?.guideToPlace?.(GYM_ENTRY.location, true); }}>
            <Icon name="walk" size={19} /> {GYM_ENTRY.listAction}
          </button>}
        </div>
      </div>
    </div>
  );
}

function ScenarioCard({ s, close }: { s: SituationMeta; close: () => void }) {
  const progress = useStore((st) => st.progress);
  const loc = LOCATIONS[s.location];
  const n = mainNpc(s);
  const st = stars(sitProgress(progress, s.id));
  return (
    <button className={"scn-card" + (st ? " done" : "") + (progress.objective === s.id ? " current" : "")} data-sit={s.id} onClick={() => { close(); game?.startScenario(s.id); }}>
      <span className="ico"><SitIcon id={s.id} size={24} /></span>
      <span className="txt">
        <b lang={HL}>{s.title.lt}</b>
        <i lang={TL}>{s.title.en}</i>
        <span>{n?.name} · {isPhone(s) ? (s.mode === "video" ? L("vaizdo skambutis") : L("skambutis")) : loc?.lt}{s.song !== "" && <> · {L("daina {song}", { song: s.song })}</>}</span>
      </span>
      <Stars n={st} />
    </button>
  );
}

function Journal({ close }: { close: () => void }) {
  const [open, setOpen] = useState<string | null>(useStore.getState().progress.objective);
  const byCh = useMemo(() => {
    const m = new Map<number, SituationMeta[]>();
    for (const s of [...CATALOG].sort((a, b) => a.chapter - b.chapter || a.order - b.order)) {
      const l = m.get(s.chapter) ?? []; l.push(s); m.set(s.chapter, l);
    }
    return [...m.entries()];
  }, []);
  const progress = useStore((st) => st.progress);
  const done = SITUATIONS.filter((s) => sitProgress(progress, s.id).completions > 0).length;
  const totalStars = SITUATIONS.reduce((a, s) => a + stars(sitProgress(progress, s.id)), 0);
  return (
    <div className="sheet narrow">
      <SheetHead icon="journal" title={<>{L("Užduotys")} · {done}/{SITUATIONS.length} · <span className="head-stars"><Icon name="star" size="0.9em" label={L("Žvaigždučių:")} /> {totalStars}</span></>} close={close} />
      <div className="sheet-body">
        <div className="info-box" style={{ marginBottom: 8 }}>
          {Lx("Rekomenduojama tvarka – iš viršaus į apačią, bet gali rinktis bet kurią užduotį. {one} – įveikta, {two} – pavartojai bent 6 skirtingas frazes, {three} – įveikei 3 kartus (žmonės kaskart kalba kitaip).", {
            one: <Stars n={1} of={1} size="1.05em" label={L("1 žvaigždutė")} />,
            two: <Stars n={2} of={2} size="1.05em" label={L("2 žvaigždutės")} />,
            three: <Stars n={3} of={3} size="1.05em" label={L("3 žvaigždutės")} />,
          })}
        </div>
        {byCh.map(([ch, list]) => [ch, list.filter((s) => !s.bonus || sitProgress(progress, s.id).completions > 0)] as const)
          .filter(([, list]) => list.length > 0).map(([ch, list]) => (
          <div className="chapter" key={ch}>
            <h3>{ch}. {CHAPTERS[ch] ?? ""}</h3>
            <div className="sit-list">
              {list.map((s) => (
                <div key={s.id}>
                  {s.bonus ? <SitCard s={s} /> : <SitCard s={s} open={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)} />}
                  {!s.bonus && open === s.id && (
                    <div style={{ padding: "8px 6px 4px" }}>
                      <div style={{ color: "var(--ink-soft)", lineHeight: 1.45 }}>{s.goal}</div>
                      <div style={{ fontSize: "0.85em", color: "var(--ink-faint)", marginTop: 4 }}>{mainNpc(s)?.name} · {mainNpc(s)?.role.lt}</div>
                      <SitActions s={s} close={close} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const MapPlaces = lazy(() => import("./MapPlaces"));

const mapSituations = CENOTE_TOUR ? [...SITUATIONS, CENOTE_TOUR] : SITUATIONS;

function TruckAdStrip() {
  const subtitle = useStore((state) => state.hud.truckAd);
  return subtitle ? <Suspense fallback={null}><TruckSubtitle {...subtitle} /></Suspense> : null;
}

/** The map already keeps the keyboard inside. In the film use the same rules for the other plain sheets. */
function usePanelFocus(panel: HudState["panel"]) {
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const overlay = frame.current;
    if (!overlay || !panel) return;
    const isMap = panel === "map";
    if (!isMap && (document.documentElement.dataset.look !== "film" || !["settings", "scenarios", "journal", "phone"].includes(panel))) return;
    const sheet = overlay.querySelector<HTMLElement>(".sheet, .phone")!;
    const opener = (isMap ? takeMapOpener() : null) ?? document.activeElement;
    if (!isMap) {
      sheet.setAttribute("role", "dialog");
      sheet.setAttribute("aria-modal", "true");
      const heading = sheet.querySelector(".sheet-head h2");
      if (heading) { heading.id = "sheet-title"; sheet.setAttribute("aria-labelledby", heading.id); }
    }
    const others = [...overlay.parentElement!.children].filter(
      // Notices stay above the map and keep their save and close buttons.
      (el): el is HTMLElement => el instanceof HTMLElement && el !== overlay && !el.inert && !el.classList.contains("toasts"),
    );
    const closeButton = sheet.querySelector<HTMLButtonElement>(".close-x, .phone-close")!;
    const focusClose = () => closeButton.focus({ preventScroll: true });
    focusClose();
    for (const el of others) el.inert = true;
    const keepFocus = (e: FocusEvent) => {
      const target = e.target as Element;
      if (!sheet.contains(target) && !target.closest?.(".toasts")) focusClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        const back = sheet.querySelector<HTMLButtonElement>(".text-thread [data-pad-back]");
        if (back) back.click();
        else if (isMap || !e.repeat) useStore.getState().setHud({ panel: null });
      }
      if (e.key !== "Tab") return;
      const controls = [...sheet.querySelectorAll<HTMLElement>("button:enabled, input:enabled, a[href], summary")].filter((el) => el.getClientRects().length && !el.closest("[inert]"));
      const first = controls[0], last = controls.at(-1);
      if (document.activeElement !== (e.shiftKey ? first : last)) return;
      e.preventDefault();
      (e.shiftKey ? last : first)?.focus();
    };
    document.addEventListener("focusin", keepFocus);
    sheet.addEventListener("keydown", onKey);
    return () => {
      sheet.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", keepFocus);
      for (const el of others) el.inert = false;
      queueMicrotask(() => {
        const { hud, conv } = useStore.getState();
        if (hud.panel || (conv.active && (isMap || !opener?.closest(".convo")))) return;
        const target = opener instanceof HTMLElement && opener !== document.body && opener.isConnected
          && !opener.closest("[inert]") && opener.getClientRects().length ? opener
          : !isMap ? document.querySelector<HTMLElement>(`.toolbar .ride-menu, .toolbar [data-pad-tool="${panel}"]`)
          : document.querySelector<HTMLElement>(opener?.closest(".toolbar") || opener?.matches("[data-map-tool]")
            ? ".toolbar .ride-menu, .toolbar [data-map-tool]" : ".minimap");
        target?.focus({ preventScroll: true });
      });
    };
  }, [panel]);
  return frame;
}

function MapPanel({ close }: { close: () => void }) {
  const sheet = useRef<HTMLDivElement>(null);
  // Keep the map's shared game and UI dependencies in their existing chunks.
  const data = useMemo(() => ({
    locations: LOCATIONS, route: mapSituations, catalog: CATALOG, outdoor: OUTDOOR_NPCS, airport: AIRPORT_EXIT,
    cenoteTour: CENOTE_TOUR,
    caveZone: CAVE_ZONE, caveEntry: preferredCaveEntry, isTownQuest, isPhone, townBounds, mapPoint,
  }), []);
  const showPins = () => {
    const map = sheet.current!;
    const pin = map.querySelector<HTMLElement>('.map-pin[aria-expanded="true"]')
      ?? map.querySelector<HTMLElement>(".map-pin.sel")
      ?? map.querySelector<HTMLElement>(".map-pin");
    map.querySelector(".sheet-body")?.scrollTo(0, 0);
    pin?.focus({ preventScroll: true });
  };
  return (
    <div className="sheet map-sheet" ref={sheet} role="dialog" aria-modal="true" aria-label={EDITION.town}>
      <SheetHead icon="map" title={EDITION.town} close={close} tools={
        <button type="button" className="btn soft small map-return" onClick={showPins}>
          <Icon name="map" size={18} /> {L("Miesto žemėlapis")}
        </button>
      } />
      <Suspense fallback={null}>
        <MapPlaces close={close} town={game} townName={TOWN_LT} data={data} groundBounds={groundBounds} drawTownMap={drawTownMap}
          SitCard={SitCard} SitActions={SitActions} SitIcon={SitIcon} Icon={Icon} InlineIcon={InlineIcon} locIcon={locIcon} placeLt={placeLt} />
      </Suspense>
    </div>
  );
}

function Phone({ close }: { close: () => void }) {
  const focusId = useStore(s => s.hud.phoneMissedFocus);
  const callback = useRef<HTMLButtonElement>(null);
  const calls = SITUATIONS.filter(isPhone).sort((a, b) => a.chapter - b.chapter || a.order - b.order);
  const progress = useStore((s) => s.progress);
  const textId = useStore((s) => s.hud.textThread);
  const thread = TEXT_THREADS.find(({ id, from }) => id === textId && NPCS[from] && progress.texts?.got[id]);
  const missed = calls.filter((sit) => progress.phone?.missed[sit.id]);
  const closeButton = useRef<HTMLButtonElement>(null);
  // Opening a text replaces its contact button. Back returns to that same contact.
  const lastThread = useRef<string | undefined>(undefined);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    if (callback.current) callback.current.focus();
    else closeButton.current?.focus({ preventScroll: true });
    return () => { if (opener?.isConnected) opener.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => {
    if (document.documentElement.dataset.look !== "film") return;
    const phone = closeButton.current?.closest(".phone");
    if (thread) phone?.querySelector<HTMLButtonElement>(".text-thread [data-pad-back]")?.focus({ preventScroll: true });
    else if (lastThread.current) phone?.querySelector<HTMLButtonElement>(`.text-contact[data-thread="${CSS.escape(lastThread.current)}"]`)?.focus();
    lastThread.current = thread?.id;
  }, [thread]);
  return (
    <div className={"phone" + (thread ? " thread-open" : "")} role="dialog" aria-label={L("Telefonas")}>
      <div className="phone-status">
        <span>9:41</span><button className="phone-close" data-pad-back ref={closeButton} onClick={close} aria-label={L("Uždaryti")}><Icon name="close" size={20} /></button>
      </div>
      <Toasts phone />
      {thread ? <TextThread key={thread.id} thread={thread} entry={progress.texts!.got[thread.id]} /> : <div className="phone-directory">
      <TextList got={progress.texts?.got} />
      <PhotoBookContact close={close} />
      {!!missed.length && <section className="missed-calls">
        <h2>{L("Praleisti skambučiai")}</h2>
        {missed.map((sit) => (
          <div className="contact missed-call" key={sit.id} data-call={sit.id}>
            <span className="txt"><b>{PHONE_CALLS[sit.id]?.name ?? NPCS[sit.npc]?.name}</b><span>{L("Praleistas skambutis")}</span></span>
            <button ref={sit.id === focusId ? callback : undefined} className="btn small" onClick={() => { close(); game?.call(sit.id); }}>{L("Perskambinti")}</button>
          </div>
        ))}
      </section>}
      <h2><Icon name="smartphone" size={22} /> {L("Skambučiai")}</h2>
      {calls.length === 0 && <div style={{ textAlign: "center" }}>{L("Kol kas nėra kam skambinti.")}</div>}
      {calls.map((s) => {
        const n = NPCS[s.npc];
        const st = stars(sitProgress(progress, s.id));
        return (
          <button key={s.id} className={"contact" + (progress.objective === s.id ? " current" : "")} data-sit={s.id} onClick={() => { close(); game?.call(s.id); }}>
            <span className="avatar" style={{ "--caller-color": avatarColor(s.npc) } as CSSProperties}>
              {s.mode === "video" ? <Icon name="video" size={20} /> : n?.name.replace(/^(Mr\.|Ms\.|Mrs\.) /, "").charAt(0)}
              <span className="contact-badge"><SitIcon id={s.id} size={13} /></span>
            </span>
            <span className="txt"><b>{n?.name}</b><span>{s.title.lt}{EDITION.id === "es" && s.mode === "video" && ` · ${L("Vaizdo skambutis")}`}{st ? <> · <Stars n={st} of={st} size={13} label={L("{n} iš 3", { n: st })} /></> : null}</span></span>
            <span className="call"><Icon name={s.mode === "video" ? "video" : "phoneCall"} size={21} /></span>
          </button>
        );
      })}
      </div>}
    </div>
  );
}

function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; sub?: ReactNode }) {
  return (
    <div className="set-row">
      <div className="txt"><b>{label}</b>{sub && <span>{sub}</span>}</div>
      <button className={"switch" + (on ? " on" : "")} onClick={() => onChange(!on)} role="switch" aria-checked={on} aria-label={label} />
    </div>
  );
}

function Settings({ close }: { close: () => void }) {
  const showHelp = useSectionHelp();
  const s = useStore((st) => st.settings);
  const activeStyle = selectedStyle(s.worldStyle);
  const film = typeof document !== "undefined" && document.documentElement.dataset.look === "film";
  const group = (name: string) => film ? { role: "group", "aria-label": name } : {};
  const set = useStore((st) => st.setSettings);
  const profile = useStore((st) => st.progress.profile);
  const partner = profile?.datePartner ?? (profile?.gender === "f" ? "sam" : "emma");
  const [local, setLocal] = useState<LocalAvailability | "…">("…");
  useEffect(() => { void refreshLocalState().then(setLocal); }, []);
  const [audioLog, setAudioLog] = useState(recoveryLogOptedIn);
  const downloadAudioLog = () => {
    const file = new Blob([JSON.stringify(audioDiagnosticsReport(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "audio-recovery.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="sheet narrow">
      <SheetHead icon="settings" title={L("Nustatymai")} close={close} />
      <div className="sheet-body settings-grid">
        <Toggle on={showHelp} onChange={setSectionHelp} label={L("Rodyti pagalbos klaustukus")} sub={L("Trumpa pagalba prie žaidimo ir pokalbių. Išsamų gidą gali atidaryti bet kada.")} />
        {courseGuideUrl() && <a className="btn soft" href={courseGuideUrl()} target="_blank" rel="noopener noreferrer">{L("Naudojimo gidas")} <Icon name="arrowRight" size={18} /></a>}
        <Toggle on={s.lt} onChange={(v) => set({ lt: v })} label={L("Lietuviški vertimai (L)")} sub={L("Žodis po žodžio po pašnekovo sakiniais.")} />
        <Toggle on={s.ltNatural} onChange={(v) => set({ ltNatural: v })} label={L("Visas sakinys lietuviškai (N)")} sub={L("Rodoma, kai įjungti vertimai.")} />
        <Toggle on={s.ipa} onChange={(v) => set({ ipa: v })} label={L("Tarimas IPA (I)")} sub={L("Amerikietiškas tarimas po kiekvienu pašnekovo žodžiu (sugeneruota, dar netikrinta su įrašais).")} />
        <Toggle on={s.sayLt} onChange={(v) => set({ sayLt: v })} label={L("Tavo atsakymų vertimas")} sub={L("Po pavyzdžiais „Tavo eilė“ ir „Daugiau frazių“.")} />
        <Toggle on={s.sayIpa} onChange={(v) => set({ sayIpa: v })} label={L("Tavo atsakymų tarimas IPA")} sub={L("Po kiekvienu pavyzdžių žodžiu.")} />
        <Toggle on={s.suggestions} onChange={(v) => set({ suggestions: v })} label={L("Pasiūlymai, ką pasakyti")} sub={L("Lietuviški pasiūlymai tavo eilėje.")} />
        <Toggle on={s.hintsOpen} onChange={(v) => set({ hintsOpen: v })} label={L("Frazės atidarytos iš karto")} sub={Lx("Kitaip atsidaro paspaudus {bulb} (H).", { bulb: <InlineIcon name="bulb" label={L("lemputę")} /> })} />
        <Toggle on={s.confirmSpeech} onChange={v=>set({confirmSpeech:v})} label={L("Patvirtinti atpažintą tekstą")} sub={L("Prieš išsiunčiant atsakymą parodyti, ką išgirdo. Galėsi pataisyti praleistą „ne“ ar kitą žodį.")} />
        <Toggle on={s.slowVoice} onChange={(v) => set({ slowVoice: v })} label={L("Žmonės kalba lėčiau")} />
        {EDITION.id === "es" && <VarietyToggle film={film} />}
        {(local === "available" || local === "downloadable" || local === "downloading") && (
          <Toggle on={s.onDevice} onChange={(v) => set({ onDevice: v })} label={L("Atpažinti kalbą šiame įrenginyje")} sub={L("Privačiau ir veikia be interneto, bet akcentą supranta prasčiau. Įprastai geriau palikti išjungtą.")} />
        )}
        <div className="set-row">
          <div className="txt"><b>{L("Režimas")}</b><span>{L("Lengvas – be 3D miesto, tik pokalbiai su piešiniais. Pakeitus puslapis persikrauna.")}</span></div>
          <div className="seg" {...group(L("Režimas"))}>{([["light", L("Lengvas")], ["town", L("3D miestas")]] as const).map(([v, n]) => <button key={v} className={s.play === v ? "on" : ""} aria-pressed={film ? s.play === v : undefined} onClick={() => { if (s.play !== v) switchPlayMode(v); }}>{n}</button>)}</div>
        </div>
        {s.play !== "light" && <Toggle on={s.phoneCalls} onChange={(v) => set({ phoneCalls: v })} label={L("Skambučiai einant po miestą")} sub={L("Telefonas kartais suskamba, kai vaikštai.")} />}
        {s.play !== "light" && <Toggle on={s.textMessages} onChange={(v) => set({ textMessages: v })} label={L("Žinutės einant po miestą")} sub={L("Draugai kartais parašo trumpą žinutę.")} />}
        {s.play !== "light" && <Toggle on={s.cameraFollow} onChange={(v) => set({ cameraFollow: v })} label={L("Kamera seka personažą")} />}
        {s.play !== "light" && <Toggle on={picturesOn(s)} onChange={(v) => set({ scenes: v })} label={L("Iliustruotos scenos")} sub={L("Pokalbio metu vietoje 3D vaizdo rodomas piešinys, kuris keičiasi pagal pokalbio etapą. Per pokalbį perjungsi mažu paveikslėliu vaizdo kampe arba klavišu P.")} />}
        <div className="set-row">
          <div className="txt"><b>{L("Teksto dydis")}</b></div>
          <div className="seg" {...group(L("Teksto dydis"))}>{[1, 1.15, 1.3].map((z, i) => <button key={z} className={s.textSize === z ? "on" : ""} aria-pressed={film ? s.textSize === z : undefined} onClick={() => set({ textSize: z })}>{["A", "A+", "A++"][i]}</button>)}</div>
        </div>
        <div className="set-row">
          <div className="txt"><b id="settings-volume">{L("Garsumas")}</b></div>
          <input type="range" data-pad-adjust min={0} max={1} step={0.05} aria-labelledby="settings-volume" value={s.volume} onChange={(e) => { set({ volume: +e.target.value }); audio.volume = +e.target.value; }} style={{ width: 160 }} />
        </div>
        <div className="set-row">
          <div className="txt"><b>{L("Garsai")}</b><span>{L("Žingsniai, jūra, miestelio garsai – tyliau už balsus.")}</span></div>
          <input type="range" data-pad-adjust min={0} max={1} step={0.05} value={s.sounds} aria-label={L("Garsai")} onChange={(e) => { set({ sounds: +e.target.value }); audio.sounds = +e.target.value; if (+e.target.value > 0) audio.sfx("pop"); }} style={{ width: 160 }} />
        </div>
        {IOS_AUDIO_RECOVERY && isIOSAudioDevice() && <div data-audio-diagnostics>
          <Toggle on={audioLog} onChange={(on) => setAudioLog(setRecoveryLogOptIn(on))} label={EDITION.helper === "lt" ? "Fiksuoti garso sutrikimus" : "Log audio interruptions"} />
          {audioLog && <button className="btn ghost small" onClick={downloadAudioLog}>{EDITION.helper === "lt" ? "Atsisiųsti garso žurnalą" : "Download audio log"}</button>}
        </div>}
        {s.play !== "light" && STYLES_ENABLED && <div className="set-row">
          <div className="txt"><b>{L("Pasaulio stilius")}</b><span>{L("Bandomieji 3D miesto stiliai. Pakeitus puslapis persikrauna.")}</span></div>
          <div className="seg" {...group(L("Pasaulio stilius"))}>{([["blocks", L("Kaladėlės")], ["toon", L("Animacija")], ["storybook", L("Iliustracija")], ["realistic", L("Tikroviškas")], ["cinematic", L("Kaip kine")]] as const).map(([v, n]) => (
            <button key={v} className={activeStyle === v ? "on" : ""} aria-pressed={film ? activeStyle === v : undefined} onClick={() => {
              const u = new URL(location.href), forced = u.searchParams.has("style");
              if (s.worldStyle === v && !forced) return;
              game?.savePlace?.();
              set({ worldStyle: v });
              u.searchParams.delete("style");
              setTimeout(() => forced ? location.replace(u.href) : location.reload(), 200);
            }}>{n}</button>
          ))}</div>
        </div>}
        {s.play !== "light" && <div className="set-row">
          <div className="txt"><b>{L("Grafika")}</b><span>{L("„Paprasta“ – jei kompiuteris lėtas.")}</span></div>
          <div className="seg" {...group(L("Grafika"))}>{(["high", "low"] as const).map((q) => <button key={q} className={s.quality === q ? "on" : ""} aria-pressed={film ? s.quality === q : undefined} onClick={() => { set({ quality: q }); game?.setQuality(q); }}>{q === "high" ? L("Graži") : L("Paprasta")}</button>)}</div>
        </div>}
        {profile && (
          <div className="set-row">
            <div className="txt"><b>{L("Pasimatymas (daina 84)")}</b><span>{L("Su kuo eini į pasimatymą.")}</span></div>
            <div className="seg" {...group(L("Pasimatymas (daina 84)"))}>{[["emma", NPCS.emma?.name ?? "Emma"], ["sam", NPCS.sam?.name ?? "Sam"]].map(([id, n]) => <button key={id} className={partner === id ? "on" : ""} aria-pressed={film ? partner === id : undefined} onClick={() => useStore.getState().updateProgress((p) => { if (p.profile) p.profile.datePartner = id; })}>{n}</button>)}</div>
          </div>
        )}
        <div className="info-box">
          <b><InlineIcon name="mic" /> {L("Kalbėjimas.")}</b> {speechSupported() ? L("Tavo naršyklė moka atpažinti kalbą.") : whySpeechOff() ?? L("Ši naršyklė neturi balso atpažinimo (pvz., Firefox) – atsakymus gali rašyti. Balsui naudok Chrome, Edge arba Safari.")}{" "}
          {speechSupported() && (s.onDevice && local === "available"
            ? L("Anglų kalba atpažįstama šiame įrenginyje – garsas niekur nesiunčiamas ir veikia be interneto.")
            : L("Kalbą atpažįsta pati naršyklė, dažniausiai savo gamintojo serveriuose (Chrome – Google, Edge – Microsoft, Safari – Apple): taip geriausiai suprantamas akcentas. Tau ir žaidimui tai nieko nekainuoja, bet reikia interneto."))}
          {s.onDevice && (local === "downloadable" || local === "downloading") && <> {L("Kad atpažinimas vyktų šiame įrenginyje, Chrome turi atsisiųsti anglų kalbą.")} <button className="btn small" onClick={async () => { const ok = await installLocal(); setLocal(await refreshLocalState()); useStore.getState().toast({ kind: ok ? "success" : "info", title: ok ? L("Įdiegta!") : L("Nepavyko įdiegti"), body: ok ? L("Atpažinimas vyks šiame įrenginyje.") : L("Bus naudojamas naršyklės internetinis atpažinimas.") }); }}>{L("Įdiegti anglų kalbą")}</button></>}
          <br />{Lx("Žaidimas nenaudoja jokio mokamo dirbtinio intelekto: visi pokalbiai ir balsų įrašai paruošti iš anksto. Jei nenori kalbėti į mikrofoną, visada gali rašyti {keyboard}.", { keyboard: <InlineIcon name="keyboard" label={L("klaviatūra")} /> })}
        </div>
        {import.meta.env.BASE_URL === "/zaidimas/" && <div className="set-row"><a className="btn ghost small" href="/atsisiuntimai" target="_top">{L("Atsisiuntimai ir failų pašalinimas")}</a></div>}
        <div className="set-row">
          <div className="txt"><b>{L("Pradėti iš naujo")}</b><span>{L("Ištrina šios naršyklės išsaugotą progresą.")}</span></div>
          <button className="btn ghost small" data-pad-no-default onClick={() => {
            if (!confirm(L("Tikrai ištrinti progresą?"))) return;
            useStore.getState().updateProgress((p) => {
              // (all the learner did, also the cave, the games, the street and the hints already shown; only the settings and the course's counts stay, without the games begun: those are stamps in the passport)
              const { settings, play } = p;
              for (const key of Object.keys(p) as (keyof Progress)[]) delete (p as Partial<Progress>)[key];
              Object.assign(p, emptyProgress(), { settings, play: play && { ...play, games: {} } });
            });
            clearPhotos();
            // (the town runs on until the new page is there: it would write down its place once more, and whoever starts next would stand there, without the flight)
            useStore.setState({ updateProgress: () => {} });
            location.reload();
          }}>{L("Ištrinti")}</button>
        </div>
      </div>
    </div>
  );
}
