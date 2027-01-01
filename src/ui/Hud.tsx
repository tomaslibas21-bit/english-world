import { isPhoneDevice } from "../game/quality";
import { activityExitLabel, GameExit } from "./kit/GameExit";
import { useRoad } from "../game/road/store";
import { RETURN_TO_ARCADE, useArcade } from "../game/arcade/mode";
import { useReviewDay } from "./useReviewDay";
import { BackpackTool } from "./BackpackTool";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { ROAD_UI } from "../content/road";
import { holdTownToasts, townRide, usesTownNotes, useStore, type HudState } from "../state/store";
import { townNote } from "../state/townNotes";
import { SectionHelpButton, useSectionHelp } from "./sectionHelp";
import { useSurf } from "../game/surf/store";
import { useBarista } from "../game/barista/store";
import { useTownQuests } from "../game/photowalk/store";
import { ASK_WAY_SITUATION } from "../content/ask-way-lines";
import { FirstPassport, firstPassport } from "./FirstPassport";
import { ObjectiveArrow } from "./ObjectiveArrow";
import { PhotoChip, PhotoTargetCard, PhotoTalkShortcut, QuestArrival, photoWalkTalkLabel } from "./PhotoWalkHud";
import { game } from "../game/gameRef";
import type { Game } from "../game/Game";
import { coach } from "../game/coach";
import { CAVE_ZONE } from "../game/cave/groundsPlan";
import { SITUATION_BY_ID } from "../content/situations/catalog";
import { LOCATIONS } from "../content/locations";
import { NPCS } from "../content/npcs";
import { SitIcon } from "./SitIcon";
import { sitProgress, stars } from "../state/progress";
import { Icon, InlineIcon, Stars, splitLead, type IconName } from "./icons";
import { isPhone } from "./objective";
import { drawRideMarks } from "./mapMarks";
import { caveBounds, drawCaveBearing, drawCaveMap, drawTownMap, mapPoint, mapWindow } from "./worldMap";
import { switchPlayMode } from "./playMode";
import { useCards, dueCards } from "../state/cards";
import { LyricStrip, RadioMenuLamp, RadioSetLayer, RadioTool } from "./Radio";
import { radio, useRadio } from "../radio";
import { HL, L, Lx, TL } from "./i18n";
import { EDITION } from "../edition";
import { CaveCard, CaveExit } from "./Cave";
import { Guide } from "./Guide";
import { useTownToast } from "./Toasts";
import { useStreet } from "../game/street/StreetLife";
import { StreetCard } from "./street/StreetCard";
import { PhoneRing } from "./PhoneRing";
import { TextArrival } from "./TextArrival";
import { ReactBubble } from "./ReactBubble";
import { unreadTexts } from "../game/phone/texts";
import { useFilmLook } from "./filmLook";
import { portraitToolbarRows, toolbarColumns } from "./toolbarLayout";
import { getRoadOverlay } from "./roadOverlay";
import { getSeaOverlay } from "./seaOverlay";
import { useScreen } from "./useScreen";
import { openMap } from "./mapOpener";
import "./light.css";
import "./townPhone.css";
import { Cinema } from "./Cinema";
import { useCinema } from "../game/cinema/state";

/** Inside English Master (VITE_BACK_URL, e.g. "/"): the way back to the course site. */
export const COURSE_URL = import.meta.env.VITE_BACK_URL as string | undefined;

function ToolButton({ icon, title, panel, hotkey, badge, unread, shortcuts = true }: { icon: IconName; title: string; panel: "scenarios" | "map" | "journal" | "phone" | "settings"; hotkey?: string; badge?: number; unread?: number; shortcuts?: boolean }) {
  const label = shortcuts ? title : title.replace(/ \((?:M|J|P|Esc)\)$/, "");
  return (
    <button className="icon-btn" data-pad-tool={panel} data-map-tool={panel === "map" || undefined} onClick={(e) => panel === "map" ? openMap(e.currentTarget) : useStore.getState().setHud({ panel })} title={label} aria-label={(badge ? `${label} (${badge})` : label) + (unread ? `, ${unread} ${L("neperskaitytos žinutės")}` : "")}>
      <Icon name={icon} size={25} />{shortcuts && hotkey && <span className="key" aria-hidden>{hotkey}</span>}
      {!!badge && <span className="due-badge" aria-hidden>{badge}</span>}
      {!!unread && <span className="text-unread tool-unread" aria-hidden><Icon name="mail" size={12} /></span>}
    </button>
  );
}

/** How many saved cards are due for review today. */
export function useDueCards(): number {
  const cards = useCards((c) => c.cards);
  const now = useReviewDay();
  return useMemo(() => dueCards(cards, now).length, [cards, now]);
}

type Screen = ReturnType<typeof useScreen>;

/** The four arrow keys, for the hints at a wheel and in the water. */
const RIDE_ARROWS = () => <><kbd><Icon name="arrowUp" size="1em" strokeWidth={2.25} label={L("aukštyn")} /></kbd><kbd><Icon name="arrowDown" size="1em" strokeWidth={2.25} label={L("žemyn")} /></kbd><kbd><Icon name="arrowLeft" size="1em" strokeWidth={2.25} label={L("kairėn")} /></kbd><kbd><Icon name="arrowRight" size="1em" strokeWidth={2.25} label={L("dešinėn")} /></kbd></>;

const FriendMeeting = lazy(() => import("./FriendMeeting"));
const BilliardsOverlay = lazy(() => import("./Billiards").then(({ BilliardsOverlay }) => ({ default: BilliardsOverlay })));
const ArcadeOverlay = lazy(() => import("./Arcade"));
const GymOverlay = lazy(() => import("./Gym"));
const KaraokeOverlay = lazy(() => import("./KaraokePicker").then(({ KaraokeOverlay }) => ({ default: KaraokeOverlay })));
function cenoteTourOverlay() {
  return lazy<ComponentType<{ touch: boolean }>>(() => import("./CenoteTour").catch(() => {
    // The mode owner recovers the run. The next run can try loading the overlay again.
    modeOverlays["cenote-tour"] = cenoteTourOverlay();
    return { default: () => null };
  }));
}
const TaxiOverlay = lazy(() => import("./Taxi").then(({ TaxiOverlay }) => ({ default: TaxiOverlay })));
const PoolOverlay = lazy(() => import("./Pool").then(({ PoolOverlay }) => ({ default: PoolOverlay })));
const LoteriaOverlay = lazy(() => import("./Loteria").then(({ LoteriaOverlay }) => ({ default: LoteriaOverlay })));
const SurfOverlay = lazy(() => import("./Surf").then(({ SurfOverlay }) => ({ default: SurfOverlay })));
const SurfPicker = lazy(() => import("./Surf").then(({ SurfPicker }) => ({ default: SurfPicker })));
const BaristaOverlay = lazy(() => import("./Barista").then(({ BaristaOverlay }) => ({ default: BaristaOverlay })));
const BaristaOffer = lazy(() => import("./Barista").then(({ BaristaOffer }) => ({ default: BaristaOffer })));
const PhotoWalkOverlay = lazy(() => import("./PhotoWalk").then(({ PhotoWalkOverlay }) => ({ default: PhotoWalkOverlay })));
const DirectionsCard = lazy(() => import("./PhotoWalk").then(({ DirectionsCard }) => ({ default: DirectionsCard })));
const StreetBubbles = lazy(() => import("./street/StreetBubbles"));
const modeOverlays: Record<string, ComponentType<{ touch: boolean }>> = { photowalk: PhotoWalkOverlay, taxi: TaxiOverlay, barista: BaristaOverlay, pool: PoolOverlay, loteria: LoteriaOverlay, billiards: BilliardsOverlay, "cenote-tour": cenoteTourOverlay(), gym: GymOverlay, karaoke: KaraokeOverlay };

function comparePlaceName(name: string) {
  return name.replace(/["“”„‟«»‹›]/g, "").replace(/(^|\s)['‘’]|['‘’](?=\s|$)/g, "$1").replace(/\s+/g, " ").trim();
}

function ZoneBanner({ banner, subtitle, cafe }: { banner: ReturnType<typeof splitLead>; subtitle?: string; cafe: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const plate = ref.current;
    const tags = plate?.closest(".hud")?.parentElement?.querySelector(".tag-layer");
    if (!cafe || !plate || !tags) return;
    const covered = new Set<Element>();
    let frame = 0;
    const check = () => {
      const bounds = plate.getBoundingClientRect();
      const visible = bounds.width > 0 && bounds.height > 0 && getComputedStyle(plate).opacity !== "0";
      for (const tag of tags.querySelectorAll(".nametag")) {
        const rect = tag.getBoundingClientRect();
        const overlaps = visible && rect.width > 0 && rect.height > 0 &&
          rect.left < bounds.right && rect.right > bounds.left && rect.top < bounds.bottom && rect.bottom > bounds.top;
        if (overlaps && !covered.has(tag)) {
          covered.add(tag);
          tag.setAttribute("data-banner-covered", "");
        } else if (!overlaps && covered.delete(tag)) {
          tag.removeAttribute("data-banner-covered");
        }
      }
      frame = requestAnimationFrame(check);
    };
    check();
    return () => {
      cancelAnimationFrame(frame);
      for (const tag of covered) tag.removeAttribute("data-banner-covered");
    };
  }, [cafe]);
  const subtitleName = subtitle && comparePlaceName(subtitle);
  return <div ref={ref} className="zone-banner">
    <h2>{banner.icon && <Icon name={banner.icon} size="0.8em" className="zb-ico" />}{banner.rest}</h2>
    {subtitleName && subtitleName !== comparePlaceName(banner.rest) && <p>{subtitle}</p>}
  </div>;
}

function StreetBubbleLayer() {
  const marker = useStreet((s) => s.marker);
  const speaking = useStreet((s) => s.bubble !== null);
  return <>
    {marker && <span aria-hidden="true" className="street-marker" style={{ left: `${marker.x}%`, top: `${marker.y}%` }} />}
    {speaking && <Suspense><StreetBubbles /></Suspense>}
  </>;
}

export function Hud() {
  const hud = useStore((s) => s.hud);
  const activeTouch = hud.input ? hud.input === "touch" : hud.showTouch;
  const inConversation = useStore((s) => s.conv.active);
  const screen = useScreen();
  const layout = screen.sidewaysPhone ? "sideways" : screen.portraitPhone ? "portrait" : "full";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerTitleOnly = EDITION.id === "es" && layout !== "full" && (drawerOpen || hud.panel === "phrasebook");
  const loadingCabinet = useRoad((s) => s.loadingCabinet);
  const arcadeHandoff = useArcade((s) => !!s.handoff);
  const surfing = useSurf((s) => s.active);
  const picking = useSurf((s) => s.picking);
  const baristaOffered = useBarista((s) => s.offered);
  // The surf picker loads on demand. It is mounted (empty) while the lesson's prompt shows, so the level choice opens
  // on the first press.
  const surfPrompt = hud.prompt?.kind === "surf";
  const notesVisible = useStore(usesTownNotes);
  const note = notesVisible ? townNote(hud) : null;
  const ride = townRide(hud.ride);
  const riding = ride !== null;
  const arrival = useStore((s) => firstPassport(s.hud, s.progress));
  const taskId = hud.objective?.followUp ? hud.objective.title : hud.objective?.sitId ?? null;
  const toast = useTownToast(note === "toast");
  const queuedToast = useStore((s) => s.townToasts.length > 0);
  const questHud = hud.minimap.zone === "town" && !hud.ride && !hud.panel && !picking;
  const photoReady = useTownQuests((s) => s.camera) && questHud;
  const photoHelp = useTownQuests((s) => s.help);
  const photoActive = useStore((s) => s.progress.photoWalk?.status === "on" || s.progress.photoWalk?.status === "found") && !hud.cave && !hud.panel;
  const surfTouch = (surfPrompt || surfing) && (hud.showTouch || isPhoneDevice());
  const touch = activeTouch || surfTouch || (!hud.modeScreen && photoReady && isPhoneDevice());
  const requested = useTownQuests((s) => s.directions?.id);
  const directions = useStore((s) => questHud && notesVisible && requested && !s.hud.cave
    && !s.townToasts.some(({ toast }) => toast.sitId === ASK_WAY_SITUATION && toast.kind === "stamp") ? requested : undefined);
  const narrow = useNarrowHud();
  const streetCard = useStreet((s) => s.moment !== null) && !hud.panel;
  const anchoredChatter = useStreet((s) => !!s.bubble?.anchor);
  const portrait = screen.portraitPhone;
  const baristaOffer = useBarista((s) => s.offered);
  const phoneToast = (narrow || screen.sidewaysPhone) &&
    (toast !== null || (screen.sidewaysPhone && note === "toast" && queuedToast));
  const autoCollapse = phoneToast && !hud.cave;
  const shortChatter = portrait && screen.h <= 720 && anchoredChatter && taskId !== null && !hud.panel && !hud.cave;
  const readingBoard = layout !== "full" && questHud && hud.prompt?.kind === "read";
  const justWatched = useCinema((s) => s.justWatched);
  const museumPrompt = EDITION.id === "es" ? hud.prompt : null;
  // The placard and seat prompts already identify the museum. Each gets its own visit state.
  const museumContext = museumPrompt?.kind === "movie-tickets" ? "tickets"
    : museumPrompt?.kind === "cinema" && !justWatched ? "cinema"
    : museumPrompt?.kind === "talk" && museumPrompt.npc === "ben" && hud.minimap.zone === "museum" ? "counter" : null;
  const task = useTaskCard(taskId, notesVisible && !hud.cave && !photoActive, readingBoard ? "noticeboard" : taskCardNote(directions, autoCollapse, shortChatter), layout, museumContext);
  const deferToast = screen.sidewaysPhone && phoneToast && task.openedDuringNote === true &&
    !inConversation && !hud.cave && !drawerTitleOnly && !streetCard && !museumContext;
  useLayoutEffect(() => {
    if (!deferToast) return;
    holdTownToasts(true);
    return () => holdTownToasts(false);
  }, [deferToast]);
  if (inConversation) return <Fade />;
  // the first visit's flight over the town has the screen to itself too: where one is, and what to do first
  if (hud.flight) return <div className="hud" data-pad-scope="flight"><Flight /><Fade /></div>;
  // The surf lesson keeps her line, the answers, the score, and its own arrows.
  if (surfing) return (
    <div className={"hud" + (touch ? " has-touch" : "")}>
      <Suspense><SurfOverlay toolbar={<Toolbar key={"tools-" + layout} {...screen} riding touch={touch} surf />} /></Suspense>
      <RadioSetLayer />
      <Fade />
    </div>
  );
  if (hud.modeScreen?.id === "cinema") return <div className="hud mode-hud" onKeyDown={keepKeysOnHudButtons}><Cinema /></div>;
  if (hud.modeScreen?.id === "friend-meeting") return (
    <div className="hud mode-hud"><Suspense><FriendMeeting /></Suspense><Fade /></div>
  );
  if (hud.modeScreen?.kind === "menu") {
    const { id } = hud.modeScreen;
    const road = id === "road";
    const sea = id === "sea";
    const Overlay = road && loadingCabinet ? undefined : road ? getRoadOverlay() : sea ? getSeaOverlay() : modeOverlays[id];
    const gym = id === "gym";
    const pool = id === "pool";
    const modeTouch = touch || (pool && isPhoneDevice());
    const cenote = id === "cenote-tour";
    const tools = id !== "arcade" && !road && !sea && !gym && !cenote && id !== "barista" && id !== "loteria" && id !== "billiards" && id !== "photowalk" && id !== "karaoke";
    return (
      <div className={"hud mode-hud" + (road ? " road-mode" : sea ? " sea-mode" : "") + (modeTouch ? " has-touch" : "")} onKeyDown={keepKeysOnHudButtons}>
        {(id === "arcade" || id === "billiards" && arcadeHandoff) && <Suspense><ArcadeOverlay /></Suspense>}
        {road && loadingCabinet && <div className="arcade-loading" data-pad-scope="choice">
          <strong role="status">{L("Įkeliama…")}</strong><GameExit corner label={RETURN_TO_ARCADE} autoFocus onClick={() => game?.modeExit()} />
        </div>}
        {(!hud.panel || sea) && Overlay && <Suspense fallback={id === "billiards" && arcadeHandoff
          ? <div className="arcade-return-loading" data-pad-scope="choice"><GameExit corner autoFocus label={RETURN_TO_ARCADE} onClick={() => game?.modeExit()} /></div>
          : gym && hud.modeScreen.exitLabel
            ? <GameExit corner label={hud.modeScreen.exitLabel} data-gym-action="exit" aria-keyshortcuts="Escape" onClick={() => game?.modeExit()} /> : null}>
          <Overlay touch={modeTouch} />
        </Suspense>}
        {cenote && <GameExit corner className="cenote-tour-leave" data-action="leave" label={activityExitLabel}
          aria-keyshortcuts="Escape" onClick={() => game?.modeExit()} lang={HL} />}
        {tools && <><Toolbar key={"tools-" + layout} {...screen} riding touch={touch} /><RadioSetLayer /></>}
        {!gym && touch && hud.ride && <TouchControls road={road} stickOnly={road || sea} />}
        {pool && modeTouch && !hud.panel && <div className="pool-stick"><TouchControls stickOnly /></div>}
        <Fade />
      </div>
    );
  }
  const banner = !arrival && !hud.caveStonePortrait && (!hud.glyph || hud.glyph.solved) && note === "banner" && hud.zoneBanner && !(photoActive && photoHelp) ? splitLead(hud.zoneBanner.title) : null;
  const subtitle = hud.zoneBanner?.sub;
  const zone = hud.minimap.zone;
  const kind = hud.prompt?.kind;
  const touchPrompt = EDITION.id === "es" && touch;
  const touchSeat = touchPrompt && hud.prompt?.librarySeat !== undefined;
  const singleLine = touchPrompt && (touchSeat || kind === "bench" || kind === "read" || kind === "karaoke" || kind === "passport" || kind === "phonebooth");
  const libraryAction = kind === "library" || kind === "library-stand" || hud.prompt?.libraryDoor;
  // Boarding clears the prompt before the next HUD update publishes the ride kind.
  const rideControls = !surfPrompt && !hud.modeScreen && (ride === "car" || ride === "boat" || (game as Game | null)?.rides?.riding)
    ? kind === "out" && !hud.panel && !hud.glyph && !picking : undefined;
  const prompt = hud.prompt;
  const actionText = touchPrompt && prompt && rideControls !== false ? touchActionText(prompt) : undefined;
  const photoTalk = photoWalkTalkLabel(photoActive, prompt);
  const repeatsTouchAction = (touch && (!!photoTalk || photoActive && kind === "bench")) || (actionText && prompt
    && (kind === "movie-tickets" ? prompt.lt === actionText : !prompt.lt && prompt.label === actionText));
  const talk = kind === "talk";
  const localOffer = talk || baristaOffer || kind === "barista" || kind === "pool" || kind === "billiards" || kind === "arcade" || kind === "karaoke";
  const target = hud.objective?.targetLoc ?? SITUATION_BY_ID[hud.objective?.sitId ?? ""]?.location;
  const libraryDoor = zone === "town" ? game?.doors?.find((door) => door.loc === "library") : undefined;
  const libraryContext = target !== "library" && (zone === "library" || (libraryDoor !== undefined
    && Math.hypot(hud.minimap.px - libraryDoor.outX, hud.minimap.pz - libraryDoor.outZ) < 4));
  const foldForContext = portrait && !hud.panel && target !== undefined && target !== zone
    && ((zone === "pool-hall" && EDITION.id === "es") || (zone !== "town" && localOffer) || (talk && note === "guide" && !hud.roadApproach));
  const moving = hud.walking || riding;
  const step = hud.coach?.step;
  const compactGuide = portrait && (moving || talk) && step !== "walk" && step !== "list";
  // A sideways phone keeps the task to one row unless it is opened by hand.
  const movingFollowUp = moving && !!hud.objective?.followUp;
  const ruinsFolded = !!taskId && hud.ruinsFoldedObjective === taskId;
  const titleOnly = !!hud.adReadingView || drawerTitleOnly || ruinsFolded || (museumContext !== null && task.museumCollapsed);
  const collapsed = !hud.cave && ((note === "guide" && step === "walk" && !hud.coach?.ok) || titleOnly || (museumContext === null &&
    ((!directions && streetCard) || (task.note ? !task.openedDuringNote
      : movingFollowUp || (task.manual ?? (libraryContext || screen.sidewaysPhone || foldForContext || (!task.fresh && moving)))))));
  return (
    <div className={"hud" + (touch ? " has-touch" : "") + (zone === CAVE_ZONE ? " in-cave" : "")} data-opaque-nametags={zone === "sunny-cup" || zone === "pool-hall" || undefined}
      hidden={hud.panel === "noticeboard"} onKeyDown={keepKeysOnHudButtons}>
      {zone === CAVE_ZONE && !hud.panel && <CaveExit />}
      <div className="hud-top">
        <div className={"objective-notes" + (collapsed && !photoActive ? " task-folded" : "") + (hud.roadApproach ? " road-approach" : "")} onKeyDown={hud.cave ? activateHudButton : undefined}>
          {hud.cave ? <CaveCard arrow={ObjectiveArrow} phoneToast={phoneToast} /> : photoActive ? <PhotoTargetCard /> : arrival ? <FirstPassport hud={hud} label={L("Nuvesk mane")} onWalk={() => game?.autoWalkToObjective()} />
            : <Objective key={taskId ?? "complete"} collapsed={collapsed} titleOnly={titleOnly} fresh={task.fresh && notesVisible && !libraryContext} hideDistance={EDITION.id !== "es" && libraryContext && zone === "library" && collapsed} setCollapsed={hud.adReadingView ? undefined : (fold) => {
            if (ruinsFolded && !fold) useStore.getState().setHud({ ruinsFoldedObjective: undefined });
            task.setManual(fold);
          }} />}
          {streetCard && portrait && <StreetCard compact={screen.h <= 720} />}
          {banner && <ZoneBanner banner={banner} subtitle={subtitle} cafe={zone === "sunny-cup" && EDITION.id === "es"} />}
          {note === "phone" && hud.phoneCard && <PhoneRing id={hud.phoneCard} />}
          {note === "text" && hud.textArrival && <TextArrival id={hud.textArrival} />}
          {!photoActive && <Guide visible={note === "guide"} compact={compactGuide} />}
          {hud.panel !== "phone" && <QuestArrival toast={deferToast ? null : toast} />}
          {directions && <Suspense><DirectionsCard /></Suspense>}
        </div>
        <Minimap {...screen} />
      </div>
      <Toolbar key={"tools-" + layout} {...screen} riding={riding || hud.wading} touch={touch} photoWalk={photoActive} hint={!photoActive && note === "guide"} hornReady={rideControls} onDrawerOpen={setDrawerOpen} />
      <RadioSetLayer />
      {streetCard && !portrait && <StreetCard compact={screen.sidewaysPhone} />}
      {!hud.panel && <StreetBubbleLayer />}
      {!hud.panel && <LyricStrip sidewaysPhone={screen.sidewaysPhone} portraitPhone={portrait} />}
      {!hud.panel && hud.reaction && <ReactBubble key={hud.reaction.id} line={hud.reaction} />}
      {/* (on a phone the way out of a car is the round button itself: no second label over it) */}
      {hud.prompt && !hud.panel && !repeatsTouchAction && !(touch && hud.prompt.kind === "out") && (
        photoTalk && layout === "full" && !touch ? <PhotoTalkShortcut prompt={hud.prompt} input={hud.input} onClick={() => activatePrompt(hud.prompt)} />
        : <button key={hud.prompt.adSpotId} className={"prompt" + (touch ? " touch" : "") + (libraryAction ? " library-prompt" : "") + (kind === "arcade" ? " cabinet-prompt" : "")}
          data-single-line={singleLine || undefined} data-library-seat={touchSeat || undefined} data-passport-prompt={kind === "passport" || undefined}
          aria-label={touchPrompt && kind === "phonebooth" ? hud.prompt.label
            : touchPrompt && kind === "arcade" ? [hud.prompt.label, hud.prompt.lt].join(" · ") : undefined}
          data-library-door={hud.prompt.libraryDoor} data-library-stand={kind === "library-stand" || undefined} onClick={() => activatePrompt(hud.prompt)}>
          {!touch && <kbd>{hud.input === "gamepad" ? "X" : kind === "drive" && hud.prompt.label === L(ROAD_UI.drive) ? <Icon name="key" size={18} /> : "E"}</kbd>}
          <span className="prompt-text" lang={libraryAction || kind === "arcade" || kind === "passport" || kind === "cinema" || kind === "movie-tickets" ? TL : undefined}>
            {touchSeat ? "Leer" : touchPrompt && kind === "phonebooth" ? L("Skambinti") : hud.prompt.label}
            {touchSeat ? <small lang={HL}><span aria-hidden>· </span>{L("Skaityti")}</small>
              : hud.prompt.lt && <small lang={HL}>{hud.prompt.lt}</small>}
          </span>
        </button>
      )}
      {riding && hud.rideStartedAt !== null && !touch && hud.input !== "gamepad" && (
        <RideKeys key={`${ride}-${hud.rideStartedAt}`} ride={hud.ride} startedAt={hud.rideStartedAt} hidden={!!hud.panel || !!hud.glyph || picking || note === "guide"} />
      )}
      {touch && <TouchControls rideControls={rideControls} />}
      {!hud.panel && baristaOffered && <Suspense><BaristaOffer /></Suspense>}
      {questHud && <PhotoChip />}
      {(picking || surfPrompt) && <Suspense><SurfPicker /></Suspense>}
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

export function taskCardNote(directions: string | undefined, autoCollapse: boolean, shortChatter: boolean) {
  return directions ?? (autoCollapse || (shortChatter && "chatter"));
}

function useTaskCard(taskId: string | null, visible: boolean, note: ReturnType<typeof taskCardNote>, layout: string, museumContext: "tickets" | "counter" | "cinema" | null) {
  const [state, setState] = useState<{ id: string | null; layout: string; manual: boolean | null; fresh: boolean }>({ id: taskId, layout, manual: null, fresh: false });
  const [openedDuringNote, setOpenedDuringNote] = useState<string | boolean>(false);
  const [openedInMuseum, setOpenedInMuseum] = useState<typeof museumContext>(null);
  const openThisVisit = openedInMuseum !== null && openedInMuseum === museumContext && taskId === state.id && layout === state.layout;
  if (openedInMuseum && !openThisVisit) setOpenedInMuseum(null);
  if (openedDuringNote && (openedDuringNote !== note || taskId !== state.id || (typeof note === "string" && layout !== state.layout))) setOpenedDuringNote(false);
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
    if (museumContext) { setOpenedInMuseum(manual ? null : museumContext); return; }
    if (typeof note === "boolean") setState((current) => ({ ...current, manual }));
    setOpenedDuringNote(!manual && note);
  }
  return { ...state, note, openedDuringNote, museumCollapsed: !openThisVisit, setManual };
}

// Enter and Space belong to a button reached by keyboard, even while the game is listening for movement.
function activateHudButton(e: KeyboardEvent<HTMLElement>) {
  if ((e.key === "Enter" || e.key === " ") && (e.target as HTMLElement).matches(".minimap, [data-map-tool], :focus-visible")) e.stopPropagation();
}

// The same for the town's tools and the radio set, which opens over the town at the HUD's level.
function keepKeysOnHudButtons(e: KeyboardEvent<HTMLElement>) {
  if ((e.key === "Enter" || e.key === " ") && (e.target as HTMLElement).matches(":is(.toolbar, .radio-set, .scene-walking, .street-card, .coach, .objective-card, .directions-card, .street-bubble, .reaction-bubble, .town-toasts) :focus-visible, .street-bubble:focus-visible, [data-library-stand], [data-library-door], :is(.photo-controls, .photo-sheet, .photo-clue) button, .photo-finder-exit")) e.stopPropagation();
}

/** The town's tools. On a phone (upright or sideways) they always fold behind one round menu button; on a computer
 *  they fold in the realistic look, during the photo walk, at a wheel, at the helm, in the water, in a mini-game or the surf lesson (`surf`: in its top bar,
 *  without the town's keys). Opened, the drawer is the fewest even columns that fit above the controls, the right
 *  column first (`toolbarColumns`): one column wherever it fits. */
function Toolbar({ w, h, portraitPhone, sidewaysPhone, riding, touch, surf = false, hint = false, photoWalk = false, hornReady = true, onDrawerOpen }: Screen & { riding: boolean; touch: boolean; surf?: boolean; hint?: boolean; photoWalk?: boolean; hornReady?: boolean; onDrawerOpen?: (open: boolean) => void }) {
  const due = useDueCards();
  const missedCalls = useStore((s) => Object.keys(s.progress.phone?.missed ?? {}).length);
  const unread = useStore((s) => unreadTexts(s.progress.texts));
  const hasRadio = useRadio((s) => s.available);
  const radioOpen = useRadio((s) => s.open);
  const canHonk = useStore((s) => s.hud.ride === "car" || s.hud.ride === "taxi");
  const hasHelp = useSectionHelp();
  const panel = useStore((s) => s.hud.panel);
  const prompt = useStore((s) => s.hud.prompt?.kind);
  const input = useStore((s) => s.hud.input);
  // (`hint`: the town's guide is on screen; the hint that points at the list opens the menu while it shows)
  const listHint = useStore((s) => s.hud.coach?.step === "list" && !s.hud.coach.ok && !s.hud.walking && !s.hud.ride) && hint;
  const phone = portraitPhone || sidewaysPhone;
  const photoMenu = photoWalk && !phone;
  // (in the realistic look nine round buttons stood before the town: there, too, they wait behind one, each with its name. Only the radio stays out while it plays)
  const film = useFilmLook();
  const filmMenu = film && !phone && !riding && !surf && !photoMenu;
  const radioOn = useRadio((s) => s.on);
  const folds = phone || riding || photoMenu || filmMenu;
  // The surf header reserves one toolbar slot. In rides and mini-games the radio sits above Menu.
  const radioStack = riding && !surf && !photoMenu && hasRadio;
  const radioInDrawer = (phone || surf || photoMenu || (filmMenu && !radioOn)) && !radioStack;
  const toolbar = useRef<HTMLDivElement>(null);
  const fitLimit = useRef<HTMLDivElement>(null);
  const hornInMenu = canHonk && !touch && hornReady;
  const rows = portraitToolbarRows({ hasHelp, hasRadio: hasRadio && radioInDrawer, hasCourse: !!COURSE_URL });
  const single = rows.single + Number(hornInMenu);
  const split = Math.ceil(single / 2);
  const [maxRows, setMaxRows] = useState(single);
  useLayoutEffect(() => {
    const bar = toolbar.current, limit = fitLimit.current;
    if (!folds || !bar || !limit) return;
    // (the surf lesson's toolbar stands in its top bar: the controls are the lesson's arrows)
    const controls = (bar.closest(".hud") ?? bar.parentElement!).querySelectorAll<HTMLElement>(".prompt, .jump-btn, .act-btn, .surf-pad");
    const update = () => {
      const style = getComputedStyle(bar);
      const size = parseFloat(style.getPropertyValue("--tool-size"));
      const gap = parseFloat(style.getPropertyValue("--tool-gap"));
      const bounds = bar.getBoundingClientRect();
      // (a list of names beside its button: lower rows, and nothing under it to keep clear of)
      if (filmMenu) { setMaxRows(Math.max(1, Math.floor((limit.getBoundingClientRect().bottom - bounds.top - 24) / 46))); return; }
      const top = (radioInDrawer ? bounds.top + size : bounds.bottom) + gap;
      let bottom = limit.getBoundingClientRect().bottom;
      for (const control of controls) bottom = Math.min(bottom, control.getBoundingClientRect().top);
      // Count the rows that end above the controls, with room to tap them.
      setMaxRows(Math.max(1, Math.floor((bottom - top - (portraitPhone ? 12 : 8) + gap) / (size + gap))));
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(limit);
    if (!radioInDrawer) observer?.observe(bar);
    for (const control of controls) observer?.observe(control);
    update();
    return () => observer?.disconnect();
  }, [folds, filmMenu, portraitPhone, w, h, touch, prompt, panel, riding, single, radioInDrawer]);
  const columns = toolbarColumns(single, portraitPhone && !radioStack ? Math.max(maxRows, split) : maxRows);
  const toolPositions = columns.flatMap((count, column) => Array.from({ length: count }, (_, row) => ({
    "--tool-column": column + 1, "--tool-row": row,
  })));

  const [menuOpen, setMenuOpen] = useState(false);
  const open = folds && !panel && !(phone && radioOpen) && (menuOpen || listHint);
  useLayoutEffect(() => {
    onDrawerOpen?.(phone && open);
  }, [onDrawerOpen, phone, open]);
  useLayoutEffect(() => () => onDrawerOpen?.(false), [onDrawerOpen]);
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
      // Keep the guide mounted until its button handles the tap.
      if (target.closest?.(".coach-row, .coach-toggle")) setMenuOpen(false);
      else closeMenu();
    };
    const bar = toolbar.current;
    const escape = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.documentElement.dataset.look === "film") {
        e.preventDefault();
        e.stopPropagation();
        bar?.querySelector<HTMLButtonElement>(".ride-menu")?.focus({ preventScroll: true });
      }
      closeMenu();
    };
    bar?.addEventListener("padnavigate", keepOpen);
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", escape, true);
    return () => {
      bar?.removeEventListener("padnavigate", keepOpen);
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

  const course = COURSE_URL && <a className="icon-btn course-link" href={COURSE_URL} title={L("Grįžti į kursą")} aria-label={L("Grįžti į kursą")}><Icon name="home" size={25} /></a>;
  const shortcuts = !surf && (EDITION.id !== "es" || (!touch && input !== "gamepad"));
  const actions = [
    ...(hornInMenu ? [<HornButton key="horn" />] : []),
    <ToolButton key="scenarios" icon="clapper" title={L("Visos situacijos")} panel="scenarios" />,
    <ToolButton key="map" icon="map" title={L("Žemėlapis (M)")} panel="map" hotkey="M" shortcuts={shortcuts} />,
    <ToolButton key="journal" icon={phone && !surf ? "clipboard" : "journal"} title={L("Užduotys (J)")} panel="journal" hotkey="J" shortcuts={shortcuts} />,
    <ToolButton key="phone" icon="smartphone" title={L("Telefonas (P)")} panel="phone" hotkey="P" badge={missedCalls + unread} unread={unread} shortcuts={shortcuts} />,
    <BackpackTool key="phrasebook" due={due} showName={EDITION.id === "es" && phone && open} />,
    <ToolButton key="settings" icon="settings" title={L("Nustatymai (Esc)")} panel="settings" shortcuts={shortcuts} />,
    ...(hasHelp ? [<SectionHelpButton key="help" />] : []),
  ];
  const lightMode = (
    <button className="icon-btn light-mode-btn" data-pad-tool="light" onClick={() => switchPlayMode("light")} title={L("Lengvas režimas")} aria-label={L("Lengvas režimas")}>
      <span aria-hidden>{L("LR")}</span>
      <span className="toolbar-tooltip" aria-hidden>{L("Lengvas režimas")}</span>
    </button>
  );
  const className = "toolbar" + (hasRadio ? " has-radio" : "") + (surf ? " surf-toolbar" : "") + (photoMenu ? " photo-toolbar" : "") + (filmMenu ? " film-menu" : "");
  // (the surf lesson's menu keeps the game's own word for it)
  const menuLabel = surf ? "Meniu" : L("Meniu");
  const menuUnread = !open && unread > 0;
  if (!folds) return (
    <div className={className} data-pad-toolbar onKeyDown={activateHudButton}>
      <div className="toolbar-tools">{course}{actions}</div>
      <div className="toolbar-extra"><RadioTool shortcut={EDITION.id !== "es" || shortcuts} />{lightMode}</div>
    </div>
  );
  const slot = (item: ReactNode, index: number) => (
    <div className="drawer-tool" key={index} style={toolPositions[index] as CSSProperties}>{item}</div>
  );
  const radioSlots = radioInDrawer && hasRadio ? 1 : 0;
  return (
    <div ref={toolbar} onKeyDown={activateHudButton}
      className={className + " in-ride folds" + (radioStack ? " ride-radio-stack" : "") + (phone ? " phone-menu" : "") + (portraitPhone ? " portrait-toolbar" : "") + (open ? " menu-open" : "") + (columns.length === 2 ? " two-columns" : "") + (!surf && sidewaysPhone && columns.length > 1 ? " drawer-label-below" : "")}>
      <button className="icon-btn ride-menu" title={menuLabel} aria-label={menuUnread ? `${menuLabel}, ${unread} ${L("neperskaitytos žinutės")}` : menuLabel} aria-expanded={open} aria-controls="town-tools"
        onClick={() => {
          if (open) closeMenu();
          else {
            if (phone && radioOpen) radio.setOpen(false);
            setMenuOpen(true);
          }
        }}>
        <Icon name="menu" size={25} />
        {menuUnread && <span className="text-unread menu-unread" aria-hidden><Icon name="mail" size={12} /></span>}
        {!!due && !open && <span className="due-badge" aria-hidden>{due}</span>}
        {phone && radioInDrawer && !open && !radioOpen && <RadioMenuLamp />}
      </button>
      <div className="toolbar-fit-limit" ref={fitLimit} aria-hidden />
      <div className="toolbar-drawer" id="town-tools" data-pad-scope="drawer" inert={!open} style={{ "--drawer-rows": columns[0] } as CSSProperties} onPointerDown={menuOpen ? keepOpen : undefined} onClick={menuOpen ? (filmMenu ? closeMenu : keepOpen) : undefined} onPointerMove={menuOpen && filmMenu ? keepOpen : undefined}>
        <div className="toolbar-tools">
          <div className="toolbar-actions">{actions.map(slot)}</div>
          {radioInDrawer && slot(<RadioTool phone={phone} shortcut={shortcuts} />, actions.length)}
        </div>
        <div className="toolbar-shortcuts">
          {slot(lightMode, actions.length + radioSlots)}
          {course && slot(course, actions.length + radioSlots + 1)}
        </div>
      </div>
      {!radioInDrawer && <div className="toolbar-extra"><RadioTool phone={phone} shortcut={EDITION.id !== "es" || shortcuts} /></div>}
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
        {ride === "car"
          ? Lx("Vairuok {arrows} arba {wasd} · stabdyti {space} · išlipti {e}", { arrows: RIDE_ARROWS(), wasd: <><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></>, space: <kbd>{L("Tarpas")}</kbd>, e: <kbd>E</kbd> })
          : ride === "boat"
            ? Lx("Plauk {arrows} arba {wasd} · stabdyti {space} · išlipti {e}", { arrows: RIDE_ARROWS(), wasd: <><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></>, space: <kbd>{L("Tarpas")}</kbd>, e: <kbd>E</kbd> })
            : ride === "dive"
              ? Lx("Plauk {arrows} · greičiau {shift} · išnirti {space}", { arrows: RIDE_ARROWS(), shift: <kbd>Shift</kbd>, space: <kbd>{L("Tarpas")}</kbd> })
              : Lx("Plauk {arrows} · greičiau {shift} · panerti {space}", { arrows: RIDE_ARROWS(), shift: <kbd>Shift</kbd>, space: <kbd>{L("Tarpas")}</kbd> })}
      </div>}
      {!intro && <button className="ride-keys-chip" aria-expanded={expanded} aria-controls={expanded ? "ride-key-help" : undefined} onClick={() => setPinned(!pinned)} onKeyDown={activateHudButton}>
        <Icon name="keyboard" size={20} /> {L("Klavišai")}
      </button>}
    </div>
  );
}

/** The first visit's flight over the town (game/flyover.ts): the town's name, one sentence of what to do first, and
 *  the way to cut it short: any key (Game.onKeyDown), or a tap anywhere. */
function Flight() {
  const touch = useStore((s) => s.hud.showTouch);
  return (
    <button className="flight" onClick={() => game?.endFlight?.()} aria-label={L("Praleisti")}>
      <span className="flight-words">
        <span className="flight-kicker">{L("Sveiki atvykę!")}</span>
        <b>{EDITION.town}</b>
        <span className="flight-first">{L("Tavo lėktuvas ką tik nusileido. Pirmiausia – pasų kontrolė: prieik ir pasikalbėk angliškai.")}</span>
      </span>
      <span className="flight-skip">{touch ? L("Bakstelėk – praleisti") : L("Bet kuris klavišas – praleisti")}</span>
    </button>
  );
}

function Fade() {
  const fade = useStore((s) => s.hud.fade);
  const fadeOnFrames = useStore((s) => s.hud.fadeOnFrames);
  return <div className="fade" style={{ opacity: fade, transition: fadeOnFrames ? "none" : undefined }} />;
}

function Objective({ collapsed, fresh, titleOnly, hideDistance, setCollapsed }: {
  collapsed: boolean; fresh: boolean; titleOnly: boolean; hideDistance: boolean; setCollapsed?: (collapsed: boolean) => void;
}) {
  const o = useStore((s) => s.hud.objective);
  const progress = useStore((s) => s.progress);
  const situation = o && !o.followUp ? o.sitId : null;
  const sit = situation ? SITUATION_BY_ID[situation] : undefined;
  const phone = sit && isPhone(sit);
  const title = o?.title ?? L("Visos užduotys atliktos");
  const npc = sit?.npc;
  const profile = progress.profile;
  const person = npc === "sam" || npc === "emma" ? profile?.datePartner ?? (profile?.gender === "f" ? "sam" : "emma") : npc;
  const place = phone ? undefined : person && sit && LOCATIONS[sit.location]?.kind === "outdoor"
    ? NPCS[person]?.name ?? o?.where
    : o?.where;
  const meters = o?.dist != null && !hideDistance ? `${o.dist} m` : null;
  const details = (place || meters) && <span className="objective-meta">
    {place && <span className="objective-destination">{place}</span>}
    {meters && <span className="dist">{o?.angle != null && <ObjectiveArrow angle={o.angle} />}{meters}</span>}
  </span>;
  const st = !collapsed && situation ? stars(sitProgress(progress, situation)) : 0;
  return (
    <div className={"objective-card" + (collapsed ? " collapsed" : fresh ? " fresh" : "")} data-target-location={o?.targetLoc} data-title-only={titleOnly || undefined}>
      {/* The same native button keeps focus across both layouts. */}
      <button className={collapsed ? "collapse-btn objective-summary" : "collapse-btn"} aria-expanded={!collapsed} aria-disabled={!setCollapsed || undefined}
        aria-label={collapsed ? titleOnly ? title : [title, place, meters].filter(Boolean).join(", ") : L("Suskleisti")}
        onClick={() => setCollapsed?.(!collapsed)}>
        {collapsed && <>
          {situation ? <SitIcon id={situation} size={18} className="objective-ico" /> : <Icon name="target" size={16} strokeWidth={2} />}
          <span className="objective-title">{title}</span>{!titleOnly && details}
        </>}
        <Icon name={collapsed ? "chevronDown" : "chevronUp"} size={collapsed ? 16 : 18} strokeWidth={2} />
      </button>
      {!collapsed && (o ? <>
        <div className={situation ? "objective-head" : undefined}>
          <div className="kicker">
            <span className="kicker-label"><Icon name="target" size={15} strokeWidth={2} /> {L("Užduotis")}</span>
            {st > 0 && <Stars n={st} size={14} />}
          </div>
          {situation && <SitIcon id={situation} size={32} className="objective-ico" />}
          <h3 lang={HL}>{title}{sit && <> <span lang={TL} className="en-title">· {sit.title.en}</span></>}</h3>
        </div>
        {o.goal && <p>{o.goal}</p>}
        <div className="row">
          {details}
          {phone ?
            <button className="btn small" onClick={() => useStore.getState().setHud({ panel: "phone" })}><Icon name="smartphone" size={17} /> {L("Paskambinti")}</button> :
            <button className="btn small" onClick={() => game?.autoWalkToObjective(o.followUp ? "objective" : undefined)} title="G"><Icon name="walk" size={17} /> {L("Nuvesk mane")}</button>
          }
          {!o.followUp && <button className="btn ghost small" onClick={() => useStore.getState().setHud({ panel: "journal" })}>{L("Kita užduotis")}</button>}
        </div>
      </> : <>
        <div className="kicker">{title} <InlineIcon name="party" /></div>
        <p>{L("Grįžk į bet kurią vietą ir pabandyk pasakyti kitaip – žmonės kaskart kalba šiek tiek skirtingai.")}</p>
      </>)}
    </div>
  );
}

function Minimap({ w, h }: Screen) {
  const ref = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLSpanElement>(null);
  const mm = useStore((s) => s.hud.minimap);
  const bearing = useStore((s) => s.hud.caveBearing);
  const zoneName = useStore((s) => s.hud.glyph && !s.hud.glyph.solved ? "" : s.hud.zoneName);
  // Indoors there is no map to show: the round map folds into a small card with the place's name (all of it, on as
  // many lines as it needs) and unfolds again at the door. The frame glides between the two shapes, so indoors it
  // takes the card's own size, measured here (styles.css ".minimap").
  const cave = mm.zone === CAVE_ZONE;
  const inside = mm.zone !== "town" && !cave;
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
  }, [inside, zoneName, w, h]);
  useEffect(() => {
    const c = ref.current;
    const g = game?.groundCanvas;
    if (c) delete c.dataset.cenoteTour;
    if (!c || inside || (!cave && !g)) return;
    const x = c.getContext("2d")!;
    const S = 220, view = 90;
    c.width = S; c.height = S;
    const bounds = cave ? caveBounds : mapWindow(mm.px, mm.pz, view);
    const [px, pz] = mapPoint(bounds, mm.px, mm.pz);
    if (cave) drawCaveMap(c, mm.gates ?? 0);
    const grounds = !cave && drawTownMap(c, g!, bounds, true);
    c.dataset.map = cave ? "gruta" : grounds ? "cenote" : "town";
    c.dataset.player = `${px},${pz}`;
    c.dataset.gates = cave ? String(mm.gates ?? 0) : "";
    if (cave && mm.questX !== undefined && mm.questZ !== undefined) {
      const [u, v] = mapPoint(bounds, mm.questX, mm.questZ);
      x.strokeStyle = "#fff"; x.lineWidth = 2; x.fillStyle = "#2d968d";
      x.beginPath(); x.arc(u * S, v * S, 9, 0, Math.PI * 2); x.fill(); x.stroke();
    }
    // target
    if (mm.targetX !== undefined && mm.targetZ !== undefined) {
      const [u, v] = mapPoint(bounds, mm.targetX, mm.targetZ);
      const tx = u * S, tz = v * S;
      const inside = tx > 10 && tx < S - 10 && tz > 10 && tz < S - 10;
      const cx = Math.max(12, Math.min(S - 12, tx)), cz = Math.max(12, Math.min(S - 12, tz));
      x.fillStyle = "#ffb703"; x.strokeStyle = "#fff"; x.lineWidth = 3;
      x.beginPath(); x.arc(cx, cz, cave ? 5 : inside ? 9 : 7, 0, Math.PI * 2); x.fill(); x.stroke();
    }
    // what one can take: the boats and the convertibles, where they are now
    if (!cave && game?.rideMarks) drawRideMarks(x, game.rideMarks(), mm.px, mm.pz, view, S);
    // player arrow
    x.save(); x.translate(px * S, pz * S); x.rotate(Math.PI - mm.heading);
    if (cave) x.scale(0.65, 0.65);
    x.fillStyle = "#e63946"; x.strokeStyle = "#fff"; x.lineWidth = 3;
    x.beginPath(); x.moveTo(0, -12); x.lineTo(9, 10); x.lineTo(0, 5); x.lineTo(-9, 10); x.closePath(); x.stroke(); x.fill();
    x.restore();
    if (cave && bearing) drawCaveBearing(c, bearing);
  }, [mm, cave, inside, bearing]);
  return (
    <button type="button" className={"minimap" + (inside ? " inside" : "") + (live ? " live" : "")}
      style={inside && box ? { width: box.w + 2, height: box.h + 2 } : undefined}
      onClick={(e) => openMap(e.currentTarget)} onKeyDown={activateHudButton}
      title={L("Žemėlapis (M)")} aria-label={L("Miesto žemėlapis")} aria-describedby={inside ? "minimap-place" : undefined}>
      <canvas ref={ref} data-cave-bearing={cave && bearing ? "" : undefined} aria-hidden />
      <span className="label">{inside ? "" : zoneName}</span>
      <span className="mm-card" id="minimap-place" ref={card} aria-hidden={!inside}>
        <span className="mm-ico"><Icon name="home" size={21} strokeWidth={2} /></span>
        <small>{L("Viduje")}</small>
        <b><span>{place.current}</span></b>
        <span className="mm-go"><Icon name="map" size={18} strokeWidth={2} /></span>
      </span>
    </button>
  );
}

function HornButton({ touch }: { touch?: boolean }) {
  const label = L(ROAD_UI.horn);
  return <button className={touch ? "drive-horn" : "icon-btn"} type="button" aria-label={label}
    title={label} onClick={() => game?.horn?.()}><Icon name="horn" size={23} /></button>;
}

function releaseBrakeOnRemove() {
  const currentGame = game;
  return () => currentGame?.hold(false);
}

function activatePrompt(prompt: HudState["prompt"]) {
  if (prompt?.adSpotId) game?.readAdSpot?.(prompt.adSpotId);
  else if (prompt) game?.interact();
}

function touchActionText({ kind, label, lt, libraryDoor }: NonNullable<HudState["prompt"]>) {
  if (libraryDoor) return;
  switch (kind) {
    case "arcade": case "library": case "library-stand": case "phonebooth": return;
    case "passport": return EDITION.id === "es" ? undefined : lt;
    case "cinema": return L("Atsisėsti");
    case "movie-tickets": return lt;
    case "read": return L("Skaityti");
    case "bench": return EDITION.id === "es" && label === L("Prisėsti ant suolelio") ? L("Prisėsti") : label;
    case "karaoke": return EDITION.id === "es" ? L("Dainuoti") : label;
    case "taxi": case "barista": case "pool": case "billiards": return label;
    case "gym": return L(label);
    case "talk": return L("Kalbėti");
    case "exit": return L("Išeiti");
    case "drive": return L("Vairuoti");
    case "boat": return L("Plaukti");
    case "out": return L("Išlipti");
    case "climb": return L("Užlipti");
    case "listen": return L("Klausyti");
    case "surf": return L("Banglentė");
    case "paddle": return L("Irkluoti");
    default: return L("Įeiti");
  }
}

function TouchControls({ road = false, stickOnly = false, rideControls }: { road?: boolean; stickOnly?: boolean; rideControls?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const prompt = useStore((s) => s.hud.prompt);
  const ride = useStore((s) => s.hud.ride);
  const fast = useStore((s) => s.hud.fast);
  const pc = EDITION.id === "es";
  const photoActive = useStore((s) => s.progress.photoWalk?.status === "on" || s.progress.photoWalk?.status === "found");
  const actionText = photoWalkTalkLabel(photoActive, prompt) ?? (prompt && touchActionText(prompt));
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
  if (rideControls === false) return <>{stick}</>;
  return (
    <>
      {stick}
      {(ride === "car" || ride === "taxi") && <HornButton touch />}
      {/* the jump stays under the right thumb; with someone to talk to or a door to go through it moves over for that button
          (a second tap while in the air is a flip: every press goes to the game, which knows where the player is) */}
      {prompt && (actionText !== undefined || prompt.kind === "passport" || prompt.kind === "phonebooth") && <button key={prompt.adSpotId} className="act-btn" aria-label={prompt.kind === "cinema" || prompt.kind === "movie-tickets" ? prompt.lt : prompt.kind === "read" ? prompt.label : prompt.kind === "phonebooth" ? L("Skambinti") : pc && prompt.kind === "passport" ? prompt.lt : undefined} style={prompt.kind === "gym" || prompt.kind === "movie-tickets" ? { fontSize: "min(0.95em, 16px)" } : undefined} onClick={() => activatePrompt(prompt)} onTouchEnd={prompt.kind === "out" || prompt.kind === "surf" ? (e) => {
        // Ending a second touch while holding the brake or stick may produce no click.
        e.preventDefault();
        const touch = e.changedTouches[0];
        if (touch && e.currentTarget.contains(document.elementFromPoint(touch.clientX, touch.clientY))) game?.interact();
      } : undefined}>{prompt.kind === "passport" && pc ? <Icon name="passport" size={30} />
          : prompt.kind === "phonebooth" ? <Icon name="phoneCall" size={30} /> : actionText}</button>}
      {/* Removing a held free-ride brake during exit or a panel also releases it. */}
      {ride === "car" || ride === "boat" || ride === "taxi"
        ? <button ref={releaseBrakeOnRemove} className={"jump-btn brake-btn" + (prompt ? " beside" : "")} aria-label={L(road ? ROAD_UI.drift : "Stabdyti")} title={L(road ? ROAD_UI.drift : "Stabdyti")} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); game?.hold(true); }} onPointerUp={() => game?.hold(false)} onPointerCancel={() => game?.hold(false)} onLostPointerCapture={() => game?.hold(false)}><span aria-hidden>{road ? L(ROAD_UI.drift) : fast ? L("DRIFT") : "STOP"}</span></button>
        : ride === "swim" || ride === "dive"
          ? <button className={"jump-btn" + (prompt ? " beside" : "")} aria-label={ride === "dive" ? L("Išnirti") : L("Panerti")} title={ride === "dive" ? L("Išnirti") : L("Panerti")} onPointerDown={(e) => { e.preventDefault(); game?.jump(); }}><Icon name={ride === "dive" ? "chevronUp" : "chevronDown"} size={34} strokeWidth={2.5} /></button>
          : prompt?.kind === "library-stand" ? null
          : <button className={"jump-btn" + (prompt ? " beside" : "") + (prompt?.kind === "library" || prompt?.libraryDoor ? " library-prompt-beside" : "")} aria-label={L("Pašokti")} title={L("Pašokti")} onPointerDown={(e) => { e.preventDefault(); game?.jump(); }}><Icon name="chevronUp" size={34} strokeWidth={2.5} /></button>}
    </>
  );
}
