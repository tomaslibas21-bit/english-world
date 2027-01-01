import { L } from "./i18n";
import { Cinema } from "./Cinema";
import { GameExit } from "./kit/GameExit";
import { useRoad } from "../game/road/store";
import { RETURN_TO_ARCADE, useArcade } from "../game/arcade/mode";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { holdTownToasts, townRide, usesTownNotes, useStore, type HudState } from "../state/store";
import { townNote } from "../state/townNotes";
import { useReviewDay } from "./useReviewDay";
import { BackpackTool } from "./BackpackTool";
import { SectionHelpButton, useSectionHelp } from "./sectionHelp";
import { useSurf } from "../game/surf/store";
import { useBarista } from "../game/barista/store";
import { useGoFish } from "../game/gofish/store";
import { getSurfOverlay } from "./surfOverlay";
import { BaristaOffer, BaristaOverlay } from "./Barista";
import { GoFishOffer, GoFishOverlay } from "./GoFish";
import { ROAD_UI } from "../content/road";
import { ASK_WAY_SITUATION } from "../content/ask-way-lines";
import { game } from "../game/gameRef";
import { coach } from "../game/coach";
import { WORLD, SEA_Z } from "../game/world/layout";
import { LIGHTHOUSE_ISLAND } from "../game/world/island";
import { SITUATION_BY_ID } from "../content/situations/catalog";
import { LOCATIONS } from "../content/locations";
import { NPCS } from "../content/npcs";
import { SitIcon } from "./SitIcon";
import { sitProgress, stars } from "../state/progress";
import { Icon, InlineIcon, Stars, splitLead, type IconName } from "./icons";
import { isPhone } from "./objective";
import { FirstPassport, firstPassport } from "./FirstPassport";
import { ObjectiveArrow } from "./ObjectiveArrow";
import { drawIslandMap, drawRideMarks, drawSurfMark } from "./mapMarks";
import { switchPlayMode } from "./playMode";
import { useCards, dueCards } from "../state/cards";
import { LyricStrip, RadioMenuLamp, RadioSetLayer, RadioTool } from "./Radio";
import { radio, useRadio } from "../radio";
import { useScenePlayback } from "./SceneRadio";
import { DirectionsCard, PhotoChip, PhotoTargetCard, PhotoTalkShortcut, PhotoWalkOverlay, QuestArrival, photoWalkTalkLabel } from "./PhotoWalk";
import { useTownQuests } from "../game/photowalk/store";
import { Guide } from "./Guide";
import { TownToast, useTownToast } from "./Toasts";
import { useStreet } from "../game/street/StreetLife";
import { StreetCard } from "./street/StreetCard";
import { StreetBubbles } from "./street/StreetBubbles";
import { PhoneRing } from "./PhoneRing";
import { TextArrival } from "./TextArrival";
import { ReactBubble } from "./ReactBubble";
import { unreadTexts } from "../game/phone/texts";
import { useFilmLook } from "./filmLook";
import { portraitToolbarRows, toolbarColumns } from "./toolbarLayout";
import { getRoadOverlay } from "./roadOverlay";
import { getSeaOverlay } from "./seaOverlay";
import { useScreen } from "./useScreen";
import "./light.css";
import "./townPhone.css";

/** Inside English Master (VITE_BACK_URL, e.g. "/"): the way back to the course site. */
export const COURSE_URL = import.meta.env.VITE_BACK_URL as string | undefined;

function unreadTextSuffix(unread = 0) {
  return unread ? `, ${unread} neperskaitytos žinutės` : "";
}

function ToolButton({ icon, title, panel, hotkey, badge, unread }: { icon: IconName; title: string; panel: "scenarios" | "map" | "journal" | "phone" | "settings"; hotkey?: string; badge?: number; unread?: number }) {
  return (
    <button className="icon-btn" data-pad-tool={panel} onClick={() => useStore.getState().setHud({ panel })} title={title} aria-label={(badge ? `${title} (${badge})` : title) + unreadTextSuffix(unread)}>
      <Icon name={icon} size={25} />{hotkey && <span className="key" aria-hidden>{hotkey}</span>}
      {!!badge && <span className="due-badge" aria-hidden>{badge}</span>}
    </button>
  );
}

/** How many saved cards are due for review today. */
export function useDueCards(): number {
  const cards = useCards((c) => c.cards);
  const now = useReviewDay();
  return useMemo(() => dueCards(cards, now).length, [cards, now]);
}

const TaxiOverlay = lazy(() => import("./Taxi").then(({ TaxiOverlay }) => ({ default: TaxiOverlay })));
const BilliardsOverlay = lazy(() => import("./Billiards").then(({ BilliardsOverlay }) => ({ default: BilliardsOverlay })));
const ArcadeOverlay = lazy(() => import("./Arcade"));
const GymOverlay = lazy(() => import("./Gym"));
const KaraokeOverlay = lazy(() => import("./KaraokePicker").then(({ KaraokeOverlay }) => ({ default: KaraokeOverlay })));
const modeOverlays: Record<string, ComponentType<{ touch: boolean }>> = {
  photowalk: PhotoWalkOverlay, taxi: TaxiOverlay, barista: BaristaOverlay, gofish: GoFishOverlay, billiards: BilliardsOverlay,
  gym: GymOverlay, karaoke: KaraokeOverlay,
};
const CaveHud = lazy(() => import("./Cave"));
const LizzieMeeting = lazy(() => import("./LizzieMeeting"));

type Screen = ReturnType<typeof useScreen>;

export function Hud() {
  const hud = useStore((s) => s.hud);
  const inConversation = useStore((s) => s.conv.active);
  const screen = useScreen();
  const layout = screen.sidewaysPhone ? "sideways" : screen.portraitPhone ? "portrait" : "full";
  const loadingCabinet = useRoad((s) => s.loadingCabinet);
  const arcadeHandoff = useArcade((s) => !!s.handoff);
  const surfing = useSurf((s) => s.active);
  const surfPicking = useSurf((s) => s.picking);
  const baristaOffer = useBarista((s) => s.offered);
  const goFishOffer = useGoFish((s) => s.offered);
  const surfUi = surfing || surfPicking ? getSurfOverlay() : undefined;
  const inTown = !inConversation && !hud.flight && !surfing && !hud.modeScreen;
  const inCave = hud.minimap.zone === "gruta";
  const ride = townRide(hud.ride);
  const riding = ride !== null;
  const questHud = inTown && !hud.ride && !hud.panel && !surfPicking;
  const arrival = useStore((s) => firstPassport(s.hud, s.progress));
  const taskId = hud.objective?.followUp ? hud.objective.title : hud.objective?.sitId ?? null;
  const toast = useTownToast();
  const queuedToast = useStore((s) => {
    const next = s.townToasts[0]?.toast;
    return usesTownNotes(s) && townNote(s.hud) === "toast" && !!next && !next.rideHint && (next.kind === "tip" || !!next.phrase);
  });
  const directionsToast = toast?.kind === "stamp" && toast.sitId === ASK_WAY_SITUATION;
  const directions = useTownQuests((s) => questHud && !directionsToast ? s.directions?.id : undefined);
  const narrow = useNarrowHud();
  const streetCard = useStreet((s) => s.moment !== null) && !hud.panel;
  const portrait = screen.portraitPhone;
  const [phoneDrawerOpen, setPhoneDrawerOpen] = useState(false);
  const sidewaysToast = screen.sidewaysPhone && !inCave && queuedToast;
  const phoneToast = (narrow && toast !== null) || sidewaysToast;
  const photoActive = useStore((s) => s.progress.photoWalk?.status === "on" || s.progress.photoWalk?.status === "found");
  const photoHelp = useTownQuests((s) => s.help);
  const scenePlayback = useScenePlayback();
  const readingBoard = layout !== "full" && questHud && hud.prompt?.kind === "read";
  const cinemaPlaying = hud.modeScreen?.id === "cinema";
  const approachingSeat = hud.prompt?.kind === "cinema" && hud.prompt.foldTask !== false;
  const taskContext = questHud && approachingSeat ? "cinema"
    : questHud && hud.prompt?.foldTask ? "box-office" : null;
  const task = useTaskCard(taskId, inTown && !hud.panel && !photoActive, layout, { directions, phoneToast, scenePlayback: portrait && scenePlayback, readingBoard, taskContext });
  const deferToast = sidewaysToast && task.openedDuringToast && !phoneDrawerOpen && !streetCard && !taskContext;
  useLayoutEffect(() => {
    if (!deferToast) return;
    holdTownToasts(true);
    return () => holdTownToasts(false);
  }, [deferToast]);
  if (inConversation) return <Fade />;
  // the first visit's flight over the town has the screen to itself too: where one is, and what to do first
  if (hud.flight) return <div className="hud"><Flight /><Fade /></div>;
  // the surf lesson has the screen to itself: her line, the answers, the score, and the phone's controls
  if (surfing && surfUi) return (
    <div className={"hud" + (hud.showTouch ? " has-touch" : "")}>
      <surfUi.SurfOverlay toolbar={<><Toolbar {...screen} surf riding touch={hud.showTouch} /><RadioSetLayer /></>} />
      <Fade />
    </div>
  );
  if (cinemaPlaying) return <div className="hud mode-hud" onKeyDown={keepKeysOnHudButtons}><Cinema /></div>;
  if (hud.modeScreen?.id === "lizzie-meeting") return (
    <div className="hud mode-hud"><Suspense><LizzieMeeting /></Suspense><Fade /></div>
  );
  if (hud.modeScreen?.kind === "menu") {
    const road = hud.modeScreen.id === "road";
    const sea = hud.modeScreen.id === "sea";
    const Overlay = road && loadingCabinet ? undefined : road ? getRoadOverlay() : sea ? getSeaOverlay() : modeOverlays[hud.modeScreen.id];
    const tools = hud.modeScreen.id !== "arcade" && !road && !sea && hud.modeScreen.id !== "barista" && hud.modeScreen.id !== "gofish" && hud.modeScreen.id !== "billiards" && hud.modeScreen.id !== "photowalk" && hud.modeScreen.id !== "gym" && hud.modeScreen.id !== "karaoke";
    return (
      <div className={"hud mode-hud" + (road ? " road-mode" : sea ? " sea-mode" : "") + (hud.showTouch ? " has-touch" : "")} onKeyDown={keepKeysOnHudButtons}>
        {(hud.modeScreen.id === "arcade" || hud.modeScreen.id === "billiards" && arcadeHandoff) && <Suspense><ArcadeOverlay /></Suspense>}
        {road && loadingCabinet && <div className="arcade-loading" data-pad-scope="road-status">
          <strong role="status">Įkeliama…</strong><GameExit corner autoFocus label={RETURN_TO_ARCADE} onClick={() => game?.modeExit()} />
        </div>}
        {(!hud.panel || sea) && Overlay && <Suspense fallback={hud.modeScreen.id === "billiards" && arcadeHandoff
          ? <div className="arcade-return-loading" data-pad-scope="billiards"><GameExit corner autoFocus label={RETURN_TO_ARCADE} onClick={() => game?.modeExit()} /></div>
          : hud.modeScreen.id === "gym" && hud.modeScreen.exitLabel
            ? <GameExit corner label={hud.modeScreen.exitLabel} data-gym-action="exit" aria-keyshortcuts="Escape" onClick={() => game?.modeExit()} /> : null}>
          <Overlay touch={hud.showTouch} />
        </Suspense>}
        {tools && <><Toolbar key={"tools-" + layout} {...screen} riding touch={hud.showTouch} /><RadioSetLayer /></>}
        {hud.showTouch && hud.ride && <TouchControls road={road} stickOnly={road || sea} />}
        <Fade />
      </div>
    );
  }
  const note = townNote(hud);
  const libraryArrival = hud.minimap.zone === "library" && note === "banner" ? hud.zoneBanner : null;
  const banner = !arrival && (!inCave || (!hud.caveStonePortrait && (!hud.glyph || hud.glyph.solved)))
    && hud.zoneBanner && note === "banner" && !libraryArrival && !(photoActive && photoHelp) ? splitLead(hud.zoneBanner.title) : null;
  const subtitle = hud.zoneBanner?.sub;
  const guideVisible = !photoActive && !hud.panel && note === "guide";
  const moving = hud.walking || riding;
  const kind = hud.prompt?.kind;
  const libraryDoorPrompt = kind === "library-enter" || kind === "library-exit";
  const repeatsTouchAction = hud.showTouch && (photoWalkTalkLabel(photoActive, hud.prompt) || (photoActive && kind === "bench") || kind === "read" || (hud.input === "touch"
    && hud.prompt?.touchLabel && !hud.prompt.lt && hud.prompt.touchLabel === touchActionText(hud.prompt)));
  const talk = kind === "talk";
  const step = hud.coach?.step;
  const compactGuide = portrait && (moving || talk) && step !== "walk" && step !== "list";
  const namedTalk = talk && hud.prompt?.label.startsWith("Kalbėtis: ") === true;
  const photoTalk = photoActive && !screen.portraitPhone && !screen.sidewaysPhone && !hud.showTouch && namedTalk;
  const zone = hud.minimap.zone;
  const target = hud.objective?.targetLoc ?? SITUATION_BY_ID[hud.objective?.sitId ?? ""]?.location;
  const libraryDoor = zone === "town" ? game?.doors.find((door) => door.loc === "library") : undefined;
  const nearLibrary = zone === "library" || (libraryDoor !== undefined
    && Math.hypot(hud.minimap.px - libraryDoor.outX, hud.minimap.pz - libraryDoor.outZ) < 4);
  const libraryContext = nearLibrary && target !== "library";
  const localOffer = talk || kind === "barista" || kind === "gofish" || kind === "billiards" || kind === "arcade" || kind === "karaoke" || baristaOffer || goFishOffer;
  const foldForContext = portrait && !hud.panel && ((talk && guideVisible && !hud.roadApproach)
    || (zone !== "town" && target !== undefined && target !== zone && localOffer));
  // A sideways phone keeps the task to one row unless it is opened by hand.
  const collapsed = !!hud.adReadingView || (guideVisible && hud.coach?.step === "walk" && !hud.coach.ok) || phoneDrawerOpen || streetCard || (task.contextCollapsed ?? task.sceneCollapsed ?? task.collapsedForNote
    ?? ((moving && !!hud.objective?.followUp) || (task.manual ?? (libraryContext || zone === "town-hall" || screen.sidewaysPhone || (portrait && zone === "pool-hall" && !!target && target !== zone) || (!task.fresh && (moving || foldForContext))))));
  return (
    <div className={"hud" + (hud.showTouch ? " has-touch" : "") + (inCave ? " in-cave" : "")} hidden={hud.panel === "noticeboard"} onKeyDown={keepKeysOnHudButtons}>
      <div className="hud-top">
        <div className={"objective-notes" + (inCave ? " cave-notes task-folded" : "") + (collapsed && !photoActive ? " task-folded" : "") + (hud.roadApproach ? " road-approach" : "")}>
          {inCave ? <Suspense><CaveHud phoneToast={phoneToast} /></Suspense>
            : photoActive ? <PhotoTargetCard />
            : arrival ? <FirstPassport hud={hud} label={"Nuvesk mane"} onWalk={() => game?.autoWalkToObjective()} />
            : <Objective key={taskId ?? "complete"} collapsed={collapsed} fresh={task.fresh && !hud.panel && !libraryContext}
              titleOnly={!!hud.adReadingView || phoneDrawerOpen || taskContext !== null} libraryContext={libraryContext && !phoneDrawerOpen}
              setCollapsed={hud.adReadingView ? undefined : task.setManual} />}
          {streetCard && portrait && <StreetCard compactChoices={screen.h <= 720} />}
          {banner && <div className="zone-banner"><h2>{banner.icon && <Icon name={banner.icon} size="0.8em" className="zb-ico" />}{banner.rest}</h2>{subtitle && splitLead(subtitle).rest.trim() !== banner.rest.trim() && <p>{subtitle}</p>}</div>}
          {!hud.panel && hud.phoneCard && <PhoneRing id={hud.phoneCard} />}
          {!hud.panel && hud.textArrival && <TextArrival id={hud.textArrival} />}
          {!photoActive && <Guide visible={guideVisible} compact={compactGuide} />}
          <TownToast toast={deferToast ? null : toast} />
          {directions && <DirectionsCard />}
        </div>
        <Minimap {...screen} arrival={libraryArrival} />
      </div>
      <Toolbar key={"tools-" + layout} {...screen} riding={riding} touch={hud.showTouch} photoWalk={photoActive} hint={guideVisible} onPhoneDrawerChange={setPhoneDrawerOpen} />
      <RadioSetLayer />
      {streetCard && !portrait && <StreetCard compactChoices={screen.sidewaysPhone} />}
      {!hud.panel && <StreetBubbles />}
      {!hud.panel && <LyricStrip sidewaysPhone={screen.sidewaysPhone} />}
      {!hud.panel && hud.reaction && <ReactBubble key={hud.reaction.id} line={hud.reaction} />}
      {/* (on a phone the way out of a car is the round button itself: no second label over it) */}
      {hud.prompt && !hud.panel && !repeatsTouchAction && !(hud.showTouch && hud.prompt.kind === "out") && (
        photoTalk ? <PhotoTalkShortcut prompt={hud.prompt} input={hud.input} onClick={() => activatePrompt(hud.prompt)} />
        : <button key={hud.prompt.adSpotId} className={"prompt" + (hud.showTouch ? " touch" : "") + (kind === "library" || kind === "library-stand" ? " library-prompt" : "") + (libraryDoorPrompt ? " library-door-prompt" : "") + (kind === "arcade" ? " cabinet-prompt" : "")} lang={libraryDoorPrompt ? "lt" : undefined} data-library-stand={kind === "library-stand" || undefined}
          onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") event.stopPropagation(); }} onClick={() => activatePrompt(hud.prompt)}>
          {hud.input !== "touch" && <kbd aria-hidden>{hud.input === "gamepad" ? "X" : hud.prompt.label === ROAD_UI.drive ? <Icon name="key" size={18} /> : "E"}</kbd>}
          <span className="prompt-text">{(hud.input === "touch" && hud.prompt.touchLabel) || hud.prompt.label}{hud.prompt.lt && <small lang="lt">{hud.prompt.lt}</small>}</span>
        </button>
      )}
      {riding && hud.rideStartedAt !== null && !hud.showTouch && (
        <RideKeys key={`${ride}-${hud.rideStartedAt}`} ride={hud.ride} startedAt={hud.rideStartedAt} hidden={!!hud.panel || guideVisible} />
      )}
      {hud.showTouch && <TouchControls />}
      {!hud.panel && <><BaristaOffer /><GoFishOffer /></>}
      {questHud && <><PhotoChip /><QuestArrival /></>}
      {surfPicking && surfUi && <surfUi.SurfPicker />}
      <Fade />
    </div>
  );
}

function useNarrowHud() {
  const [view] = useState(() => window.matchMedia("(max-width: 480px)"));
  const [narrow, setNarrow] = useState(view.matches);
  useLayoutEffect(() => {
    const update = () => setNarrow(view.matches);
    update();
    view.addEventListener("change", update);
    return () => view.removeEventListener("change", update);
  }, [view]);
  return narrow;
}

function useTaskCard(taskId: string | null, visible: boolean, layout: string, { directions, phoneToast, scenePlayback, readingBoard, taskContext }: {
  directions: string | undefined; phoneToast: boolean; scenePlayback: boolean; readingBoard: boolean;
  taskContext: "cinema" | "box-office" | null;
}) {
  const [state, setState] = useState<{ id: string | null; layout: string; manual: boolean | null; fresh: boolean }>({ id: taskId, layout, manual: null, fresh: false });
  const [sceneFold, setSceneFold] = useState<{ id: string | null; layout: string; collapsed: boolean } | null>(null);
  const [openedInContext, setOpenedInContext] = useState<typeof taskContext>(null);
  if (openedInContext && (openedInContext !== taskContext || taskId !== state.id || layout !== state.layout)) setOpenedInContext(null);
  if (scenePlayback && (!sceneFold || sceneFold.id !== taskId || sceneFold.layout !== layout)) setSceneFold({ id: taskId, layout, collapsed: true });
  else if (!scenePlayback && sceneFold) setSceneFold(null);
  const note = readingBoard ? "noticeboard" : directions ? `directions:${directions}` : phoneToast ? "toast" : null;
  const [openedDuringNote, setOpenedDuringNote] = useState<string | null>(null);
  if (openedDuringNote && (openedDuringNote !== note || taskId !== state.id || (directions && layout !== state.layout))) setOpenedDuringNote(null);
  // A manual choice belongs to one task and one way of holding the phone. Give the next task its pop when the card
  // is back on screen.
  if (taskId !== state.id) setState({ id: taskId, layout, manual: null, fresh: taskId !== null });
  else if (layout !== state.layout) setState({ ...state, layout, manual: null });
  useEffect(() => {
    if (!state.fresh || !visible) return;
    const timer = setTimeout(() => setState((current) => current.id === state.id ? { ...current, fresh: false } : current), 3000);
    return () => clearTimeout(timer);
  }, [state.id, state.fresh, visible]);
  function setManual(manual: boolean) {
    // Desk and seat choices belong to the current approach. Keep the town card's prior choice.
    if (taskContext) { setOpenedInContext(manual ? null : taskContext); return; }
    // A scene's temporary fold never overwrites the task card's existing manual state.
    if (scenePlayback) { setSceneFold({ id: taskId, layout, collapsed: manual }); return; }
    if (!directions && !readingBoard) setState((current) => ({ ...current, manual }));
    setOpenedDuringNote(manual ? null : note);
  }
  return { ...state, contextCollapsed: taskContext === null ? null : openedInContext !== taskContext,
    sceneCollapsed: scenePlayback ? sceneFold?.collapsed ?? true : null,
    collapsedForNote: note === null ? null : openedDuringNote !== note,
    openedDuringToast: note === "toast" && openedDuringNote === note, setManual };
}

// Enter and Space belong to a button reached by keyboard, even while the game is listening for movement.
function activateHudButton(e: KeyboardEvent<HTMLElement>) {
  if ((e.key === "Enter" || e.key === " ") && (e.target as HTMLElement).matches(".minimap, :focus-visible")) e.stopPropagation();
}

// The same for the town's tools and the radio set, which opens over the town at the HUD's level.
function keepKeysOnHudButtons(e: KeyboardEvent<HTMLElement>) {
  if ((e.key === "Enter" || e.key === " ") && (e.target as HTMLElement).matches(":is(.toolbar, .radio-set, .street-card, .coach, .directions-card, .objective-card, .street-bubble) :focus-visible, .street-bubble:focus-visible, :is(.photo-controls, .photo-sheet) button, .photo-finder-exit")) e.stopPropagation();
}

/** The town's tools. On a phone (upright or sideways) they always fold behind one round menu button; on a computer
 *  they also fold in the realistic look, during the photo walk, at a wheel, at the helm or in a mini-game. Opened, the drawer is the fewest even columns that fit
 *  above the controls, the right column first (`toolbarColumns`): one column wherever it fits. */
function Toolbar({ w, h, portraitPhone, sidewaysPhone, riding, touch, hint = false, surf = false, photoWalk = false, onPhoneDrawerChange }: Screen & {
  riding: boolean; touch: boolean; hint?: boolean; surf?: boolean; photoWalk?: boolean; onPhoneDrawerChange?: (open: boolean) => void;
}) {
  const due = useDueCards();
  const missedCalls = useStore((s) => Object.keys(s.progress.phone?.missed ?? {}).length);
  const unread = useStore((s) => unreadTexts(s.progress.texts));
  const hasRadio = useRadio((s) => s.available);
  const radioOpen = useRadio((s) => s.open);
  const canHonk = useStore((s) => s.hud.ride === "car" || s.hud.ride === "taxi");
  const hasHelp = useSectionHelp();
  const panel = useStore((s) => s.hud.panel);
  const prompt = useStore((s) => s.hud.prompt?.kind);
  // (`hint`: the town's guide is on screen; the hint that points at the list opens the menu while it shows)
  const listHint = useStore((s) => s.hud.coach?.step === "list" && !s.hud.coach.ok && !s.hud.walking && !s.hud.ride) && hint;
  const phone = portraitPhone || sidewaysPhone;
  const photoMenu = photoWalk && !phone;
  // (in the realistic look nine round buttons stood before the town: there, too, they wait behind one, each with its name. Only the radio stays out while it plays)
  const film = useFilmLook();
  const filmMenu = film && !phone && !riding && !surf && !photoMenu;
  const radioOn = useRadio((s) => s.on);
  const folds = phone || riding || photoMenu || filmMenu;
  // The surf header reserves one toolbar slot. In rides and other modes the radio sits above Menu.
  const radioStack = riding && !surf && !photoMenu && hasRadio;
  const radioInDrawer = (phone || surf || photoMenu || (filmMenu && !radioOn)) && !radioStack;
  const toolbar = useRef<HTMLDivElement>(null);
  const fitLimit = useRef<HTMLDivElement>(null);
  const hornInMenu = canHonk && !touch;
  const rows = portraitToolbarRows({ hasHelp, hasRadio: hasRadio && radioInDrawer, hasCourse: !!COURSE_URL });
  const single = rows.single + Number(hornInMenu);
  const split = Math.ceil(single / 2);
  const [maxRows, setMaxRows] = useState(single);
  useLayoutEffect(() => {
    const bar = toolbar.current, limit = fitLimit.current;
    if (!folds || !bar || !limit) return;
    const controls = (surf ? bar.closest(".hud")! : bar.parentElement!).querySelectorAll<HTMLElement>(surf ? ".surf-pad" : ".prompt, .jump-btn, .act-btn");
    const update = () => {
      const style = getComputedStyle(bar);
      const size = parseFloat(style.getPropertyValue("--tool-size"));
      const gap = parseFloat(style.getPropertyValue("--tool-gap"));
      const bounds = bar.getBoundingClientRect();
      // (a list of names beside its button: lower rows, and nothing under it to keep clear of)
      if (filmMenu) { setMaxRows(Math.max(1, Math.floor((limit.getBoundingClientRect().bottom - bounds.top - 24) / 46))); return; }
      const top = bounds.bottom + gap;
      let bottom = limit.getBoundingClientRect().bottom;
      for (const control of controls) bottom = Math.min(bottom, surf ? control.getBoundingClientRect().top : control.offsetTop);
      // Count the rows that end above the controls, with room to tap them.
      setMaxRows(Math.max(1, Math.floor((bottom - top - (portraitPhone ? 12 : 8) + gap) / (size + gap))));
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(limit);
    observer?.observe(bar);
    for (const control of controls) observer?.observe(control);
    update();
    return () => observer?.disconnect();
  }, [folds, filmMenu, portraitPhone, w, h, touch, prompt, panel, riding, single, surf, radioStack]);
  const columns = toolbarColumns(single, portraitPhone && !radioStack ? Math.max(maxRows, split) : maxRows);
  const toolColumns = columns.flatMap((count, column) => Array<number>(count).fill(column + 1));

  const [menuOpen, setMenuOpen] = useState(false);
  const open = folds && !panel && !(phone && radioOpen) && (menuOpen || listHint);
  useLayoutEffect(() => {
    onPhoneDrawerChange?.(phone && open);
    return () => onPhoneDrawerChange?.(false);
  }, [phone, open, onPhoneDrawerChange]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    const hint = useStore.getState().hud.coach;
    if (hint?.step === "list" && !hint.ok) coach.next();
  }, []);
  const keepOpen = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(function fold() {
      if (document.documentElement.dataset.look === "film" && toolbar.current?.querySelector(":focus-visible")) {
        timer.current = setTimeout(fold, 5000);
      } else setMenuOpen(false);
    }, filmMenu ? 10000 : 5000);
  }, [filmMenu]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      const target = e.target as Element;
      if (toolbar.current?.contains(target)) return;
      // The guide's buttons dismiss their own hint when the tap finishes.
      if (target.closest?.(".coach-row")) setMenuOpen(false);
      else closeMenu();
    };
    const drawer = toolbar.current;
    const escape = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.documentElement.dataset.look === "film") {
        e.preventDefault();
        e.stopPropagation();
        drawer?.querySelector<HTMLButtonElement>(".ride-menu")?.focus({ preventScroll: true });
      }
      closeMenu();
    };
    drawer?.addEventListener("padfocus", keepOpen);
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", escape, true);
    return () => {
      drawer?.removeEventListener("padfocus", keepOpen);
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("keydown", escape, true);
    };
  }, [open, closeMenu, keepOpen]);
  useEffect(() => {
    if (open && menuOpen) keepOpen();
    return () => clearTimeout(timer.current);
  }, [open, menuOpen, keepOpen]);
  useLayoutEffect(() => {
    if (!folds) setMenuOpen(false);
    else if (panel || (phone && radioOpen)) {
      if (panel !== "phrasebook") closeMenu();
      if (panel && radioOpen) radio.setOpen(false);
    }
  }, [folds, phone, panel, radioOpen, closeMenu]);

  const course = COURSE_URL && <a className="icon-btn course-link" href={COURSE_URL} title="Grįžti į kursą" aria-label="Grįžti į kursą"><Icon name="home" size={25} /></a>;
  const actions = [
    ...(hornInMenu ? [<HornButton key="horn" />] : []),
    <ToolButton key="scenarios" icon="clapper" title="Visos situacijos" panel="scenarios" />,
    <ToolButton key="map" icon="map" title={surf ? "Žemėlapis" : "Žemėlapis (M)"} panel="map" hotkey={surf ? undefined : "M"} />,
    <ToolButton key="journal" icon={phone ? "clipboard" : "journal"} title={surf ? "Užduotys" : "Užduotys (J)"} panel="journal" hotkey={surf ? undefined : "J"} />,
    <ToolButton key="phone" icon="smartphone" title={surf ? "Telefonas" : "Telefonas (P)"} panel="phone" hotkey={surf ? undefined : "P"} badge={missedCalls + unread} unread={unread} />,
    <BackpackTool key="phrasebook" due={due} />,
    <ToolButton key="settings" icon="settings" title={surf ? "Nustatymai" : "Nustatymai (Esc)"} panel="settings" />,
    ...(hasHelp ? [<SectionHelpButton key="help" />] : []),
  ];
  const lightMode = (
    <button className="icon-btn light-mode-btn" onClick={() => switchPlayMode("light")} title="Lengvas režimas" aria-label="Lengvas režimas">
      <span aria-hidden>LR</span>
      <span className="toolbar-tooltip" aria-hidden>Lengvas režimas</span>
    </button>
  );
  const className = "toolbar" + (hasRadio ? " has-radio" : "") + (surf ? " surf-toolbar" : "") + (photoMenu ? " photo-toolbar" : "") + (filmMenu ? " film-menu" : "");
  if (!folds) return (
    <div className={className} data-pad-toolbar onKeyDown={activateHudButton}>
      <div className="toolbar-tools">{course}{actions}</div>
      <div className="toolbar-extra"><RadioTool />{lightMode}</div>
    </div>
  );
  const slot = (item: ReactNode, index: number) => (
    <div className="drawer-tool" key={index} style={{ "--tool-column": toolColumns[index] } as CSSProperties}>{item}</div>
  );
  const radioSlots = radioInDrawer && hasRadio ? 1 : 0;
  return (
    <div ref={toolbar} onKeyDown={activateHudButton}
      className={className + " in-ride folds" + (radioStack ? " ride-radio-stack" : "") + (phone ? " phone-menu" : "") + (portraitPhone ? " portrait-toolbar" : "") + (open ? " menu-open" : "") + (columns.length === 2 ? " two-columns" : "")}>
      <button className="icon-btn ride-menu" title="Meniu" aria-label={"Meniu" + unreadTextSuffix(open ? 0 : unread)} aria-expanded={open} aria-controls="town-tools"
        onClick={() => {
          if (open) closeMenu();
          else {
            if (phone && radioOpen) radio.setOpen(false);
            if (surf) game?.modeAction("surf", "clear");
            setMenuOpen(true);
          }
        }}>
        <Icon name="menu" size={25} />
        {!!due && !open && <span className="due-badge" aria-hidden>{due}</span>}
        {!!unread && !open && <span className="unread-badge" aria-hidden><Icon name="mail" size={12} /></span>}
        {phone && radioInDrawer && !open && !radioOpen && <RadioMenuLamp />}
      </button>
      <div className="toolbar-fit-limit" ref={fitLimit} aria-hidden />
      <div className="toolbar-drawer" id="town-tools" data-pad-scope={open ? "drawer" : undefined} inert={!open} style={{ "--drawer-rows": columns[0] } as CSSProperties} onPointerDown={menuOpen ? keepOpen : undefined} onClick={menuOpen ? (filmMenu ? closeMenu : keepOpen) : undefined} onPointerMove={menuOpen && filmMenu ? keepOpen : undefined}>
        <div className="toolbar-tools">
          <div className="toolbar-actions">{actions.map(slot)}</div>
          {radioInDrawer && slot(<RadioTool phone={!filmMenu} />, actions.length)}
        </div>
        <div className="toolbar-shortcuts">
          {slot(lightMode, actions.length + radioSlots)}
          {course && slot(course, actions.length + radioSlots + 1)}
        </div>
      </div>
      {!radioInDrawer && <div className="toolbar-extra"><RadioTool phone={phone} /></div>}
    </div>
  );
}

function RideKeys({ ride, startedAt, hidden }: { ride: HudState["ride"]; startedAt: number; hidden: boolean }) {
  const count = useStore((s) => s.progress.coach?.rides ?? 0);
  const [intro, setIntro] = useState(() => count <= 3 && Date.now() - startedAt < 8000);
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    if (!intro) return;
    const timer = setTimeout(() => setIntro(false), Math.max(0, startedAt + 8000 - Date.now()));
    return () => clearTimeout(timer);
  }, [intro, startedAt]);
  const expanded = intro || pinned || hovered;
  return (
    <div className="ride-keys" hidden={hidden} onMouseEnter={() => { if (!intro) setHovered(true); }} onMouseLeave={() => setHovered(false)}>
      {expanded && <div className="help-strip ride-strip" id="ride-key-help">
        {ride === "car" ? "Vairuok" : "Plauk"} <kbd><Icon name="arrowUp" size="1em" strokeWidth={2.25} label="aukštyn" /></kbd><kbd><Icon name="arrowDown" size="1em" strokeWidth={2.25} label="žemyn" /></kbd><kbd><Icon name="arrowLeft" size="1em" strokeWidth={2.25} label="kairėn" /></kbd><kbd><Icon name="arrowRight" size="1em" strokeWidth={2.25} label="dešinėn" /></kbd>
        {ride === "car" || ride === "boat" ? <> arba <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · stabdyti <kbd>Tarpas</kbd> · išlipti <kbd>E</kbd></> : <> · greičiau <kbd>Shift</kbd> · {ride === "dive" ? "išnirti" : "panerti"} <kbd>Tarpas</kbd></>}
      </div>}
      {!intro && <button className="ride-keys-chip" aria-expanded={expanded} aria-controls={expanded ? "ride-key-help" : undefined} onClick={() => setPinned(!pinned)} onKeyDown={activateHudButton}>
        <Icon name="keyboard" size={20} /> Klavišai
      </button>}
    </div>
  );
}

/** The first visit's flight over the town (game/flyover.ts): the town's name, one sentence of what to do first, and
 *  the way to cut it short: any key (Game.onKeyDown), or a tap anywhere. */
function Flight() {
  const touch = useStore((s) => s.hud.showTouch);
  return (
    <button className="flight" onClick={() => game?.endFlight?.()} aria-label="Praleisti">
      <span className="flight-words">
        <span className="flight-kicker">Sveiki atvykę!</span>
        <b>Maple Harbor</b>
        <span className="flight-first">Tavo lėktuvas ką tik nusileido. Pirmiausia – pasų kontrolė: prieik ir pasikalbėk angliškai.</span>
      </span>
      <span className="flight-skip">{touch ? "Bakstelėk – praleisti" : "Bet kuris klavišas – praleisti"}</span>
    </button>
  );
}

function Fade() {
  const fade = useStore((s) => s.hud.fade);
  const fadeOnFrames = useStore((s) => s.hud.fadeOnFrames);
  return <div className="fade" style={{ opacity: fade, transition: fadeOnFrames ? "none" : undefined }} />;
}

function Objective({ collapsed, fresh, titleOnly, libraryContext = false, setCollapsed }: {
  collapsed: boolean; fresh: boolean; titleOnly: boolean; libraryContext?: boolean; setCollapsed?: (collapsed: boolean) => void;
}) {
  const o = useStore((s) => s.hud.objective);
  const progress = useStore((s) => s.progress);
  const keepFocus = useRef(false);
  const focusToggle = useCallback((button: HTMLButtonElement | null) => {
    if (!button || !keepFocus.current) return;
    keepFocus.current = false;
    button.focus();
  }, []);
  function toggle(e: MouseEvent<HTMLButtonElement>) {
    if (!setCollapsed) return;
    keepFocus.current = e.detail === 0 && e.currentTarget.matches(":focus-visible");
    setCollapsed(!collapsed);
  }
  const title = o?.title ?? "Visos užduotys atliktos";
  const titleLt = o?.titleLt && <> <span lang="lt">· {o.titleLt}</span></>;
  // A conversation's own drawing stands before its title; a follow-up errand and "all done" keep the target.
  const situation = o && !o.followUp ? o.sitId : null;
  const sit = situation ? SITUATION_BY_ID[situation] : undefined;
  const phone = sit && isPhone(sit);
  const date = sit?.npc === "sam" || sit?.npc === "emma";
  const profile = progress.profile;
  const partner = date && NPCS[profile?.datePartner ?? (profile?.gender === "f" ? "sam" : "emma")]?.name;
  const destination = phone ? undefined : partner
    ? [partner, !o?.inside && o?.where].filter(Boolean).join(" · ")
    : sit && LOCATIONS[sit.location]?.kind === "outdoor" ? NPCS[sit.npc]?.name : o?.where;
  const place = (collapsed && o?.titleLt) || destination;
  const meters = o?.dist == null ? null : `${o.dist} m`;
  const distance = o?.dist != null && <span className="dist">
    {o.angle !== null && <ObjectiveArrow angle={o.angle} />}
    {!collapsed && !o.followUp && o.inside && o.dist < 4 ? "Čia pat!" : meters}
  </span>;
  const details = (place || distance) && <span className="objective-meta">
    {place && <span className="objective-destination">{place}</span>}{distance}
  </span>;
  if (collapsed) {
    return (
      <div className={"objective-card collapsed" + (libraryContext ? " library-task" : "")} data-pad-aux data-target-location={o?.targetLoc}>
        <button className="collapse-btn objective-summary" aria-expanded={false} aria-disabled={!setCollapsed || undefined}
          aria-label={titleOnly ? title : [title, place, meters].filter(Boolean).join(", ")} title={libraryContext ? title : undefined} ref={focusToggle} onClick={toggle}>
          {situation ? <SitIcon id={situation} size={libraryContext ? 24 : 18} className="objective-ico" /> : <Icon name="target" size={libraryContext ? 22 : 16} strokeWidth={2} />}
          {!libraryContext && <><span className="objective-title">{title}</span>{!titleOnly && details}<Icon name="chevronDown" size={16} strokeWidth={2} /></>}
        </button>
      </div>
    );
  }
  const fold = <button className="collapse-btn" ref={focusToggle} onClick={toggle} aria-label="Suskleisti" aria-expanded><Icon name="chevronUp" size={18} strokeWidth={2} /></button>;
  const className = "objective-card" + (fresh ? " fresh" : "");
  if (!o) {
    return (
      <div className={className} data-pad-aux>
        <div className="kicker">{title} <InlineIcon name="party" />{fold}</div>
        <p>Grįžk į bet kurią vietą ir pabandyk pasakyti kitaip – žmonės kaskart kalba šiek tiek skirtingai.</p>
      </div>
    );
  }
  const guide = <button className="btn small" onClick={() => game?.autoWalkToObjective()} title="G"><Icon name="walk" size={17} /> Nuvesk mane</button>;
  if (o.followUp) return (
    <div className={className} data-pad-aux data-target-location={o.targetLoc}>
      <div className="kicker">
        <span className="kicker-label"><Icon name="target" size={15} strokeWidth={2} /> Užduotis</span>
        {fold}
      </div>
      <h3>{o.title}</h3>
      <div className="row">
        {details}{guide}
      </div>
    </div>
  );
  const st = stars(sitProgress(progress, o.sitId));
  return (
    <div className={className} data-pad-aux>
      <div className="objective-head">
        <div className="kicker">
          <span className="kicker-label"><Icon name="target" size={15} strokeWidth={2} /> Užduotis</span>
          {st > 0 && <Stars n={st} size={14} />}
          {fold}
        </div>
        <SitIcon id={o.sitId} size={32} className="objective-ico" />
        <h3 lang="lt">{title}{titleLt}{sit && <> <span lang="en" className="en-title">· {sit.title.en}</span></>}</h3>
      </div>
      {o.goal && <p>{o.goal}</p>}
      <div className="row">
        {phone ? (
          <button className="btn small" onClick={() => useStore.getState().setHud({ panel: "phone" })}><Icon name="smartphone" size={17} /> Paskambinti</button>
        ) : (
          <>{details}{guide}</>
        )}
        <button className="btn ghost small" onClick={() => useStore.getState().setHud({ panel: "journal" })}>Kita užduotis</button>
      </div>
    </div>
  );
}

function Minimap({ w, h, arrival }: Screen & { arrival?: HudState["zoneBanner"] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLSpanElement>(null);
  const mm = useStore((s) => s.hud.minimap);
  const zoneName = useStore((s) => s.hud.glyph && !s.hud.glyph.solved ? "" : s.hud.zoneName);
  // Town rooms fold the round map into a place label. The cave has its own ground plan.
  const region = mm.zone === "gruta" ? mm.zone : game?.mapRegion?.(mm.px, mm.pz);
  const inside = mm.zone !== "town" && region !== "gruta";
  const place = useRef("");
  if (inside) place.current = zoneName;
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  // it glides only once it has been drawn: a map that appears indoors (the game opens in a room, the buttons come
  // back after a conversation) is the card at once
  const [live, setLive] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => requestAnimationFrame(() => setLive(true))); return () => cancelAnimationFrame(id); }, []);
  useLayoutEffect(() => {
    const el = card.current;
    if (!inside || !el) { setBox(null); return; }
    const name = el.querySelector("b")!, words = name.firstElementChild as HTMLElement;
    const measure = () => {
      // a name on two lines leaves its box as wide as it may be: hold the box to the words themselves (layout
      // sizes, which the card's arriving scale does not touch; a pixel to spare, for the rounding)
      name.style.width = "";
      const w = words.offsetWidth + 1;
      if (w > 1 && w < name.clientWidth) name.style.width = `${w}px`;
      setBox((b) => (b && b.w === el.offsetWidth && b.h === el.offsetHeight ? b : { w: el.offsetWidth, h: el.offsetHeight }));
    };
    measure();
    // again when the card's size changes (the text size setting, a turned phone) or its font arrives
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    document.fonts?.addEventListener?.("loadingdone", measure);
    return () => { ro?.disconnect(); document.fonts?.removeEventListener?.("loadingdone", measure); };
  }, [inside, zoneName, w, h, arrival]);
  useEffect(() => {
    const c = ref.current;
    const g = game?.groundCanvas;
    // indoors the last picture of the town stays on the canvas while it fades out
    if (!c || !g || inside) return;
    const x = c.getContext("2d")!;
    const S = 220;
    if (c.width !== S || c.height !== S) { c.width = S; c.height = S; }
    x.clearRect(0, 0, S, S);
    const PPM = g.width / (WORLD.maxX - WORLD.minX);
    const cave = game?.caveMapBounds;
    const view = cave ? cave.maxZ - cave.minZ + 12 : region === "slate-cove" ? 42 : 90;
    const px = cave ? 0 : mm.px, pz = cave ? (cave.minZ + cave.maxZ) / 2 : mm.pz;
    const west = px - view / 2, north = pz - view / 2;
    const playerX = (mm.px - west) / view, playerZ = (mm.pz - north) / view;
    if (region) c.dataset.player = `${playerX},${playerZ}`;
    else delete c.dataset.player;
    const sx = (west - WORLD.minX) * PPM;
    const sz = (north - (SEA_Z - 2)) * PPM;
    x.fillStyle = "#3f8fb5"; x.fillRect(0, 0, S, S);
    const shore = (SEA_Z + 1 - north) / view * S;
    if (shore < S) { x.fillStyle = "#86b866"; x.fillRect(0, Math.max(0, shore), S, S); }
    if (mm.zone === "town") x.drawImage(g, sx, sz, view * PPM, view * PPM, 0, 0, S, S);
    game?.drawRegionMap?.(x, west, north, S / view);
    const island = LIGHTHOUSE_ISLAND;
    if (mm.zone === "town" && island && Math.abs(island.center.x - mm.px) < view / 2 + 20 && Math.abs(island.center.z - mm.pz) < view / 2 + 12) {
      drawIslandMap(x, island, mm.px - view / 2, mm.pz - view / 2, S / view);
    }
    // target
    for (const [markX, markZ, color] of cave
      ? [[mm.questX, mm.questZ, "#249b9e"], [mm.exitX, mm.exitZ, "#ffb703"]] as const
      : [[mm.targetX, mm.targetZ, "#ffb703"]] as const) {
      if (markX === undefined || markZ === undefined) continue;
      const tx = (markX - west) / view * S, tz = (markZ - north) / view * S;
      const inside = tx > 10 && tx < S - 10 && tz > 10 && tz < S - 10;
      const cx = Math.max(12, Math.min(S - 12, tx)), cz = Math.max(12, Math.min(S - 12, tz));
      x.fillStyle = color; x.strokeStyle = "#fff"; x.lineWidth = 3;
      x.beginPath(); x.arc(cx, cz, inside ? 9 : 7, 0, Math.PI * 2); x.fill(); x.stroke();
    }
    // what one can take: the boats and the convertibles, where they are now
    if (mm.zone === "town" && game?.rideMarks) drawRideMarks(x, game.rideMarks(), mm.px, mm.pz, view, S);
    if (mm.zone === "town") drawSurfMark(x, mm.px, mm.pz, view, S);
    // player arrow
    x.save(); x.translate(playerX * S, playerZ * S); x.rotate(Math.PI - mm.heading);
    x.fillStyle = "#e63946"; x.strokeStyle = "#fff"; x.lineWidth = 3;
    x.beginPath(); x.moveTo(0, -12); x.lineTo(9, 10); x.lineTo(0, 5); x.lineTo(-9, 10); x.closePath(); x.stroke(); x.fill();
    x.restore();
  }, [mm, inside, region]);
  return (
    <button type="button" data-map={region} data-gates={mm.gates} className={"minimap" + (inside ? " inside" : "") + (live ? " live" : "") + (arrival ? " library-arrival" : "")}
      style={inside && box ? { width: box.w + 2, height: box.h + 2 } : undefined}
      onClick={() => useStore.getState().setHud({ panel: "map" })}
      onKeyDown={activateHudButton} title="Žemėlapis (M)" aria-label="Žemėlapis (M)">
      <canvas ref={ref} data-map={region} data-gates={mm.gates} />
      <span className="label">{inside ? "" : zoneName}</span>
      <span className="mm-card" ref={card} aria-hidden={!inside}>
        <span className="mm-ico"><Icon name={mm.zone === "library" ? "bookOpen" : "home"} size={21} strokeWidth={2} /></span>
        {!arrival && <small>Viduje</small>}
        <b><span lang={arrival ? "en" : undefined}>{arrival?.title ?? place.current}</span></b>
        {arrival?.sub && <span className="mm-arrival-sub" lang="lt">{arrival.sub}</span>}
        <span className="mm-go"><Icon name="map" size={18} strokeWidth={2} /></span>
      </span>
    </button>
  );
}

function HornButton({ touch }: { touch?: boolean }) {
  return <button className={touch ? "drive-horn" : "icon-btn"} data-pad-aux={touch || undefined} type="button" aria-label={ROAD_UI.horn}
    title={ROAD_UI.horn} onClick={() => game?.horn?.()}><Icon name="horn" size={23} /></button>;
}

/** A held brake lets go when its button leaves the screen (a call answered at the wheel): no release would reach it. */
function releaseBrakeOnRemove() {
  const currentGame = game;
  return () => currentGame?.hold(false);
}

function activatePrompt(prompt: HudState["prompt"]) {
  if (prompt?.adSpotId) game?.readAdSpot?.(prompt.adSpotId);
  else if (prompt) game?.interact();
}

function touchActionText({ kind, label, touchLabel }: NonNullable<HudState["prompt"]>) {
  switch (kind) {
    case "arcade": case "library": case "library-stand": case "library-enter": case "library-exit":
    case "passport": case "phonebooth": return undefined;
    case "listen": return "Klausyti";
    case "read": return touchLabel ?? label;
    case "talk": return "Kalbėti";
    case "exit": return "Išeiti";
    case "drive": return "Vairuoti";
    case "boat": return "Plaukti";
    case "out": return "Išlipti";
    case "climb": return "Užlipti";
    case "surf": return "Banglentė";
    case "paddle": return "Irkluoti";
    case "bench": case "taxi": case "barista": case "gofish": case "billiards": return label;
    case "gym":
      return touchLabel ?? L(label);
    default: return touchLabel || "Įeiti";
  }
}

function TouchControls({ road = false, stickOnly = false }: { road?: boolean; stickOnly?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const prompt = useStore((s) => s.hud.prompt);
  const photoActive = useStore((s) => s.progress.photoWalk?.status === "on" || s.progress.photoWalk?.status === "found");
  const actionText = photoWalkTalkLabel(photoActive, prompt) ?? (prompt && touchActionText(prompt));
  const libraryDoorPrompt = prompt?.kind === "library-enter" || prompt?.kind === "library-exit";
  const ride = useStore((s) => s.hud.ride);
  const fast = useStore((s) => s.hud.fast);
  useEffect(() => {
    const el = ref.current!;
    let id: number | null = null;
    // pushed to the edge: a run (the ring shows it; the game's own thresholds, Game.updatePlayer)
    let run = false;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const R = stickOnly ? Math.min(60, r.width / 2) : 60;
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      knob.current!.style.transform = `translate(${dx}px, ${dy}px)`;
      run = d / R > 0.9 || (run && d / R > 0.8);
      el.classList.toggle("run", run);
      const touch = e.pointerType === "touch" ? (e.type === "pointerdown" ? "start" : "move") : undefined;
      game?.setJoystick(dx / R, -dy / R, touch);
    };
    const stop = (released?: "release") => {
      id = null;
      if (knob.current) knob.current.style.transform = "";
      run = false;
      el.classList.remove("run");
      game?.setJoystick(0, 0, released);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId === id) stop(e.type === "pointerup" && e.pointerType === "touch" ? "release" : undefined);
    };
    const cancel = () => stop();
    const down = (e: PointerEvent) => {
      if (id !== null || e.button !== 0) return;
      e.preventDefault();
      id = e.pointerId; el.setPointerCapture(e.pointerId); move(e);
    };
    const noMenu = (e: Event) => e.preventDefault();
    const hidden = () => { if (document.hidden) stop(); };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("lostpointercapture", up); el.addEventListener("contextmenu", noMenu);
    window.addEventListener("blur", cancel); document.addEventListener("visibilitychange", hidden);
    return () => {
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.removeEventListener("lostpointercapture", up); el.removeEventListener("contextmenu", noMenu);
      window.removeEventListener("blur", cancel); document.removeEventListener("visibilitychange", hidden); stop();
    };
  }, [stickOnly]);
  const stick = <div className="joy" ref={ref}><div className="knob" ref={knob} /></div>;
  if (stickOnly) return stick;
  return (
    <>
      {stick}
      {/* the jump stays under the right thumb; with someone to talk to or a door to go through it moves over for that button
          (a second tap while in the air is a flip: every press goes to the game, which knows where the player is) */}
      {prompt && (actionText !== undefined || prompt.kind === "passport" || prompt.kind === "phonebooth") && (
        <button key={prompt.adSpotId} className="act-btn" style={prompt.kind === "gym" ? { fontSize: "min(0.95em, 16px)" } : undefined}
          onClick={() => activatePrompt(prompt)} onTouchEnd={prompt.kind === "out" || prompt.kind === "surf" ? (e) => {
            // Ending a second touch while holding the brake or stick may produce no click.
            e.preventDefault();
            const touch = e.changedTouches[0];
            if (touch && e.currentTarget.contains(document.elementFromPoint(touch.clientX, touch.clientY))) game?.interact();
          } : undefined} aria-label={prompt.kind === "read" ? prompt.label : prompt.kind === "phonebooth" ? prompt.touchLabel ?? prompt.label : prompt.kind === "passport" || prompt.kind === "listen" ? prompt.lt : undefined}>
          {prompt.kind === "passport" ? <Icon name="passport" size={30} /> : prompt.kind === "phonebooth" ? <Icon name="phoneCall" size={30} /> : actionText}
        </button>
      )}
      {(ride === "car" || ride === "taxi") && <HornButton touch />}
      {/* (at a wheel the same button is the brake, for as long as it is held; in the water, a dive and the way back up) */}
      {ride === "car" || ride === "boat" || ride === "taxi"
        ? <button ref={releaseBrakeOnRemove} className={"jump-btn brake-btn" + (prompt ? " beside" : "")} aria-label={road ? ROAD_UI.drift : "Stabdyti"} title={road ? ROAD_UI.drift : "Stabdyti"} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); game?.hold(true); }} onPointerUp={() => game?.hold(false)} onPointerCancel={() => game?.hold(false)} onLostPointerCapture={() => game?.hold(false)}><span aria-hidden>{road ? ROAD_UI.drift : fast ? L("DRIFT") : "STOP"}</span></button>
        : ride === "swim" || ride === "dive"
          ? <button className={"jump-btn" + (prompt ? " beside" : "")} aria-label={ride === "dive" ? "Išnirti" : "Panerti"} title={ride === "dive" ? "Išnirti" : "Panerti"} onPointerDown={(e) => { e.preventDefault(); game?.jump(); }}><Icon name={ride === "dive" ? "chevronUp" : "chevronDown"} size={34} strokeWidth={2.5} /></button>
          : ride === "surf"
            ? <button className={"jump-btn" + (prompt ? " beside" : "")} aria-label="Atsistoti" title="Atsistoti" onPointerDown={(e) => { e.preventDefault(); game?.jump(); }}><Icon name="chevronUp" size={34} strokeWidth={2.5} /></button>
          : prompt?.kind === "library-stand" ? null
          : <button className={"jump-btn" + (prompt ? " beside" : "") + (prompt?.kind === "library" ? " library-prompt-beside" : "") + (libraryDoorPrompt ? " library-door-prompt-beside" : "")} aria-label="Pašokti" title="Pašokti" onPointerDown={(e) => { e.preventDefault(); game?.jump(); }}><Icon name="chevronUp" size={34} strokeWidth={2.5} /></button>}
    </>
  );
}
