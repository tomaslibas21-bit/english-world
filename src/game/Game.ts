import { addAdStandColliders } from "./ads/stands";
import { townWalkerPlaces, townWalkingNav } from "./world/walkerPlaces";
// The game: renderer, zones (town + interiors), player, NPCs, input, guidance and conversations.
import { AD_SPOTS } from "./ads/spots";
import type { AdBoard } from "./ads/board";
import type { TownAds } from "./ads/world";
import { adCardClosesOnKey, MOVE_KEY } from "./ads/cardKeys";
import { handSurface, nearbyHandSurface, seatCueGrip } from "./characters/hands";
import { steeringHands } from "./rides/handPose";
import { StreetLife, useStreet } from "./street/StreetLife";
import type { CarWaterAdapter, CarWaterFoot } from "./rides/carWaterRecovery";
import { flushSync } from "react-dom";
import { TownStreet } from "./street/world";
import type { StreetSnapshot } from "./street/schedule";
import * as THREE from "three";
import townCollisionAsset from "virtual:town-collision-url";
import { showConversationEvent } from "./convEvents";
import { LIBRARY_COPY } from "../content/library";
import { ReadingSeat, READING_SEAT, libraryStandingPoint } from "./library/readingSeat";
import { LIBRARY_STOPS, LIBRARY_DISPLAY, LIBRARY_CHAIRS } from "./world/libraryRoom";
import { buildTown, type Town, type Door } from "./world/town";
import { loadedCarModelCount, type ExteriorCarModels } from "./world/carModels";
import { CarVisuals } from "./world/carVisuals";
import { prepareExteriorCars } from "./exteriorAssets";
import { loadStartupModule, startupTask } from "./startupTask";
import { passportPrompt } from "./world/townHallPrint";
import { getInterior, INTERIOR_IDS, type Interior, type NpcSpot } from "./world/interiors";
import { VISITOR_BENCH, OUTDOOR_NPCS, AIRPORT_EXIT, WORLD, DROPOFF, SEA_Z, BEACH_Z, FOUNTAIN, PARK, SQUARE } from "./world/layout";
import { createCharacter, setBlobShadows, surfLook, withBackpack, type GameCharacter } from "./characters";
import { Character } from "./characters/Character";
import { styleRenderer, createStyleFx, type StyleFx } from "./styleScene";
import { CameraRig, FOLLOW } from "./camera";
import { depthMode, depthRendererOptions } from "./depth";
import { smoothsItself } from "./worldStyles";
import { PICTURE } from "./picture";
import { rendererSlot } from "./rendererSlot";
import { townSlot, type MadeTown } from "./townSlot";
import { SunShadowAnchor, installStableSunShadowFilter } from "./sunShadow";
import { Steer, Gait, Hop, angleDiff, avoidPeopleInWay, followsTerrain, smoothstep, type BlockingPerson } from "./movement";
import { LAND, Ledges } from "./ledges";
import { coach } from "./coach";
import { Wading, Splashes, floorY, waterY, bayHold, SEA_LEVEL, SHORE, SWIM, BAY } from "./water";
import { Rides, SHALLOWS, type Ride } from "./rides/Rides";
import { SpeedFeelLoader } from "./rides/speedFeelLoader";
import { CocosShow, cocosReferent } from "./cocosShow";
import { cocosMission, type CocosMissionPhase } from "./cocosMission";
import { learnerLabel } from "../content/learner";
import { KeepsakeInHand } from "./keepsake";
import { keepsakeFor } from "../content/keepsakes";
import { cenoteGuide, registerCenoteTown, townNpcs } from "./cenoteTour/town";
import { Undersea } from "./rides/undersea";
import { CAR, CAR_DRIFT, BOAT_DRIFT, BOAT, BAY_EDGE, controlsFrom, pointAndGo, DRIVE_STICK_DEADZONE, type Controls } from "./rides/drive";
import { PHONE_CAMERA_COURSE_RATE, PHONE_DRIVE_CAMERA, PHONE_DRIVE_STEER, phoneCarSteer, phoneHelmAngle } from "./rides/phoneDriveAssist";
import { RIDES } from "./world/rides";
import { ROAD_EDITION, ROAD_UI, type RoadEdge } from "../content/road";
import { cabinetNear, cabinetPose, type TownGame } from "./arcade/cabinets";
import { REVIEW_START, type ReviewGo, type ReviewStart } from "./arcade/reviewGo";
import { ArcadeMode, useArcade } from "./arcade/mode";
import { isPhoneDevice, reducedMotion, richFx } from "./quality";
import { RUINS, ruinsGround } from "./world/mexican";
import { compose, variety, type Sentence } from "../convo/compose";
import { PepeDiscovery } from "./ruinsDiscovery";
import { covers } from "./talkShot";
import { npcVoice } from "../content/voices";
import { isRuinsChat } from "../content/ruinsChats";
import { ruinsTalkReferent } from "./world/talkNatural";
import { PHOTO_WALK_NPC, PHOTO_WALK_SITUATION } from "../content/photo-walk-lines";
import { SURF_SPOT } from "./world/surf";
import { backInTown, loadRoadMode, RoadEntry, walkEdge } from "./road/entry";
import { isPlayWay, playWay, setPlayWay, type PlayWay, type WordGame } from "./road/save";
import { SEA_EDITION } from "../content/sea";
import { loadSeaMode, SeaEntry, seaReturn, cameraPose, crossingPose, RETURN_SETTLE, RETURN_SPEED, type SeaHandoff } from "./sea/entry";
import { TownQuests } from "./photowalk/mode";
import { photoSightline } from "./photowalk/finder";
import { useTownQuests, type Destination } from "./photowalk/store";
import { isTownQuest, type PhotoSpot } from "../content/townQuests";
import { useSurf } from "./surf/store";
import { RIDE_NAMES } from "../content/rides";
import { type GameMode, ModeRegistry } from "./kit/modes";
import { FrameFade } from "./kit/frameFade";
import type { ModeHost } from "./kit/host";
import { scoreShot } from "./kit/scoreShot";
import { BILLIARDS_NPC } from "../content/billiards-lines";
import { BilliardsMode, BILLIARDS_PLACE } from "./billiards/mode";
import { makeCue, TABLE_NAME, TABLE_PROMPT, type TableView } from "./billiards/table";
import type { Do, SurfArrow } from "./surf/logic";
import { FLOOD_INCOMING_INTRO, invitationLocation, invitationTitle, OFFICE_TASK } from "../content/phoneCalls";
import { TownPhone } from "./phone/Phone";
import { inTownRuins, reactionTestSpot, TownReactions } from "./life/townReactions";
import { speakTownLine } from "./life/townVoice";
import { showTownCaption } from "./kit/townCaption";
import { showNpcCaption } from "./kit/npcCaption";
import { estimatedSpeech, PassingLine } from "./life/passingLine";
import { ActorTalk, talkVoice } from "./talkNatural/binding";
import type { ReactKind } from "../content/reacts";
import { freeToWalk, type PhoneSnapshot } from "./phone/schedule";
import type { FriendMeeting } from "./phone/meeting";
import { createSurfMode } from "./surf/mode";
import { createTaxiMode, TAXI_APPROACH } from "./taxi/mode";
import { taxiSightline } from "./taxi/sightline";
import { richMiniGame } from "./kit/miniGameFeel";
import { BARISTA_PROMPT, createBaristaMode, type ServingDrag } from "./barista/mode";
import { BARISTA_CONVERSATION } from "../content/barista";
import { createPoolMode } from "./pool/mode";
import { GYM_ENTRY } from "../content/gym-entry";
import { createGymMode } from "./gym/entry";
import { CinemaMode } from "./cinema/mode";
import { CINEMA_TICKETS } from "./cinema/program";
import { GYM_MAT } from "./world/gymMat";
import { createLoteriaMode, type LoteriaMode } from "./loteria/mode";
import { loteriaDusk } from "./loteria/scene";
import { BETOS_STAND, LOTERIA_APPROACH } from "./loteria/location";
import { HOTEL_POOL, HOTEL_POOL_ENABLED, hotelPoolKidY, inHotelPool, POOL_CIRCLE, POOL_ENTRY, POOL_TALK, POOL_KIDS, POOL_SITUATION } from "./world/pool";
import type { OcclusionField } from "./occlusion";
import type { PropFader } from "./fade";
import { IS_CINEMATIC, STYLED } from "./style";
import type { Cinematic } from "./real/cinematic";
import { townLedgeDynamics } from "./townCollision";
import { initTownCollision, TOWN_COLLISION_METADATA_OFFSET } from "./townCollisionCache";
import { DailyBoard } from "./noticeboard/posting";
import { BOARD } from "./noticeboard/prop";
import { prepareTownCollision } from "./townCollisionPreparation";
import { boardBlocksView, CUT, withCutout } from "./cutout";
import type { TalkPresentation } from "./talkFraming";
import type { bindTownTalk } from "./talkNatural/view";
import { FLIGHT_SECONDS, flightAt } from "./flyover";
import { directionsTarget, GLYPH_BEACON_HEIGHT, Guidance, objectiveWalkContinues } from "./guidance";
import { NavGrid } from "./nav";
import { Session } from "./session";
import { Ambient, Chatter, walkerLook } from "./ambient";
import { ROOM_PEOPLE } from "./world/roomPeople";
import { KaraokeMode } from "./karaoke/mode";
import { KARAOKE_MARK, KARAOKE_PLACE, KARAOKE_PROMPT } from "./karaoke/stage";
import { AMBIENT_LINES, STAFF_LINES, VENDOR_LINES } from "../content/ambient";
import { ambientVoice } from "../content/voices";
import { audio } from "./audio";
import { TOWN_SOUNDS } from "./townSounds";
import { MODE_SAMPLES, nearLevel, surfLevel, surfaceAt, type Surface } from "./soundscape";
import { radio } from "../radio";
import { Dust } from "./dust";
import { Pigeons } from "./pigeons";
import { audioDiagnosticsEnabled, audioDiagnosticsPaused, subscribeAudioDiagnostics } from "../convo/audioDiagnostics";
import { NPCS, type Look } from "../content/npcs";
import { LOCATIONS, placeLt } from "../content/locations";
import { SITUATIONS, SITUATION_BY_ID, loadSituation, prefetchSituations } from "../content/situations/catalog";
import { whenLoaded } from "./prefetch";
import { EXPECTED } from "../content/wander";
import type { SituationDef, SituationMeta } from "../content/types";
import { picturesOn, useStore, type HudState, type Toast } from "../state/store";
import { sceneDuringLine, sceneFor } from "../ui/scenes";
import { sitProgress } from "../state/progress";
import { textTexture, rand } from "./world/util";
import { givenItem } from "./given";
import { L, TL } from "../ui/i18n";
import { roleSaid } from "../convo/compose";
import { EDITION } from "../edition";
import type { GameApi, JoystickTouch, NametagLayout, PlacedNametag, TagBox, WalkPlace } from "./gameRef";
import { attachPad, effectiveStick, type PadLink } from "./padLink";
import { STATION_PHONE } from "./world/stationPhone";
import { THEME } from "./world/theme";
import { caveLure } from "./cave";
import { CAVE_ZONE, caveWays, groundsBounds, preferredCaveEntry } from "./cave/groundsPlan";
import { emptyCave, gateState, CHAMBERS, GATES, SPAWNS, TREE_SIT as CAVE_TREE, TREES, type CaveSave } from "./cave/plan";
import type { caveGateGrid } from "./cave/routing";
import type { CaveQuest } from "./cave/quest";
import type { CaveView } from "./cave/Cave";
import { CENOTE_TOUR, ORDERED_ROUTE, pickerSituations, ROUTE } from "../content/route";
export type { GameApi } from "./gameRef";

const CAVE_TREE_AT = TREES[1];

type WalkTarget = { photoHeading?: number; kind: "library" | "library-seat" | "npc" | "door" | "exit" | "point" | "cave-entry" | "glyph" | "tree"; id?: string; bookId?: string; guided?: boolean; onward?: boolean; place?: { id: WalkPlace; enterBuilding: boolean }; directions?: Destination | null };
type GuideTarget = WalkTarget & { x: number; z: number; person?: { x: number; z: number } };
type GuideMode = "objective" | "cave";

interface NpcActor { id: string; ch: GameCharacter; home: THREE.Vector3; rot: number; tag: HTMLDivElement; tagBounds: PlacedNametag; tagSize?: [number, number]; sit?: boolean; waved: boolean; approach?: THREE.Vector3; alux?: { next: number; hop: number } }
const isGymTrainer = (actor: NpcActor) => actor.id === GYM_ENTRY.npc;
interface ZoneState { id: string; group: THREE.Group; colliders: import("./world/util").Colliders; nav: NavGrid; interior?: Interior; cave?: { view: CaveView; syncGates: ReturnType<typeof caveGateGrid> } }

/** Walking, the jog one falls into outdoors after a moment on the move, and running (Shift, the stick at its edge). */
const WALK = 4.4, JOG = 6.0, RUN = 7.4;
/** The realistic look's rooms: there one sees how fast that walk is, so a walk indoors is one (the stick at its edge: a
 *  brisk one), and Shift is the pace of the street's first steps. */
const STROLL = 1.95, BRISK = 2.2;
/** How long one walks steadily one way before the jog (s), and how long it takes to come on. */
const JOG_AFTER = 1.5, JOG_EASE = 0.9;

/** Where the learner stands in the airport on the very first visit, just off the plane. */
const ARRIVAL = { x: -14, z: -1, rot: Math.PI };
/** (`?ahead=0`: each picture when its turn comes, for comparing) */
const AHEAD = typeof location === "undefined" || !/[?&]ahead=0/.test(location.search);
const RUINS_GATEWAY = THEME.ruins?.walk ? {
  x: THEME.ruins.x + RUINS.e + 0.7,
  z: THEME.ruins.z + RUINS.gate,
  halfWidth: RUINS.gateHalf,
} : undefined;
const RUINS_RESIDENTS = new Set(["custodio", "pintora", "rosario"]);
const isCall = (s: SituationMeta) => s.mode === "phone" || s.mode === "video" || s.location === "phone";
const cenoteGrounds = THEME.cenote?.open && groundsBounds(THEME.cenote.x, THEME.cenote.z, WORLD.minX);
/** A point `d` metres in front of someone facing `rot` (0 = +Z), turned towards them. */
/** A person's name tag: their name, their role in the practised language (in the Spanish chosen: roleSaid) and in the
 *  learner's language under it (unless it is the same word, like "Barista"). */
function nameTagHtml(def: (typeof NPCS)[string]): string {
  const lt = def.role.lt.toLowerCase() === def.role.en.toLowerCase() ? "" : `<i lang="${EDITION.helper}">${def.role.lt}</i>`;
  return `<b>${def.name}</b><span lang="${TL}">${roleSaid(def)}</span>${lt}`;
}

function inFrontOf(x: number, z: number, rot: number, d: number) {
  return { x: x + Math.sin(rot) * d, z: z + Math.cos(rot) * d, rot: rot + Math.PI };
}
/** Marks the way-finding cells under one of the room's townspeople (a circle of radius `r` at x, z) as taken, so walks
 *  are planned round them. (Not the NPCs': a walk to one must end next to them, and their spots can be tucked in.) */
function blockNav(nav: NavGrid, x: number, z: number, r: number) {
  const reach = r + nav.cell * 0.5;
  for (let ox = -reach; ox <= reach + 1e-6; ox += nav.cell * 0.5) for (let oz = -reach; oz <= reach + 1e-6; oz += nav.cell * 0.5) {
    if (Math.hypot(ox, oz) > reach) continue;
    const i = nav.idx(x + ox, z + oz);
    if (i >= 0) nav.blocked[i] = 1;
  }
}

/** Where to go to talk to someone standing at `sp`: their `ax/az` when they have one (across a counter, a stall or a
 *  table; then `person` is where they stand, for the beacon), else their own spot. */
function talkAt(sp: { x: number; z: number; ax?: number; az?: number }) {
  return sp.ax !== undefined && sp.az !== undefined ? { x: sp.ax, z: sp.az, person: { x: sp.x, z: sp.z } } : { x: sp.x, z: sp.z };
}
/** How far apart the learner and someone standing talk (m, between the two; owner, 27 Nov 2026): a scene's arrival
 *  puts the learner `arrive` from them (it was 2.2–2.3, across the room), and a conversation started nearer than `min`
 *  (walked up nose to nose) steps them back to `near`. */
const TALK_STAND = { min: 1.05, near: 1.2, arrive: 1.3 };
/** Close enough to talk to someone (the "Kalbėtis" prompt shows): `talkDist` under this. */
const TALK_RANGE = 2.9;
/** How long a walk to a spot waits at most for a car of the traffic in its way (s), then gives up as when held up. */
const CAR_WAIT = 12;
/** How far `p` is from talking to `n`: from them, or from their spot to talk from plus a metre. */
function talkDist(n: NpcActor, p: { x: number; z: number }) {
  const d = Math.hypot(n.home.x - p.x, n.home.z - p.z);
  return n.approach ? Math.min(d, Math.hypot(n.approach.x - p.x, n.approach.z - p.z) + 1) : d;
}

/** What people at work do with their hands while they wait for you: wipe the counter, or type (a till, a keyboard,
 *  the flowers on the stall). The rest look round, shift their weight, scratch their head. */
const AT_WORK: Record<string, "wipe" | "type"> = {
  mia: "wipe", marco: "wipe", dot: "wipe", whitaker: "wipe", russo: "wipe",
  diaz: "type", priya: "type", olivia: "type", chuck: "type", ben: "type", chloe: "type", okafor: "type", aaron: "type",
  gloria: "type", marco_host: "type", walter: "type", jake: "type", kevin: "type", nina: "type", reyes: "type",
  carter: "type", marcus: "type", tyler: "type", mrs_lee: "type", brooks: "type", greg: "type", kate: "type", paul: "type",
  emily: "type",
};

/** The tree camera’s original portrait offset follows the scene strip in styles.css. */
function talkPictureHeight(h: number): number {
  return h <= 620 ? 100 : h <= 700 ? Math.max(100, h * 0.2) : Math.min(230, Math.max(110, h * 0.25));
}

let talkFramingModule: Promise<typeof import("./talkFraming") | undefined> | undefined;
function loadTalkFraming() {
  return talkFramingModule ??= import("./talkFraming").catch(() => { talkFramingModule = undefined; return undefined; });
}

export class Game implements GameApi {
  readonly light = false;
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  rig: CameraRig;
  town!: Town;
  private libraryDoor?: Door;
  private libraryChairGlow?: THREE.Mesh<THREE.CircleGeometry, THREE.ShaderMaterial>;
  private libraryGlowFade = 0;
  private libraryGlowMotion?: MediaQueryList;
  readonly noticeboard = EDITION.id === "es" ? new DailyBoard(phrase => this.town.noticeboard?.paint(phrase)) : undefined;
  zone!: ZoneState;
  private zones = new Map<string, ZoneState>();
  private rideModeWarmups = 0;
  private rideModeWarmPending = false;
  private roomWarmup?: string;
  player!: GameCharacter;
  private playerLook!: Look;
  private normalPlayer!: GameCharacter;
  private surfPlayer?: GameCharacter;
  get outfit(): "surf" | null { return this.surfPlayer && this.player === this.surfPlayer ? "surf" : null; }
  private cocosShow?: CocosShow;
  private coconutCloseUntil = 0;
  private keepsake = new KeepsakeInHand();
  keepsakeKind() { return this.keepsake.kind; }
  private npcs: NpcActor[] = [];
  /** The room's townspeople (roomPeople.ts) and the pairs of them talking. */
  private extras: GameCharacter[] = [];
  private extraChats: Chatter[] = [];
  /** The staff among them with one line to say (roomPeople.ts `says`). */
  private staff: { ch: GameCharacter; says: string; female: boolean }[] = [];
  private npcLayer: THREE.Group = new THREE.Group();
  private guidance = new Guidance();
  private sun!: THREE.DirectionalLight;
  private hemi!: THREE.HemisphereLight;
  private sky!: THREE.Mesh;
  /** Trial world styles (Settings → "Pasaulio stilius"); null for the original "blocks" look. */
  private fx: StyleFx | null = null;
  private keys = new Set<string>();
  /** Movement keys / the stick held when a reading card opened: they stop the walk and don't close the card (b41). */
  private adHeldKeys = new Set<string>();
  private adStickHeld = false;
  private gymHeldKeys = new Set<string>();
  private joy = { x: 0, y: 0 };
  // A fresh touch can take ownership; a lifted stick keeps it until another input takes over.
  private phoneDriveTouch: { ride: Ride; phase: "pressed" | "held" | "released" } | null = null;
  private waterNeutral = false;
  private waterActionHeld = false;
  private waterFade = false;
  private streetWorld!: TownStreet;
  private vel = new THREE.Vector3();
  private lastHeading = 0;
  private heading = Math.PI;
  private autoPath: [number, number][] | null = null;
  private autoTarget: WalkTarget | null = null;
  private guidedWalk: GuideMode | null = null;
  private walkRevision = 0;
  private zoneRevision = 0;
  private caveGuideMode: GuideMode = "objective";
  private walkCheck = { time: 0, remaining: Infinity, wait: 0, personWait: 0, again: 0 };
  /** the piece of the way they are on: where it began and where it goes */
  private walkLeg: { to: [number, number] | null; x: number; z: number } = { to: null, x: 0, z: 0 };
  private lastBlockedTap = -Infinity;
  private clock = new THREE.Clock();
  private t = 0;
  private hudT = 0;
  sceneStripTop?: number;
  private moveT = 0;
  private stillT = 0;
  /** Footsteps and dust: the distance walked since the last step, and the speed a moment ago (stopping short). */
  private stepDist = 0;
  private lastSpeed = 0;
  private dust = new Dust();
  private pigeons!: Pigeons;
  private pathT = 0;
  private session: Session | null = null;
  private talkNpc: NpcActor | null = null;
  /** Where the learner's head is (kept up to date in updateNpcs): the people's eyes and heads turn to it (characters:
   *  `watch`); and the head of the person the learner talks with, for the player's own. */
  private learnerAt = new THREE.Vector3();
  private talkAt = new THREE.Vector3();
  /** The grotto's tree speaks without a figure and keeps its own camera. */
  private talkTree = false;
  private talkCast: NpcActor[] = [];
  private talkSpeaker: NpcActor | null = null;
  private talkCamera?: TalkPresentation;
  private pepeDiscovery?: PepeDiscovery;
  private pepeVoice?: AbortController;
  private pepeQuote?: Sentence;
  private readonly pepeSight = new THREE.Vector3();
  private naturalView?: ReturnType<typeof bindTownTalk>;
  /** Who speaks on the phone, and until when. */
  private callVoice?: { id: string; until: number };
  private get talkLayout() { return this.talkCamera?.layout ?? null; }

  private hudBoxCache: TagBox[] = [];
  private hudCheck = 0;
  private tagLayer: HTMLDivElement;
  private nametagLayout: NametagLayout | null = null;
  private placedNametags: PlacedNametag[] = [];
  private benchReturn: THREE.Vector3 | null = null;
  private ads?: TownAds;
  private nearest: { kind: "ad" | "library" | "bench" | "noticeboard" | "npc" | "staff" | "door" | "exit" | "ride" | "out" | "climb" | "glyph" | "tree" | "mode" | "phonebooth" | "passport" | "movie-tickets"; id: string; label: string; prompt?: NonNullable<HudState["prompt"]> } | null = null;
  private cinema?: CinemaMode;
  /** Puerto Colibrí's grotto (src/game/cave): its listening quest while the player is down there; what shows of it
   *  from the cenote; how long the player has swum at its mouth (swimming on in goes in). */
  cave: CaveQuest | null = null;
  private caveCode?: typeof import("./cave/zone");
  private caveLoading?: Promise<void>;
  private caveGates = 0;
  private caveLure: THREE.Group | null = null;
  private cavePushT = 0;
  /** The grotto's ways in (cave/grounds.ts): the ones a word has been said about; the one within reach now; the one
   *  gone in by (coming out of the grotto's water or its cleft comes up there). */
  private caveHinted = new Set<string>();
  private nearWay: string | null = null;
  private stoneFraming?: number;
  private stoneExit?: { stone: import("./cave/plan").Stone; gate: import("./cave/plan").Gate };
  private caveWalkShotUntil = 0;
  private caveVia: string | null = null;
  /** The titles of the tips about the ways in that were shown (taken down on going in: the grotto has its own card). */
  private dropIn = 0;
  private townCam: { pitch: number; dist: number } | null = null;
  private pushDoorT = 0;
  private transitioning = false;
  private arcade?: ArcadeMode;
  private billiards!: BilliardsMode;
  private gym!: ReturnType<typeof createGymMode>;
  private barista: ReturnType<typeof createBaristaMode> | null = null;
  private karaoke: KaraokeMode | null = null;
  private taxi: ReturnType<typeof createTaxiMode> = null;
  private frameFade = new FrameFade((fade) => useStore.getState().setHud({ fade, fadeOnFrames: this.frameFade.active }));
  private readonly phone = new TownPhone();
  private readonly reactions = new TownReactions(() => this.reactionsBlocked());
  streetLife!: StreetLife;
  private phoneWatch: (() => void)[] = [];
  private readonly debugAudio = audioDiagnosticsEnabled();
  private wasHidden = false;
  private conversationLoads = 0;
  private sceneDelays = new Set<ReturnType<typeof setTimeout>>();
  private meeting: FriendMeeting | undefined;
  private loadMeeting = false;
  private officeRequested = false;
  private modeHost!: ModeHost;
  private cenoteTour: ReturnType<typeof registerCenoteTown<NpcActor>>;
  private greeting?: ActorTalk;
  private quests!: TownQuests;
  /** The first visit's look at the town from the air (flyover.ts): how long it has been going (s). */
  private flight: { t: number } | null = null;
  /** The flight comes as a film (real/flight.ts), as long as it is on the screen. */
  private flightFilm?: import("./real/flight").FlightFilm;
  private npcToSits = new Map<string, SituationMeta[]>();
  private secondary = new Map<string, SituationMeta>();
  private mapPanel: THREE.Mesh | null = null;
  private pointer = { down: false, id: -1, x: 0, y: 0, moved: 0, button: 0 };
  private raycaster = new THREE.Raycaster();
  private chest = new THREE.Vector3();
  private moveVel = new THREE.Vector3();
  private cabinetPin = new THREE.Vector2(NaN, NaN);
  private lastCabinetCue?: string;
  private tmpV = new THREE.Vector3();
  private disposed = false;
  private screenW = 0;
  private screenH = 0;
  /** A phone held sideways, by the size the picture has now (useScreen's SIDEWAYS_PHONE, without waiting for the
   *  browser's media query: after a rotation that can still say what the screen was a moment ago). */
  private get sidewaysPhone() { return this.screenW > this.screenH && this.screenH <= 520; }
  private readonly visualViewport = window.visualViewport;
  private resizeObserver: ResizeObserver | null = null;
  private ambient!: Ambient;
  private carVisuals?: CarVisuals;
  private firstExteriorAt?: number;
  private firstExteriorDraw?: () => void;
  private enteringFirstExterior = false;
  private replyToExteriorError?: (retry: boolean) => void;
  private crashShadersScheduled = false;
  private crashShaderProbes?: THREE.Group;
  private crashShadersReady = false;
  private unbindAmbience: (() => void) | null = null;
  private ambienceAllowed = () => {
    const st = useStore.getState();
    return !this.disposed && !document.hidden && !st.conv.active && !st.hud.panel && !this.cave?.readerBlocking;
  };
  /** A room (the fixed camera, a floor at 0), as against the town and a place like the grotto (Interior.wild). */
  private get room() { return !!this.zone?.interior && !this.zone.interior.wild; }
  private get wild() { return this.zone?.interior?.wild ?? null; }
  /** Walking under the player's own control (movement.ts): the direction pressed, the turn and the speed, a hop. */
  private steer = new Steer();
  // At the helm a held stick keeps the same world direction, even on the way back.
  private helmSteer = new Steer(0, false);
  private gait = new Gait();
  private gaitOn = false;
  private hop = new Hop();
  private joyRun = false;
  /** How long the player has walked steadily one way (the jog comes on after JOG_AFTER), and which way that was. */
  private jogT = 0;
  private jogDir: number | null = null;
  /** What can be jumped onto outdoors, from the town's own geometry (ledges.ts), and the shallows (water.ts). */
  private ledges: Ledges | null = null;
  private wading = new Wading();
  private splashes = new Splashes();
  private wet = false;
  private washT = 0;
  /** What one can drive (rides/Rides.ts): the convertibles and the boat; the jump button held (a brake at the wheel). */
  rides!: Rides;
  readonly modes = new ModeRegistry({
    read: () => useStore.getState().hud.modeScreen,
    set: (modeScreen) => {
      const st = useStore.getState();
      if (st.hud.modeScreen?.kind === "menu" && st.hud.modeScreen !== modeScreen) st.dismissRideToasts();
      st.setHud({ modeScreen });
    },
  }, (holding) => holding ? radio.hold("mode-scene") : radio.release("mode-scene"));

  get pool() { return this.modes.get("pool") as NonNullable<ReturnType<typeof createPoolMode>> | undefined; }
  // The surf overlay and browser diagnostics use the original controller.
  get surf() { return (this.modes.get("surf") as ReturnType<typeof createSurfMode>)?.play ?? null; }
  /** The surf event is held for the end card's lesson button. */
  private pendingSurf: { data: unknown } | null = null;
  private brake = false;
  private pad?: PadLink;
  /** Where a tap from the wheel or the helm sent the car or the boat (it drives there by itself until it is there, is
   *  stuck, or the player takes the wheel): how long it has got nowhere (s), whether it is stopping, how long it is
   *  still to back up with the wheel the other way round (a turn in three: a tap behind a parked car), how many times
   *  it has backed up, how long it has been going (s). */
  rideGoal: { x: number; z: number; still: number; stopping: boolean; back: number; turn: boolean; tries: number; age: number } | null = null;
  private bumpT = 0;
  private braked = false;
  private dustT = 0;
  /** At a wheel: the way the camera looks along (the car's course: in a slide it is seen side on), how far it has
   *  pulled back for the speed, the lens's widening, whether the kick out of a slide has been heard. */
  private rideCourse = 0;
  private crestAim = 0;
  private rideBack = 0;
  private rideFov = 0;
  private speedFeelLoader?: SpeedFeelLoader;
  private get speedFeel() { return this.speedFeelLoader?.current; }
  private roadTownView?: THREE.PerspectiveCamera;
  private road?: RoadEntry;
  private sea?: SeaEntry;
  private seaMooring?: Ride["home"];
  private fpsAverage = 0;
  private lastRender = 0;
  private lastRenderWasRoad = false;
  private hornAt = -Infinity;
  private trafficReplyAt?: number;
  private kicked = false;
  /** Swimming (water.ts SWIM): in deep water now; how far into the stroke's pose (0–1); a dive: how long it still
   *  lasts (s) and how far under (0–1); the stroke's last splash. */
  private swimming = false;
  private swimK = 0;
  private diveT = 0;
  private diveK = 0;
  private strokeT = 0;
  private swimTip = false;
  /** What a dive shows (rides/undersea.ts), and the air's own fog and the camera's lean to go back to after it. */
  private undersea!: Undersea;
  private airFog: THREE.Fog | null = null;
  private dry: THREE.Object3D[] = [];
  private airCam: { pitch: number; dist: number } | null = null;
  /** Stepping out of a door by itself (m still to go), so the street shows ahead. */
  private stepOut = 0;
  /** The foot that came down last (the legs' swing, Character.stepPhase), for the footsteps. */
  private stepN: number | null = null;
  /** What the follow camera keeps clear of, from the town's own geometry (occlusion.ts), and the trees that fade out of
   *  its way (fade.ts). */
  private field!: OcclusionField;
  private fader!: PropFader;
  private initialization?: Promise<void>;
  private initialDrawn = false;
  private zoneTimers = new Set<ReturnType<typeof setTimeout>>();
  private collisionPreparation: ReturnType<typeof prepareTownCollision>;
  private ledgeTimer?: ReturnType<typeof setTimeout>;
  private readingSeat?: ReadingSeat;
  onLibraryReader?: GameApi["onLibraryReader"];
  onLibraryShelf?: GameApi["onLibraryShelf"];
  onLibraryAction(action: Parameters<NonNullable<GameApi["onLibraryAction"]>>[0], chairIndex?: number, bookId?: string) {
    if (this.zone?.id !== "library" || this.transitioning || this.disposed) return;
    if (action === "browse") this.onLibraryShelf?.(bookId);
    else if (chairIndex !== undefined) {
      if (!this.readingSeat) this.registerReadingSeat();
      this.modes.start(READING_SEAT, String(chairIndex));
    }
  }
  private registerReadingSeat() {
    this.readingSeat = new ReadingSeat({
      room: () => this.zone?.id === "library" ? this.zone : null,
      player: () => this.player, rig: this.rig,
      canStart: () => this.modeHost.canStart(true) && !useStore.getState().conv.active
        && !radio.store.getState().open && !this.rides.riding && !this.swimming && !this.hop.air,
      prepare: () => this.prepareMode(),
      approach: (x, z, index) => {
        this.walkTo(x, z, { kind: "library-seat", id: String(index) });
        return !!this.autoPath?.length;
      },
      approaching: () => this.autoTarget?.kind === "library-seat" && !!this.autoPath?.length,
      cancelApproach: () => { if (this.autoTarget?.kind === "library-seat") this.stopAutoWalk(); },
      place: (x, z, rot) => this.placeOnFoot(x, z, rot, true),
      // A chair keeps the walking HUD and the existing listening source, with no mini-game audio bed.
      entered: () => { this.modes.entered(READING_SEAT); this.updateHud(); },
      left: () => {
        this.modes.left(READING_SEAT);
        this.nearest = null;
        useStore.getState().setHud({ prompt: null });
      },
      save: () => this.savePlace(), reader: (index) => this.onLibraryReader?.(index),
      reducedMotion: () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
    });
    this.modes.register(this.readingSeat);
  }
  get libraryChair() { return this.readingSeat?.chairIndex ?? null; }
  standFromLibrary() { if (this.modes.owns(READING_SEAT)) this.modes.exit(true); }
  private releaseRoomArt?: () => void;
  onReady?: () => void;
  onExteriorError?: (retry: () => void, back: () => void) => void;

  constructor(private container: HTMLElement, tagLayer: HTMLDivElement,
    private exteriorModels?: Promise<ExteriorCarModels>) {
    this.tagLayer = tagLayer;
    const q = useStore.getState().settings.quality;
    const depth = depthMode();
    if (this.snapSunShadow) installStableSunShadowFilter();
    const kind: THREE.WebGLRendererParameters = { antialias: q === "high" && !smoothsItself(useStore.getState().settings.worldStyle), powerPreference: "high-performance", ...depthRendererOptions(depth) };
    this.renderer = rendererSlot.take?.(kind, q === "high") ?? new THREE.WebGLRenderer(kind); // (made before the game: the realistic look, behind the title page)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, q === "high" ? 1.75 : 1));
    this.renderer.shadowMap.enabled = q === "high";
    // soft edges come from the sun's shadow.radius (three.js no longer has PCFSoftShadowMap)
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    setBlobShadows(q !== "high");
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);
    this.rig = new CameraRig(1, depth);
    this.syncSize();
    styleRenderer(this.renderer, this.rig.cam, q);
    for (const s of SITUATIONS) {
      const ids = s.npc === "sam" || s.npc === "emma" ? ["sam", "emma"] : [s.npc];
      for (const id of ids) {
        const list = this.npcToSits.get(id) ?? [];
        list.push(s);
        this.npcToSits.set(id, list);
      }
      // secondary speakers (Marco the server, Harold the guard, Mark at the party…) point to the main NPC
      for (const id of s.npcs ?? []) if (id !== "sam" && id !== "emma" && !this.secondary.has(id)) this.secondary.set(id, s);
    }
  }

  init(linked?: string | null, debug?: "billiards" | "barista") {
    return this.initialization ??= this.initialize(linked, debug);
  }

  private async initialize(linked?: string | null, debug?: "billiards" | "barista") {
    if (this.disposed) return;
    if (useStore.getState().screen !== "loading") useStore.getState().setScreen("loading");
    if (this.drawnCars) { this.exteriorModels ??= prepareExteriorCars(); void this.exteriorModels.catch(() => {}); }
    const collision = import.meta.env.PROD && townCollisionAsset && !STYLED
      ? prepareTownCollision(townCollisionAsset, TOWN_COLLISION_METADATA_OFFSET) : undefined;
    this.collisionPreparation = collision;
    let collisionBytes: ArrayBuffer | undefined, made: MadeTown | undefined; // (made before the game: the realistic look, behind the title page)
    try {
      await startupTask();
      if (this.disposed) return;
      this.setupLights();
      made = townSlot.take?.(useStore.getState().settings.quality);
      this.town = made?.town ?? buildTown({ movableParking: true, finalParking: true });
      if (EDITION.id === "es") this.libraryDoor = this.town.doors.find((door) => door.loc === "library");
      await startupTask();
      if (this.disposed) return;
      if (collision) collisionBytes = await collision.join();
    } finally {
      collision?.cancel();
      this.collisionPreparation = undefined;
    }
    if (this.disposed) return;
    const st = useStore.getState();
    const { field, ledges, fader } = initTownCollision(this.town, collisionBytes, (next) => {
      this.ledgeTimer = setTimeout(() => {
        this.ledgeTimer = undefined;
        if (!this.disposed) next();
      }, 16);
    }, made?.walls);
    this.field = field;
    this.ledges = ledges;
    this.fader = fader;
    withCutout(this.town.group);
    await startupTask();
    if (this.disposed) return;
    const nav = made?.people?.nav ?? townWalkingNav(this.town.colliders);
    this.zones.set("town", { id: "town", group: this.town.group, colliders: this.town.colliders, nav });
    // pigeons round the fountain (in the town's group, so they are hidden indoors); their wings when they take off
    this.pigeons = new Pigeons(FOUNTAIN.x, FOUNTAIN.z, 4.6, 9.5);
    this.pigeons.onTakeOff = (n) => {
      if (this.ambienceAllowed()) audio.flutter(Math.min(1, 0.5 + n * 0.15));
    };
    this.town.group.add(this.pigeons.group);
    // passers-by walk between shop doors, the square, the beach and the bus stop
    if (made?.people) (this.ambient = made.people.ambient).settle();
    else this.ambient = new Ambient(nav, townWalkerPlaces(this.town.doors), st.settings.quality, this.town.seats, this.town.colliders, true);
    this.ambient.onHonk = (car) => this.reactions.honk(car);
    this.ambient.onBump = (walker, look) => this.reactions.bump(walker, look);
    this.streetLife = new StreetLife(this.streetWorld = new TownStreet(this.town.group, nav, this.town.colliders, this.ambient,
      this.rig.cam, () => this.player, () => useStore.getState().progress.profile?.look.top,
      this.field, () => this.screenW <= 600 && this.screenW < this.screenH || this.sidewaysPhone));
    // what one can drive: the convertibles at the curb with their people in them, the boat at the pier
    const game = this;
    this.rides = new Rides({
      cam: this.rig.cam, colliders: this.town.colliders, ledges: this.ledges, nav, ambient: this.ambient, quality: st.settings.quality,
      get player() { return game.player; },
      canStepOnDeck: p => this.cinematic?.feet(p)?.canStepOnDeck(p) ?? true,
      people: () => (this.zone.interior ? [] : this.npcs.filter((n) => n.ch.root.visible).map((n) => n.home)),
      say: (line, voice, female, ch) => {
        if (this.modes.active?.id !== "taxi") this.saysAloud(line, female, ch, voice);
      },
      thud: (k) => { if (this.bumpT <= 0) { audio.bump(Math.min(1, 0.35 + k * 0.65)); this.bumpT = 0.12; } },
      crashSound: (sound, k) => { audio.carCrash(sound, k); if (sound === "crunch" && !this.modes.owns("taxi")) this.rig.jolt(k); },
      carImpact: (target) => this.reactions.crash(this.ambient, target),
      allowsCrashes: () => this.zone.id === "town" && !this.modes.owns("road"),
      allowsHints: () => this.allowsRideHints(),
      rescue: (put) => {
        const ride = this.rides.riding;
        const hud = useStore.getState();
        hud.setHud({ fade: 1 });
        const cancel = this.afterZoneDelay(() => {
          if (this.rides.riding === ride && this.speedFeel?.release()) this.dust.clearRolling();
          put();
          useStore.getState().dismissRideToasts("stuck");
          const car = this.rides.riding;
          if (car) { this.rig.yaw = car.m.heading; this.rig.target.set(car.m.x, 0, car.m.z); this.rig.snap(); }
          useStore.getState().setHud({ fade: 0 });
          if (car === ride) this.showRideToast({ kind: "info", title: L("Mašina vėl gatvėje"), ms: 2600 });
        }, 280);
        return () => {
          cancel();
          if (!this.transitioning) useStore.getState().setHud({ fade: 0 });
        };
      },
      freed: () => {
        useStore.getState().dismissRideToasts("stuck");
        this.showRideToast({ kind: "info", title: L("Mašina išlaisvinta"), body: L("Ji pati pasitraukė ten, kur laisva."), ms: 2600 });
      },
      waiting: () => this.showRideToast({ kind: "tip", title: L("Kelias užimtas"), body: L("Mašina sustoja pati. Pasuk į šoną ir apvažiuok arba pavažiuok atbulas."), ms: 5000 }, "waiting"),
      stuck: () => this.showRideToast({ kind: "tip", title: L("Užstrigai?"), body: useStore.getState().hud.showTouch ? L("Patrauk vairalazdę žemyn – važiuosi atbulas.") : L("Rodyklė žemyn – važiuosi atbulas."), ms: 5000 }, "stuck"),
      aground: () => this.showRideToast({ kind: "tip", title: L("Čia per sekli vieta"), body: useStore.getState().hud.showTouch ? L("Patrauk vairalazdę žemyn – valtis atsitrauks nuo kranto.") : L("Rodyklė žemyn – valtis atsitrauks nuo kranto."), ms: 5000 }),
      splash: (x, y, z, dx, dz, k) => this.splashes.burst(x, y, z, dx, dz, k),
      launchSound: () => audio.splash(0.9),
      fan: (x, y, z, dx, dz, k) => this.splashes.fan(x, y, z, dx, dz, k),
      outdoors: () => !this.zone.interior && !this.covered,
      openRoad: (car, controls) => this.road?.openEdge(car, controls),
      openSea: (boat) => this.sea?.openEdge(boat) ?? false,
    }, RIDES, this.town.group.children.filter((o) => o.userData.boat));
    this.carVisuals = new CarVisuals(this.town.parkedCars, this.ambient, (mesh) => this.rides.releaseCrashVisual(mesh));
    ledges.dynamic = townLedgeDynamics(this.ambient, this.rides);
    const { fleet } = this.town.parkedCars;
    fleet.cars.forEach((entry, index) => {
      const ride = this.rides.createModeCar({ ...entry.spot, id: `parked-${index}` }, entry.root, () => fleet.take(entry));
      ride.crashParking = {
        visual: () => entry.visual, solo: () => entry.taken && !entry.driven,
        take: () => fleet.take(entry, false), untake: () => fleet.untake(entry),
      };
    });
    this.rides.onLeft = (x, y, z, rot) => this.leftRide(x, y, z, rot);
    this.rides.onStuck = () => this.showRideToast({ kind: "info", title: L("Čia išlipti nėra kur"), body: L("Pavažiuok truputį toliau.") });
    this.undersea = new Undersea(RIDES.deep, RIDES.rocks);
    const clearTaxiSightline = taxiSightline(this.town.group, this.town.parkedCars.group, this.pigeons.group);
    const host: ModeHost = this.modeHost = {
      acting: () => new ActorTalk(),
      npc: (id) => this.npcs.find((n) => n.id === id)?.ch,
      player: () => this.player, rig: this.rig, rides: this.rides, standTaxi: this.town.parkedCars.taxi, doors: this.town.doors, time: () => this.t,
      add: (...objects) => this.scene.add(...objects),
      canStart: (indoors) => !this.disposed && !this.session?.active && !useStore.getState().hud.panel
        && !this.cave?.readerBlocking && !this.transitioning && !this.flight && this.rideTimer === undefined && (indoors || !this.zone.interior),
      fade: (fn) => { if (this.transitioning || this.disposed) return false; this.fadeThen(() => { if (!this.disposed) fn(); }); return true; },
      taxiReset: (fn) => {
        if (this.transitioning || this.disposed) return false;
        this.transitioning = true;
        this.frameFade.start(fn, 0.02, 0.18);
        return true;
      },
      exitMode: () => this.modeExit(),
      splash: (x, y, z, dx, dz, k) => this.splashes.burst(x, y, z, dx, dz, k),
      hideNpc: (id, hidden) => { const n = this.npcs.find((q) => q.id === id); if (n) n.ch.root.visible = !hidden; },
      // a mini-game's recorded effects load as it starts, and its room and music play while it runs (audio.bed)
      entered: (id) => {
        if (id === "road" || id === "sea") this.phoneDriveTouch = null;
        this.speedFeelLoader?.cancel();
        this.modes.entered(id);
        audio.preload(MODE_SAMPLES[id] ?? []);
        if (id !== "barista" || richMiniGame()) audio.bed(id);
      },
      left: (id) => {
        if (!this.modes.owns(id)) return;
        this.modes.left(id); audio.bed(null);
        if (id === "road" && this.rides.riding) this.boardCarWater(this.rides.riding);
        this.arcade?.returnedFrom(id);
      }, owns: (id) => this.modes.owns(id),
      portrait: () => this.container.clientHeight > this.container.clientWidth * 1.15,
      prepare: () => this.prepareMode(),
      place: (x, z, rot) => this.placeOnFoot(x, z, rot),
      updatePose: (dt, heading) => this.updateModePose(dt, heading),
      board: (ride) => this.boardRide(ride, true),
      startTownDrive: (ride) => {
        const mode = this.modes.active;
        if (mode?.townDrive === ride && this.rides.riding === ride && this.zone.id === "town") this.loadTownSpeedFeel(ride, mode);
      },
      drive: (dt, controls) => this.updateRide(dt, controls,
        this.zone.id === "town" && this.modes.active?.townDrive === this.rides.riding),
      horn: () => this.horn(),
      dismount: (x, z, rot, keepParked) => {
        const point = this.rides.riding && this.rides.carExit(this.rides.riding)?.clone();
        this.endRide(keepParked);
        const p = point ?? this.player.root.position;
        this.placeOnFoot(x ?? p.x, z ?? p.z, rot ?? this.heading);
      },
      snapTaxi: ({ m, mesh }, dimensions, pickup, bankRetry) => {
        this.releaseTownSpeedFeel();
        this.rideCourse = m.heading;
        this.rig.target.set(m.x, 0, m.z);
        if (!this.rig.snapTaxi({ position: mesh.position, heading: () => m.heading, ...dimensions }, clearTaxiSightline, pickup, bankRetry)) return false;
        this.applyWalkingViewShift(this.screenW, this.screenH, false);
        return true;
      },
      scoreShot: (beside) => {
        const { root: { position: p }, height } = this.player;
        const subject = new THREE.Box3(
          new THREE.Vector3(p.x - 0.35, p.y, p.z - 0.35),
          new THREE.Vector3(p.x + 0.35, p.y + height + 0.15, p.z + 0.35),
        );
        return scoreShot(subject, this.heading, this.rig.cam.aspect, this.rig.space,
          (x, z) => this.zone.colliders.blocked(x, z, 0.65), beside);
      },
    };
    this.modes.register(createSurfMode(host, (outfit) => this.dressPlayer(outfit)));
    this.modes.register(this.taxi = createTaxiMode(host));
    this.modes.register(this.quests = new TownQuests(host, {
      spots: this.town.photoSpots.concat(this.ambient.traffic.filter((car) => car.kind === "colectivo").map((car): PhotoSpot => ({
        id: "colectivo",
        get x() { return car.mesh.position.x; },
        get y() { return car.mesh.position.y + 1.35; },
        get z() { return car.mesh.position.z; },
        visible: () => car.mesh.visible && !!car.whole,
      })), this.rides.list.filter((ride) => ride.id === "muelle" || ride.id === "playa").map((ride): PhotoSpot => ({
        id: "lancha",
        get x() { return ride.mesh.position.x; },
        get y() { return ride.mesh.position.y + 0.6; },
        get z() { return ride.mesh.position.z; },
        visible: () => ride.mesh.visible,
      }))),
      available: () => this.questAvailable(),
      cameraReady: () => this.rig.mode === "follow",
      zone: () => this.zone.id,
      guide: (id) => {
        const door = this.town.doors.find((door) => door.loc === id);
        if (!door || this.zone.id !== "town") return;
        this.walkTo(door.outX, door.outZ, { kind: "point" });
        if (this.autoPath?.length) {
          this.autoTarget = { kind: "point", directions: useTownQuests.getState().directions, guided: true };
          this.pathT = 0;
        }
      },
      guidePhoto: ({ x, z, rot }) => {
        this.leaveBench();
        this.walkTo(x, z, { kind: "point", id: "photowalk", photoHeading: rot, guided: true });
        this.pathT = 0;
      },
      cancelPhotoGuide: () => {
        if (this.autoTarget?.kind !== "point" || this.autoTarget.id !== "photowalk") return;
        this.autoPath = null;
        this.autoTarget = null;
      },
      walkable: (x, z) => z >= SHORE.limit
        && this.zone.nav.free(this.zone.nav.idx(x, z)),
      visible: (camera, spot) => photoSightline(camera, spot, (x, y, z) => this.field.solidAt(x, y, z)),
      returnTo: () => this.npcs.find(({ id }) => id === PHOTO_WALK_NPC)?.approach,
      actor: () => this.npcs.find(({ id, ch }) =>
        this.quests.handlesNpc(id) && ch.root.visible && ch.root.position.distanceTo(this.player.root.position) < 8)?.ch,
    }));
    if (THEME.roomExtras.cantina) {
      this.modes.register(this.arcade = new ArcadeMode(host, {
        here: () => this.zone.id === BILLIARDS_PLACE,
        place: ({ x, z, rot }) => {
          useStore.getState().setHud({ ride: null, prompt: null });
          this.placeOnFoot(x, z, rot, true);
        },
        start: (id, option) => this.modes.start(id, option),
        holdRadio: (playing) => playing ? radio.hold("arcade") : radio.release("arcade"),
        visit: (id) => this.visitArcadeGame(id),
        refocus: () => {
          if (this.disposed) return;
          this.updateHud();
          requestAnimationFrame(() => {
            if (useStore.getState().hud.prompt?.kind === "arcade" && !this.modes.engaged)
              document.querySelector<HTMLButtonElement>(".hud .prompt")?.focus({ preventScroll: true });
          });
        },
      }));
    }
    this.road = new RoadEntry({
      ...host,
      cabinetAvailable: () => this.zone.id === BILLIARDS_PLACE && useArcade.getState().playing === "road",
      environment: () => ({ sky: this.sky, fog: this.scene.fog as THREE.Fog | null, hemi: this.hemi, sun: this.sun,
        environment: this.scene.environment, environmentIntensity: this.scene.environmentIntensity }),
      roadSign: (edge) => this.town.roadSigns.get(edge.id),
      roadOpening: (edge) => edge === ROAD_EDITION.edge ? this.town.roadOpening : undefined,
      viewport: () => ({ width: this.screenW, height: this.screenH }),
      approach: (roadApproach) => {
        const state = useStore.getState();
        if (!!state.hud.roadApproach !== roadApproach) state.setHud({ roadApproach });
      },
      holdTownPose: () => {
        if (this.roadTownView) this.rig.cam.copy(this.roadTownView, false);
        this.speedFeel?.holdTownPose(this.screenW, this.screenH);
        this.sky.position.copy(this.rig.cam.position);
      },
      clearTownHud: () => {
        this.releaseTownSpeedFeel();
        this.nearest = null;
        this.tagLayer.style.visibility = "hidden";
        useStore.getState().setHud({ prompt: null, ride: null, fast: false, speedLines: false });
      },
      speedFeel: (acquire) => {
        if (acquire) this.loadSpeedFeel(acquire);
        return this.speedFeel;
      },
      left: (id) => { this.speedFeel?.restoreTownPose(); this.tagLayer.style.visibility = ""; host.left(id); },
      deferLift: () => this.road?.deferLift(),
      returnCar: (car, onFoot, edge) => this.returnRoadCar(car, onFoot, edge),
    });
    this.modes.register(this.road);
    const indoorStageHost: ModeHost = {
      ...host,
      fade: (swap) => {
        if (this.transitioning || this.disposed) return false;
        this.transitioning = true;
        audio.sfx("door");
        this.frameFade.start(swap);
        return true;
      },
    };
    this.barista = createBaristaMode(indoorStageHost, {
      room: () => this.zone.id === BARISTA_CONVERSATION.location ? this.zone.group : null,
      mia: () => this.npcs.find((actor) => actor.id === BARISTA_CONVERSATION.npc)?.ch,
      guests: () => this.extras,
      place: (x, z, rot) => this.placeOnFoot(x, z, rot, true),
      savePlace: () => this.savePlace(),
    });
    this.modes.register(this.barista);
    this.modes.register(this.karaoke = new KaraokeMode({
      ...host,
      canStart: () => host.canStart(true) && !useStore.getState().conv.active && !this.conversationLoads && !radio.store.getState().open,
      prepare: () => { host.prepare(); this.resetFootInput(); },
      entered: (id) => this.modes.entered(id),
      left: (id) => { this.modes.left(id); if (!this.disposed) this.updateHud(); },
    }, {
      room: () => this.zone.id === KARAOKE_PLACE ? this.zone.group : null,
      audience: () => this.extras.slice(0, 2),
      place: (x, z, rot) => this.placeOnFoot(x, z, rot, true),
    }, radio));
    this.modes.register(createPoolMode(host));
    if (SEA_EDITION.enabled) {
      this.sea = new SeaEntry({
        ...host,
        environment: () => ({ sky: this.sky, sea: this.town.sea, rings: this.splashes, fog: this.scene.fog as THREE.Fog | null, hemi: this.hemi, sun: this.sun }),
        clearTownHud: () => {
          this.nearest = null;
          this.tagLayer.style.visibility = "hidden";
          useStore.getState().dismissRideToasts();
          useStore.getState().setHud({ prompt: null, ride: null, fast: false, speedLines: false });
        },
        left: (id) => { this.tagLayer.style.visibility = ""; host.left(id); },
        returnBoat: (boat, onFoot, handoff) => this.returnSeaBoat(boat, onFoot, handoff),
        tip: (title, body) => this.showRideToast({ kind: "tip", title: L(title), body: L(body) }),
      });
      this.modes.register(this.sea);
    }
    this.modes.register(createLoteriaMode({
      ...host,
      fade: (swap) => {
        if (this.transitioning || this.disposed) return false;
        this.transitioning = true;
        this.frameFade.start(swap, 0, { ramp: 0.12, peak: 0.88 });
        return true;
      },
    }, {
      npc: (id) => this.npcs.find((n) => n.id === id)?.ch,
      prop: (id) => this.town.group.getObjectByName(id),
      dusk: () => loteriaDusk(this.sky, this.sun, this.hemi, this.scene.fog),
      save: () => this.savePlace(),
    }));
    this.modes.register(this.billiards = new BilliardsMode(host, {
      table: () => this.zone.id === BILLIARDS_PLACE
        ? this.zone.group.getObjectByName(TABLE_NAME)?.userData.table as TableView ?? null : null,
      tina: () => this.npcs.find((actor) => actor.id === BILLIARDS_NPC)?.ch,
      place: (x, z, rot) => this.placeOnFoot(x, z, rot, true),
      save: () => this.savePlace(),
    }));
    this.cenoteTour = registerCenoteTown(this.modes, host, {
      container: this.container, undersea: this.undersea, inTown: () => !this.disposed && this.zone?.id === "town",
      wasHidden: () => this.wasHidden, cancelRide: () => this.cancelRide(), resetFootInput: () => this.resetFootInput(),
      save: () => this.savePlace(), drawStats: () => this.drawStats(),
      actors: () => this.npcs, colliders: () => this.zone.colliders, ambient: this.ambient,
      spawnNpc: (spot) => this.spawnNpc(spot), disposeNpc: (actor) => this.disposeNpc(actor),
    });
    if (EDITION.id === "es") {
      this.cinema = new CinemaMode({
        ...host,
        canStart: () => host.canStart(true) && !useStore.getState().conv.active && !this.conversationLoads && !radio.store.getState().open,
        prepare: () => { host.prepare(); this.resetFootInput(); },
        place: (x, z, rot) => this.placeOnFoot(x, z, rot, true),
        entered: id => { this.tagLayer.style.visibility = "hidden"; this.modes.entered(id); },
        left: id => { this.tagLayer.style.visibility = ""; this.modes.left(id); if (!this.disposed) this.updateHud(); },
      }, () => this.zone.id === "museum");
      this.modes.register(this.cinema);
    }
    this.modes.register(this.gym = createGymMode(indoorStageHost, {
      room: () => this.zone.id === GYM_ENTRY.location ? this.zone.group : null,
      trainer: () => this.npcs.find(isGymTrainer)?.ch,
      heading: () => this.heading,
      place: (x, z, rot) => this.placeOnFoot(x, z, rot, true),
      savePlace: () => this.savePlace(),
      viewport: () => ({ width: this.screenW, height: this.screenH }),
    }));
    this.scene.add(this.npcLayer, this.guidance.group, this.ambient.group, this.rides.group, this.dust.group, this.splashes.group, this.undersea.group);
    // (a place like the grotto keeps the camera inside itself: Interior.wild.space)
    this.rig.space = {
      free: (a, b) => (this.wild ? this.wild.space.free(a, b) : this.zone?.interior ? 1 : this.field.free(a, b)),
      inside: (q) => (this.wild ? this.wild.space.inside(q) : !this.zone?.interior && this.field.solidAt(q.x, q.y, q.z, 0.15)),
      overSolid: (x, z) => !this.zone?.interior && this.field.overSolid(x, z),
    };
    // what shows of the grotto from the cenote (a glow in the cave's mouth)
    this.caveLure = caveLure();
    if (this.caveLure) this.town.group.add(this.caveLure);
    const prof = st.progress.profile!;
    this.playerLook = withBackpack({ ...prof.look, female: prof.look.female ?? prof.gender === "f" });
    this.player = this.normalPlayer = createCharacter(this.playerLook);
    this.player.fidgets = false;
    this.scene.add(this.player.root);
    // (the clip list loads meanwhile: the town doesn't wait for it, a conversation's first line does, audio.play)
    void audio.init();
    audio.volume = st.settings.volume;
    audio.sounds = st.settings.sounds;
    this.unbindAmbience = useStore.subscribe(() => {
      if (!this.ambienceAllowed() || useStore.getState().settings.volume <= 0) audio.stopAmbience();
    });
    await startupTask();
    if (this.disposed) return;
    const jump = debug === "billiards" ? { zone: BILLIARDS_PLACE, spawn: TABLE_PROMPT }
      : debug === "barista" ? { zone: BARISTA_CONVERSATION.location, spawn: BARISTA_PROMPT }
      : linked ? this.scenarioArrival(SITUATION_BY_ID[linked]) : undefined;
    const { place, launchedLanchas } = useStore.getState().progress;
    const saved = place && (place.zone === "town" || INTERIOR_IDS.includes(place.zone) || (place.zone === CAVE_ZONE && caveWays().length));
    const fly = !jump && !saved && this.wantsFlight();
    if (jump ? jump.zone === "town" : place?.zone === "town" || fly) {
      await this.awaitExterior();
      if (this.disposed) return;
    }
    for (const [id, parked] of Object.entries(launchedLanchas ?? {})) {
      const boat = this.rides.find(id);
      if (boat?.beach && [parked?.x, parked?.z, parked?.rot].every(Number.isFinite)) this.rides.resetPosition(boat, parked);
    }
    if (jump) {
      const berth = place?.zone === "town" ? place.boat : undefined;
      const boat = berth && this.rides.find(berth.id);
      if (boat?.kind === "boat" && berth && [berth.x, berth.z, berth.rot].every(Number.isFinite)) {
        const launch = boat.beach?.launch;
        const position = launch && berth.z > SHORE.edge ? launch : berth;
        this.rides.resetPosition(boat, { ...position, z: Math.max(BAY.z0 + 5, position.z) });
      }
      this.enterZone(jump.zone, jump.spawn, true);
    } else if (place && saved) {
      if (place.zone === CAVE_ZONE && caveWays().some(({ id }) => id === place.caveVia)) this.caveVia = place.caveVia!;
      const spot = { x: place.x, z: place.z, rot: place.rot };
      const entering = this.enterZone(place.zone, place.zone === "town" ? backInTown(spot) : spot, true);
      if (entering) await entering;
      if (this.disposed) return;
      if (place.zone === "town") this.ambient.clearPlayerSpawn(this.player.root.position, 0.38);
      if (place.zone === "town" && place.boat) {
        const saved = place.boat, boat = this.rides.find(saved.id);
        if (boat?.kind === "boat" && [saved.x, saved.z, saved.rot].every(Number.isFinite)) {
          const launch = boat.beach?.launch;
          const position = launch && saved.z > SHORE.edge ? launch : saved;
          this.rides.resetPosition(boat, { ...position, z: Math.max(BAY.z0 + 5, position.z) });
          if (this.rides.restoreBoat(boat, this.t)) {
            const mooring = saved.mooring;
            this.seaMooring = mooring && [mooring.x, mooring.z, mooring.rot].every(Number.isFinite) ? mooring : launch ?? boat.home;
            this.sea?.prefetch(boat);
            this.snapSeaBoat(boat);
          }
        }
      }
    }
    if (this.disposed) return;
    if (!this.zone) {
      if (fly) this.beginFlight();
      else this.enterZone("airport", ARRIVAL, true);
    }
    this.phoneWatch.push(useStore.subscribe((state, previous) => {
      const h = state.hud, before = previous.hud;
      const openedGlyph = h.glyph && (!h.glyph.solved || h.glyph.expanded) && h.glyph !== before.glyph;
      if ((h.panel && h.panel !== before.panel) || openedGlyph ||
          (h.modeScreen && h.modeScreen !== before.modeScreen) || (h.phoneCard && h.phoneCard !== before.phoneCard) ||
          (state.conv.active && !previous.conv.active) || (state.screen !== "play" && previous.screen === "play")) this.cancelGuidedWalk();
      if (IS_CINEMATIC && ((h.panel && h.panel !== before.panel) || (state.conv.active && !previous.conv.active))) this.keys.clear();
      if (before.panel === "noticeboard" && h.panel !== before.panel) this.noticeboard?.close();
      if (h.panel === "noticeboard" && state.conv.active) state.setHud({ panel: null });
      if (this.pad?.input) {
        if (h.panel !== before.panel || !!h.glyph !== !!before.glyph || h.modeScreen !== before.modeScreen ||
            !!h.fade !== !!before.fade || h.phoneCard !== before.phoneCard || h.flight !== before.flight ||
            state.conv.active !== previous.conv.active || state.screen !== previous.screen) this.pad.cancel();
      }
      if (state.hud.panel === "phrasebook" && previous.hud.panel !== "phrasebook" && !this.rides.riding && !this.modes.active) {
        this.vel.set(0, 0, 0); this.moveVel.set(0, 0, 0);
        this.gaitOn = false; this.keys.clear(); this.stepOut = 0;
      }
      if (state.conv.active !== previous.conv.active || state.hud.panel !== previous.hud.panel || state.hud.phoneCard !== previous.hud.phoneCard) {
        this.reactions.observe(state.conv.active);
      }
      if (state.hud !== previous.hud || state.conv.active !== previous.conv.active || state.screen !== previous.screen || state.settings !== previous.settings) {
        this.observeStreetAndPhone();
      }
    }), radio.store.subscribe((state, previous) => {
      if (state.open !== previous.open) {
        if (state.open) this.cancelGuidedWalk();
        this.pad?.cancel();
        this.observeStreetAndPhone();
      }
    }));
    if (this.debugAudio) this.phoneWatch.push(subscribeAudioDiagnostics(() => this.observeStreetAndPhone()));
    document.addEventListener("visibilitychange", this.phoneVisibility);
    window.addEventListener("pagehide", this.phonePageHide);
    window.addEventListener("resize", this.onResize);
    window.addEventListener("orientationchange", this.onResize);
    window.addEventListener("pageshow", this.onResize);
    this.visualViewport?.addEventListener("resize", this.onResize);
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(this.onResize);
      this.resizeObserver.observe(this.container);
    }
    this.refreshObjective();
    this.syncSize();
    this.modes.tick(0, !this.zone.interior && !this.flight);
    this.rig.applyPose();
    this.rig.cam.fov = this.rig.fovFor(this.screenW, this.screenH, false);
    this.rig.cam.updateProjectionMatrix();
    this.applyWalkingViewShift(this.screenW, this.screenH, false);
    if (!this.zone.interior) {
      this.rig.cam.updateMatrixWorld();
      this.rides.updateVisuals(0, this.t);
      this.ambient.update(0, this.player.root.position, this.rig.cam.position, this.hop.y, this.hop.air,
        undefined, !this.rides.riding && !this.swimming && !this.aloft);
      this.carVisuals?.update(0);
      this.rides.updateParkingKeys(this.t, !this.flight);
      this.town.update(this.t, 0, this.rig.cam.position);
    }
    this.farCull();
    this.updateNpcs(0, false);
    this.player.update(0);
    this.zone.interior?.update?.(this.t, 0);
    this.wild?.frame?.(this.t, 0, this.rig.cam, this.player.root.position, this.screenH * this.renderer.getPixelRatio());
    this.updateViewLights();
    this.drawTown();
    this.initialDrawn = true;
    this.savePlace();
    this.updateHud();
    this.updateTags();
    this.bindInput();
    this.renderer.setAnimationLoop(this.loop);
    if (IS_CINEMATIC) await this.startCinematic();
    if (this.disposed) return;
    const ready = this.onReady;
    this.onReady = undefined;
    ready?.();
    if (this.disposed) return;
    if (EDITION.id === "es") window.requestAnimationFrame?.(() => {
      const start = () => { if (!this.disposed) void this.startAds(); };
      if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 2000 });
      else setTimeout(start, 0);
    });
    if (import.meta.env.DEV) this.streetLife.devRequest();
    // the town's hints, each when its thing first matters (coach.ts); after the flight, if the visit opens with one
    if (!this.flight) coach.begin(true);
  }

  /** Whether the drawn town's own cars are wanted: the realistic look has cars of its own, so there they only come if it couldn't be shown. (To make them held the picture for half a second at the first step into the street.) */
  private drawnCars = !IS_CINEMATIC;
  private async awaitExterior() {
    if (this.carVisuals?.ready || !this.drawnCars) return;
    for (let late = 0; ; late++) {
      const models = this.exteriorModels ?? prepareExteriorCars();
      this.exteriorModels = undefined;
      try {
        await this.carVisuals!.initialize(models);
        return;
      } catch (error) {
        // (the realistic look doesn't draw these cars at all: it asks for them again by itself, the learner isn't troubled)
        if (!IS_CINEMATIC || this.disposed || late >= 6) throw error;
        console.warn("cars of the town, again", error);
        await new Promise((resolve) => setTimeout(resolve, 800));
        if (this.disposed) throw error;
      }
    }
  }

  /** Renderer counters for the most recent frame. */
  drawStats() {
    const { calls, triangles } = this.renderer.info.render;
    return { calls, triangles };
  }

  /** Renderer counters for the most recent frame, plus the car assets and instances ready to draw. */
  carStats() {
    const models = this.carVisuals?.stats() ?? { trafficModels: 0, parkedModels: 0, taxi: false };
    return { ...this.drawStats(), loadedCarModels: loadedCarModelCount(), ...models };
  }

  private seaDeparture?: ReturnType<typeof crossingPose>;
  private townSeaFrame?: ReturnType<typeof crossingPose>;
  private seaReturnView?: {
    age: number; from: THREE.PerspectiveCamera; offset: THREE.Vector3;
    live: { fov: number; far: number; near: number };
  };
  private seaReturnFrame?: {
    age: number; eye: number[]; rotation: number[];
    live: ReturnType<typeof cameraPose>;
  };
  private presentedWorld?: { serial: number; scene: "town" | "road" | "sea" };

  private presentWorld(scene: "town" | "road" | "sea") {
    if (!import.meta.env.DEV) return;
    this.presentedWorld = { serial: this.renderer.info.render.frame, scene };
    const boat = this.rides.riding;
    this.townSeaFrame = scene === "town" && boat?.kind === "boat"
      ? crossingPose(this.rig.cam, boat.mesh, this.player.root, this.t) : undefined;
  }

  roadDebug() {
    return { ...this.road?.debug(), presented: this.presentedWorld, drawCalls: this.renderer.info.render.calls, fps: this.fpsAverage };
  }

  roadPreviewOptions(options?: readonly string[]) { if (import.meta.env.DEV) this.road?.previewOptions(options); }

  roadSteer(lane: number) { this.road?.steer(lane); }
  roadJumpTimer(seconds?: number) { this.road?.jumpTimer(seconds); }

  wordGameWay(id: WordGame, way?: PlayWay) {
    if (!import.meta.env.DEV) return;
    const town = id === "road" ? ROAD_EDITION.id : SEA_EDITION.id;
    if (isPlayWay(way)) {
      useStore.getState().updateProgress((progress) => setPlayWay(progress, town, id, way));
      this.modes.get(id)?.action?.("way", way);
    }
    return playWay(useStore.getState().progress, town, id);
  }

  wordGameStart(id: WordGame, way: PlayWay = "phrases") {
    if (!import.meta.env.DEV || !isPlayWay(way)) return false;
    if (!this.modes.owns(id) && !this.modes.start(id)) return false;
    const entry = id === "road" ? this.road : this.sea;
    entry?.action("again");
    return entry?.startWay(way) ?? false;
  }

  wordGameForceGate(id: WordGame, correct: boolean) {
    if (!import.meta.env.DEV || !this.modes.owns(id)) return false;
    return (id === "road" ? this.road : this.sea)?.forceGate(correct) ?? false;
  }

  seaDebug() {
    if (!import.meta.env.DEV) return;
    const r = this.rides.riding, cam = this.rig.cam;
    return {
      ...this.sea?.debug(), drawCalls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles,
      presented: this.presentedWorld, departureFrom: this.seaDeparture, townFrame: this.townSeaFrame,
      townBlend: this.seaReturnFrame, edge: BAY.z0,
      town: r?.kind === "boat" ? { id: r.id, phase: this.rides.phase, x: r.m.x, z: r.m.z, heading: r.m.heading,
        speed: r.m.speed, bowZ: r.m.z + r.m.fz * r.m.spec.half, hull: r.mesh.position.toArray(),
        camera: { position: cam.position.toArray(), rotation: cam.quaternion.toArray(), fov: cam.fov } } : undefined,
    };
  }

  seaSteer(lane: number) { if (import.meta.env.DEV) this.sea?.steer(lane); }
  seaTimer(seconds?: number) { if (import.meta.env.DEV) this.sea?.jumpTimer(seconds); }

  seaPlaceBoat(x: number, z: number, heading = Math.PI) {
    const boat = this.rides.riding;
    if (!import.meta.env.DEV || this.modes.active || boat?.kind !== "boat" || this.rides.phase !== "on") return false;
    this.rides.resetPosition(boat, { x, z, rot: heading });
    this.snapSeaBoat(boat);
    return true;
  }

  private sampleFps(road: boolean) {
    const now = performance.now(), ms = now - this.lastRender;
    if (ms > 0 && this.lastRender > 0 && road === this.lastRenderWasRoad) {
      this.fpsAverage = this.fpsAverage ? this.fpsAverage * 0.92 + 80 / ms : 1000 / ms;
    } else if (road !== this.lastRenderWasRoad) this.fpsAverage = 0;
    this.lastRender = now;
    this.lastRenderWasRoad = road;
  }

  /** The very first visit (nothing saved of where the learner was) opens with a few seconds' flight over the town,
   *  down to the airport they have just landed at (flyover.ts; theme.ts `flyover`). Not for someone who asked their
   *  device for less motion. */
  private wantsFlight() {
    return THEME.flyover.length > 1 && !(typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  private beginFlight() {
    this.enterZone("town", { x: AIRPORT_EXIT.x, z: AIRPORT_EXIT.z, rot: AIRPORT_EXIT.rot }, true);
    this.flight = { t: 0 };
    this.player.root.visible = false;
    const f = flightAt(THEME.flyover, 0);
    this.rig.stage = { pos: f.pos, look: f.look, rate: 60 };
    this.rig.mode = "stage";
    this.rig.stageSnap();
    useStore.getState().setHud({ flight: true, zoneBanner: null, prompt: null });
  }
  /** The flight is over, or cut short (any key, a tap, "Praleisti"): into the airport, where the first task is. */
  endFlight() {
    if (this.flightFilm?.on) { this.flightFilm.skip(); return; } // (`startCinematic` goes on from there)
    if (!this.flight || this.transitioning || this.lookWaits) return;
    // (the realistic look makes the airport while one flies: whoever is quicker than that sees the pictures again, no dark room)
    const c = this.cinematic;
    if (c?.room("airport") && !c.ready("airport")) this.coverLook(c.prepare("airport", true).then(() => { if (!this.disposed && this.flight) this.enterZone("airport", ARRIVAL, true); }));
    else this.enterZone("airport", ARRIVAL);
  }

  private setupLights() {
    this.hemi = new THREE.HemisphereLight("#e4f3ff", "#8fbf6a", 1.4);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight("#fff0d8", 2.75);
    this.sun.position.set(-40, 70, 30);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const s = 42;
    Object.assign(this.sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 200 });
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 2.5;
    this.scene.add(this.sun, this.sun.target);
    // sky dome
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color("#5fb0e8") }, mid: { value: new THREE.Color("#a9d8f5") }, bottom: { value: new THREE.Color("#fdf0d8") } },
      vertexShader: "varying vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }",
      fragmentShader: "uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vP; void main(){ float h = normalize(vP - cameraPosition).y; vec3 c = h > 0.15 ? mix(mid, top, smoothstep(0.15, 0.7, h)) : mix(bottom, mid, smoothstep(-0.05, 0.15, h)); gl_FragColor = vec4(c,1.); }",
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), skyMat);
    this.scene.add(this.sky);
    this.fx = createStyleFx({ renderer: this.renderer, scene: this.scene, hemi: this.hemi, sun: this.sun, sky: this.sky, cam: this.rig.cam });
  }

  // ------------------------------------------------------------------ zones

  private getZone(id: string): ZoneState | null {
    if (this.zones.has(id)) return this.zones.get(id)!;
    const cave = id === CAVE_ZONE ? this.caveCode?.buildCaveZone(id) : undefined;
    const it = cave?.interior ?? getInterior(id);
    if (!it) return null;
    addAdStandColliders(it.colliders, id);
    const wb = it.wild?.bounds;
    const nav = wb ? new NavGrid(wb.minX, wb.minZ, wb.maxX, wb.maxZ, 0.5, it.colliders, 0.35) : new NavGrid(-it.w / 2 - 1, -it.d / 2 - 1, it.w / 2 + 1, it.d / 2 + 3, 0.5, it.colliders, 0.35);
    // (a place with a ground plan of its own: its walls and waters are in nobody's way-finding)
    if (it.wild) for (let i = 0; i < nav.blocked.length; i++) { const [x, z] = nav.center(i); if (!it.wild.walkable(x, z, 0.4)) nav.blocked[i] = 1; }
    const z: ZoneState = { id, group: it.group, colliders: it.colliders, nav, interior: it };
    if (cave && this.caveCode) z.cave = { view: cave.view, syncGates: this.caveCode.caveGateGrid(nav) };
    if (id === "visitor-center" && it.group.userData.mapSpot) {
      const m = it.group.userData.mapSpot;
      const tex = new THREE.CanvasTexture(this.town.groundCanvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.mapPanel = new THREE.Mesh(new THREE.PlaneGeometry(m.w, m.h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      this.mapPanel.position.set(m.x, m.y, m.z);
      it.group.add(this.mapPanel);
    }
    this.zones.set(id, z);
    return z;
  }

  /** `via`: through a door ("in" or "out"): the camera starts near the player and settles; out into the street, with
   *  nothing held, the player takes two steps out of the doorway. */
  enterZone(id: string, spawn?: { x: number; z: number; rot: number }, instant = false, via?: "in" | "out", onEntered?: () => void, arrivalHold?: number): void | Promise<void> {
    if (this.disposed || this.enteringFirstExterior) return;
    if (id === CAVE_ZONE && !this.caveCode) {
      if (!caveWays().length) return;
      this.pad?.cancel();
      const from = this.zone;
      return this.caveLoading ??= loadStartupModule(import("./cave/zone")).then((code) => {
        if (this.disposed || this.zone !== from) return;
        this.caveCode = code;
        return this.enterZone(id, spawn, instant, via, onEntered, arrivalHold);
      }).catch((error) => {
        if (this.disposed || this.zone !== from) return;
        if (!this.initialDrawn) throw error;
        this.dropIn = 0;
        this.stopAutoWalk();
        useStore.getState().toast({ kind: "info", title: L("Ten nueiti negalima") });
      }).finally(() => { this.caveLoading = undefined; });
    }
    // The realistic look has rooms of its own. The game's, which gives them their walls and their people, is built in the dark before them:
    // it takes 0.15 to 0.4 seconds, and for so long one stood frozen before the door.
    const later = !instant && arrivalHold === undefined && id !== "town" && !this.zones.has(id) && !!this.cinematic?.room(id);
    let z!: ZoneState;
    const built = () => { const zone = this.getZone(id); if (zone) z = zone; return !!zone; };
    if (!later && !built()) return;
    this.leaveBench();
    this.pad?.cancel();
    const doIt = () => {
      // Transport within town keeps the live street scene, including its actors and their colliders.
      const reuseTownActors = arrivalHold !== undefined && id === "town" && this.zone === z;
      this.arcade?.forgetReturn();
      if (this.rides.water?.returning || this.rides.water?.wet) this.endRide();
      this.ambient.cancelGreeting();
      this.greeting?.release(0);
      this.phone.dismiss();
      if (this.modes.active || this.modes.owns("barista") || this.modes.owns("surf") || this.modes.owns(READING_SEAT)) this.modes.exit(true);
      if (this.flight) {
        this.flight = null;
        this.rig.stage = null;
        this.player.root.visible = true;
        useStore.getState().setHud({ flight: false });
        coach.begin();
      }
      if (this.zone?.id === "town" && id !== "town") this.rides.healCrashes();
      if (this.zone !== z) this.clearNametagLayout();
      if (!reuseTownActors) {
        this.clearActorColliders();
        if (this.zone) this.scene.remove(this.zone.group);
        this.releaseRoomArt?.();
        this.releaseRoomArt = z.interior?.onEnter?.(z.group);
        this.zone = z;
        this.scene.add(z.group);
      }
      this.zoneRevision++;
      this.streetLife?.observe(this.streetSnapshot());
      const indoor = !!z.interior, wild = z.interior?.wild;
      this.jogT = 0;
      this.releaseStoneFraming();
      this.cave?.dispose();
      this.cave = null;
      if (!wild) this.caveVia = null;
      // (out of whatever was driven, and out of the water: on foot wherever this puts them)
      this.endRide();
      this.rides.group.visible = !indoor;
      this.surface(true);
      const requestedSpawn = spawn ?? (z.interior ? z.interior.spawn : { x: 0, z: 0, rot: 0 });
      const sp = id === "library" ? libraryStandingPoint(z, requestedSpawn) : requestedSpawn;
      // (on the sand where it slopes under the sea, if that is where they were)
      const floor = wild ? wild.floor(sp.x, sp.z) : indoor ? 0 : floorY(sp.x, sp.z);
      this.player.root.position.set(sp.x, floor, sp.z);
      this.heading = sp.rot;
      this.player.root.rotation.y = sp.rot;
      this.vel.set(0, 0, 0);
      this.autoPath = null; this.autoTarget = null;
      // still walking (the keys or the stick held through the door): on the other side they keep going the way they now
      // face, at the same pace
      this.steer.carry(sp.rot, indoor ? Math.PI : sp.rot);
      this.gait.sync(sp.rot, this.steer.held ? this.gait.speed : 0);
      this.gaitOn = this.steer.held;
      this.stepOut = via === "out" && !this.steer.held && this.town.walkableAt(sp.x + Math.sin(sp.rot) * 1.4, sp.z + Math.cos(sp.rot) * 1.4) ? 1.2 : 0;
      // (dropped in through a hole in the roof: they fall from up there, into the water)
      this.hop.land(floor + this.dropIn);
      this.dropIn = 0;
      this.fader.reset();
      CUT.r.value = 0;
      this.moveVel.set(0, 0, 0);
      this.nearest = null;
      if (!reuseTownActors) this.spawnNpcs();
      if (via === "in" && indoor && !wild) {
        // (said once the room is really to be seen: on a slow line its soft picture stands there for a while, and the hint would be gone before the room comes)
        const visit = this.zoneRevision; let looks = 0;
        const say = () => {
          const q = useStore.getState(); if (this.disposed || this.zoneRevision !== visit || this.session?.active || this.modes.active || q.hud.panel || document.hidden) return;
          if (this.cinematic?.room(this.zone.id) && this.rig.mode === "interior" && ++looks < 80) { setTimeout(say, 500); return; }
          this.whoIsHere();
        };
        setTimeout(say, 2200);
      }
      // lighting & atmosphere
      this.sky.visible = !indoor;
      this.ambient.group.visible = !indoor;
      this.scene.fog = wild ? wild.fog : indoor ? null : new THREE.Fog("#cfe8f5", 110, 420);
      this.scene.background = wild ? new THREE.Color(wild.background)
        : indoor ? new THREE.Color(z.interior?.background ?? (z.interior?.warm ? "#2b2320" : "#23282e")) : null;
      // outdoors a little less flat fill and a little more sun than before (deeper colours, clearer shapes)
      // (a place like the grotto has its own light on the people there)
      const passportRoom = id === "town-hall";
      this.hemi.intensity = wild ? wild.hemi[2] : id === BILLIARDS_PLACE ? 1.23 : passportRoom ? 1.95 : indoor ? 1.9 : 1.4;
      this.sun.intensity = wild ? wild.sun[1] : id === BILLIARDS_PLACE ? 0.92 : passportRoom ? .82 : indoor ? 1.6 : 2.75;
      this.hemi.color.set(wild ? wild.hemi[0] : "#e4f3ff");
      this.hemi.groundColor.set(wild ? wild.hemi[1] : passportRoom ? "#d2c3ae" : "#8fbf6a");
      this.sun.color.set(wild ? wild.sun[0] : passportRoom ? "#fff4e5" : "#fff0d8");
      this.fx?.zone(indoor, !!z.interior?.warm);
      if (id === "sunny-cup" && THEME.roomExtras.cafeMx && !STYLED) {
        this.renderer.toneMappingExposure = 1.13;
        this.hemi.intensity = 2.15;
        this.hemi.color.set("#f2f0e5");
        this.hemi.groundColor.set("#b7b18b");
        this.sun.color.set("#ffe8c5");
      }
      this.rig.interiorView = z.interior?.camera;
      this.rig.libraryChairFocus = undefined;
      this.libraryChairGlow = id === "library"
        ? z.group.getObjectByName("library-chair-glow") as typeof this.libraryChairGlow : undefined;
      this.libraryGlowFade = 0;
      if (this.libraryChairGlow) {
        this.libraryChairGlow.visible = false;
        this.libraryGlowMotion ??= window.matchMedia?.("(prefers-reduced-motion: reduce)");
      }
      this.rig.libraryEntrance = id === "town" ? this.libraryDoor : undefined;
      this.rig.mode = indoor && !wild ? "interior" : "follow";
      if (indoor && !wild) this.rig.interiorBounds = { w: z.interior!.w, d: z.interior!.d, counter: passportRoom, frontMark: THEME.roomExtras.terminalMx && id === "station" ? STATION_PHONE : undefined, cabinetCorner: !!this.arcade && id === BILLIARDS_PLACE };
      else this.rig.yaw = this.heading;
      // (the follow camera's lean and distance: the town's, or the place's own)
      // (the town's, as the player left it with the wheel, is kept for when they come back up)
      this.rig.homePitch = wild?.camera?.pitch ?? FOLLOW.pitch;
      if (wild?.camera && !this.townCam) { this.townCam = { pitch: this.rig.pitch, dist: this.rig.dist }; this.rig.pitch = wild.camera.pitch; this.rig.dist = wild.camera.dist; }
      else if (!wild && this.townCam) { this.rig.pitch = this.townCam.pitch; this.rig.dist = this.townCam.dist; this.townCam = null; }
      this.caveGuideMode = this.guidedWalk ?? (wild && !this.phoneTask() && this.currentObjective()?.location !== CAVE_ZONE ? "cave" : "objective");
      if (z.cave && this.caveCode) {
        const { view, syncGates } = z.cave;
        this.cave = new this.caveCode.CaveQuest(view, {
          tree: () => this.talkToTree(),
          kinDirection: () => this.frameKinDirection(),
          gates: (save, all) => {
            syncGates(save, all);
            this.caveGates = GATES.reduce((mask, gate, i) => mask | (gateState(gate, save, all).open ? 1 << i : 0), 0);
            this.pathT = 0;
          },
        });
      }
      this.rig.target.copy(this.player.root.position);
      this.rig.snap();
      if (via) this.rig.arrive();
      const st = useStore.getState();
      const loc = LOCATIONS[id];
      const name = id === "town" ? EDITION.town : loc?.name ?? id;
      st.setHud({ zoneName: name, zoneBanner: { title: name, sub: id === "town" ? EDITION.town : loc?.lt }, prompt: null });
      this.afterZoneDelay(() => { if (useStore.getState().hud.zoneBanner?.title === name) useStore.getState().setHud({ zoneBanner: null }); }, 2600);
      this.refreshObjective();
      this.guidedWalk = null;
      if (this.initialDrawn && !this.enteringFirstExterior) this.savePlace();
    };
    const enter = () => { doIt(); onEntered?.(); };
    if (!later && !z.interior && this.initialDrawn && this.firstExteriorAt === undefined) {
      if (this.transitioning) return;
      this.enteringFirstExterior = true;
      this.fadeThen(async () => {
        try {
          if (!await this.prepareFirstExit() || this.disposed) return;
          await this.behindDark(this.cinematic?.prepare("town"), 25000); if (this.disposed) return;
          doIt();
          await new Promise<void>((resolve) => { this.firstExteriorDraw = resolve; });
        } finally {
          this.enteringFirstExterior = false;
        }
        if (this.disposed) return;
        this.savePlace();
        onEntered?.();
      }, arrivalHold === undefined ? 320 : 0, arrivalHold);
    } else if (arrivalHold !== undefined) this.fadeThen(enter, 0, arrivalHold);
    else if (instant) enter();
    else if (this.cinematic && (id === "town" || this.cinematic.room(id))) this.fadeThen(async () => {
      const ready = this.behindDark(this.cinematic?.prepare(id), id === "town" ? 25000 : 9000);
      if (later) { await new Promise((ok) => setTimeout(ok, 0)); if (this.disposed || !built()) return; }
      await ready; if (!this.disposed) enter();
    });
    else this.fadeThen(enter);
  }

  /** The dark (or a soft picture) covers everything while something is made ready: nothing is drawn meanwhile. (Drawing the street that nobody saw took half of the time a room needed on a busy laptop.) */
  private unseen = false;
  private async behindDark(what: Promise<unknown> | undefined, most: number) {
    let done = false; const dark = setTimeout(() => { if (!done) this.unseen = true; }, 160);
    try { await Promise.race([what, new Promise((ok) => setTimeout(ok, most))]); } finally { done = true; clearTimeout(dark); this.unseen = false; }
  }

  private async prepareFirstExit() {
    while (!this.disposed) {
      try {
        await this.awaitExterior();
        return true;
      } catch (error) {
        if (this.disposed) return false;
        if (!this.onExteriorError) throw error;
        const retry = await new Promise<boolean>((resolve) => {
          this.replyToExteriorError = resolve;
          this.onExteriorError!(() => resolve(true), () => resolve(false));
        });
        this.replyToExteriorError = undefined;
        if (!retry) return false;
      }
    }
    return false;
  }

  private fadeThen(fn: () => void | Promise<void>, delay = 320, hold = 120) {
    if (this.transitioning || this.disposed) return;
    this.transitioning = true;
    useStore.getState().setHud({ fade: 1, fadeOnFrames: false });
    if (delay) audio.sfx("door");
    const finish = () => {
      if (!this.disposed) this.afterZoneDelay(() => {
        this.transitioning = false;
        useStore.getState().setHud({ fade: 0 });
      }, hold);
    };
    const failed = (error: unknown) => {
      if (this.disposed) return;
      console.warn("Town transition failed", error);
      useStore.getState().toast({ kind: "info", title: L("Nepavyko įkelti žaidimo"),
        body: L("Patikrink interneto ryšį ir pabandyk dar kartą.") });
      finish();
    };
    const swap = () => {
      try {
        const pending = fn();
        if (pending) void pending.then(finish, failed);
        else finish();
      } catch (error) {
        failed(error);
      }
    };
    if (delay) this.afterZoneDelay(swap, delay);
    else swap();
  }

  private afterZoneDelay(run: () => void, delay: number) {
    const timer = setTimeout(() => {
      this.zoneTimers.delete(timer);
      if (!this.disposed) run();
    }, delay);
    this.zoneTimers.add(timer);
    return () => {
      clearTimeout(timer);
      this.zoneTimers.delete(timer);
    };
  }

  private chosenDatePartner() {
    const p = useStore.getState().progress.profile;
    return p?.datePartner ?? (p?.gender === "f" ? "sam" : "emma");
  }

  private spawnNpcs() {
    this.placedNametags.length = 0;
    this.clearNpcs();
    const spots = this.zone.interior ? this.zone.interior.npcs : townNpcs;
    const partner = this.chosenDatePartner();
    for (const sp of spots) {
      if ((sp.npc === "sam" || sp.npc === "emma") && sp.npc !== partner) continue;
      const poolKid = !this.zone.interior && HOTEL_POOL_ENABLED ? POOL_KIDS.find((kid) => kid === sp.npc) : undefined;
      const actor = this.spawnNpc(sp, poolKid ? hotelPoolKidY(poolKid) : 0);
      if (!actor) continue;
      const { ch } = actor;
      if (sp.sit) { ch.seatY = sp.seat ?? 0.5; ch.setAnim("sit"); }
      ch.busy = AT_WORK[sp.npc] ?? null;
      if (sp.npc === BILLIARDS_NPC) {
        const cue = makeCue();
        cue.name = "billiards-owner-cue";
        cue.position.set(0.04, 0.61, 0.06); cue.rotation.z = 0.12;
        if (ch.reachHand) seatCueGrip(ch.rightHand, cue);
        ch.rightHand.add(cue);
      }
      if (this.zone.cave) actor.alux = { next: 6 + Math.random() * 6, hop: 0 };
      this.npcs.push(actor);
      this.zone.colliders.circles.push({ x: sp.x, z: sp.z, r: 0.45, npc: sp.npc });
    }
    // passers-by step round the people standing in town
    if (!this.zone.interior) this.ambient.obstacles = this.npcs.map((n) => [n.home.x, n.home.z]);
    this.spawnRoomPeople();
  }

  private spawnNpc(sp: NpcSpot, y = 0): NpcActor | undefined {
    const def = NPCS[sp.npc];
    if (!def) return;
    const ch = createCharacter({ ...def.look, female: def.look.female ?? def.gender === "f" });
    ch.watch = this.learnerAt;
    ch.root.position.set(sp.x, y, sp.z);
    ch.root.rotation.y = sp.rot;
    if (this.zone.interior) ch.handSurface = nearbyHandSurface(this.zone.interior?.group ?? this.zone.group, ch.root);
    if (sp.npc === "beto") {
      const { x, z } = BETOS_STAND;
      ch.handSurface = { x0: x - 0.81, x1: x + 0.81, z0: z + 0.36, z1: z + 0.98, top: 0.963 };
    }
    if (sp.npc === "surf" && THEME.surfShack) {
      const { x, z, rot } = THEME.surfShack;
      const frame = new THREE.Object3D();
      frame.position.set(x, 0, z); frame.rotation.y = rot;
      ch.handSurface = handSurface(frame, 0, 1.85, 2.6, 0.66, 1.14);
    }
    this.npcLayer.add(ch.root);
    const tag = document.createElement("div");
    tag.className = "nametag";
    tag.innerHTML = nameTagHtml(def);
    this.tagLayer.appendChild(tag);
    return {
      id: sp.npc, ch, home: ch.root.position.clone(), rot: sp.rot, tag, sit: sp.sit, waved: false,
      tagBounds: { tag, x0: 0, x1: 0, y0: 0, y1: 0 },
      approach: sp.ax !== undefined && sp.az !== undefined ? new THREE.Vector3(sp.ax, 0, sp.az) : undefined,
    };
  }

  private disposeNpc(n: NpcActor) {
    n.ch.rightHand.getObjectByName("billiards-owner-cue")?.traverse((piece) => {
      if (piece instanceof THREE.Mesh) { piece.geometry.dispose(); piece.material.dispose(); }
    });
    n.ch.dispose?.(); this.npcLayer.remove(n.ch.root); n.tag.remove();
  }

  private clearNpcs() {
    for (const n of this.npcs) this.disposeNpc(n);
    this.npcs = [];
  }

  private clearRoomPeople() {
    for (const ch of this.extras) { ch.dispose?.(); this.npcLayer.remove(ch.root); }
    this.extras = [];
    this.extraChats = [];
    this.staff = [];
  }

  private clearActorColliders() {
    this.cenoteTour?.removeGuide();
    // The rooms and the cave keep their collider sets when cached.
    if (this.zone) this.zone.colliders.circles = this.zone.colliders.circles.filter((c) => !c.npc && !c.extra);
  }

  /** The room's townspeople: guests, customers, colleagues (roomPeople.ts), with looks drawn per room. Outdoors the
   *  passers-by are Ambient's. */
  private spawnRoomPeople() {
    this.clearRoomPeople();
    const people = this.zone.interior ? ROOM_PEOPLE[this.zone.id] ?? [] : [];
    const r = rand([...this.zone.id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 100000, 17));
    const talking = new Map<number, GameCharacter>();
    const drawn = this.zone.interior ? this.cinematic?.guests(this.zone.id) : null; // (the realistic look has guests of its own)
    for (const p of people) {
      // (the same draw of the dice either way, so that the room's other people keep their looks)
      const coin = r() < 0.5, female = p.female ?? coin;
      const ch = createCharacter({ ...walkerLook(female, r), carry: p.carry, phone: p.phone ?? (!p.sit && !p.run && r() < 0.5) });
      ch.watch = this.learnerAt;
      ch.noticeWithin = 3.5;
      ch.root.position.set(p.x, p.run ?? 0, p.z);
      ch.root.rotation.y = p.rot;
      if (p.sit !== undefined) { ch.seatY = p.sit; ch.setAnim("sit"); }
      if (p.run !== undefined) { ch.setAnim("run"); ch.moveSpeed = 3.4; }
      if (p.busy) ch.busy = p.busy;
      ch.handSurface = nearbyHandSurface(this.zone.interior?.group ?? this.zone.group, ch.root);
      this.npcLayer.add(ch.root);
      this.extras.push(ch);
      if (drawn && !drawn.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.6)) continue; // (nobody sees them there: no one to greet or to run into)
      if (p.says && STAFF_LINES[p.says]) this.staff.push({ ch, says: p.says, female });
      // nobody walks through them, sitting or standing (and the way-finding goes round them)
      if (p.run === undefined) {
        const r = p.sit !== undefined ? 0.3 : 0.38;
        this.zone.colliders.circles.push({ x: p.x, z: p.z, r, extra: true });
        blockNav(this.zone.nav, p.x, p.z, r);
      }
      if (p.chat !== undefined) {
        const other = talking.get(p.chat);
        if (other) this.extraChats.push(new Chatter(other, ch, r)); else talking.set(p.chat, ch);
      }
    }
  }

  // ------------------------------------------------------------------ input

  private bindInput() {
    this.pad = attachPad({
      used: () => this.setInput("gamepad"),
      disconnected: () => { if (useStore.getState().hud.input === "gamepad") this.setInput(undefined); },
      blocked: () => {
        const { hud } = useStore.getState();
        return !!(hud.fade || this.transitioning || this.rideTimer !== undefined || this.seaReturnView || this.sea?.padHandoff);
      },
      scope: () => {
        const { screen, conv, hud } = useStore.getState();
        if (screen !== "play" || conv.active || this.session?.active || this.conversationLoads || this.sceneDelays.size ||
            hud.panel || this.cave?.readerBlocking || hud.phoneCard || this.caveLoading || this.flight || (this.modes.modal && !this.modes.world) ||
            radio.store.getState().open || useStreet.getState().moment || useSurf.getState().picking) return null;
        const mode = this.modes.active ?? (this.modes.owns(READING_SEAT) ? this.readingSeat : null);
        if (this.modes.engaged || hud.modeScreen) return mode?.padDriving || mode?.padAction ? mode : null;
        const ride = this.rides.riding;
        return ride ? this.rides.phase === "on" ? ride.kind : null : "foot";
      },
      canLook: () => this.rig.mode === "follow" && !this.pointer.down && !this.road?.active && !this.sea?.active,
      orbit: (dx, dy) => {
        this.cancelGuidedWalk();
        this.rig.drag(dx, dy);
      },
      pausedStick: () => { if (this.transitioning || this.caveLoading) this.cancelGuidedWalk(); },
      avatarBounds: () => {
        if (!this.player?.root.visible || this.flight) return;
        const q = this.tmpV.copy(this.player.root.position);
        const width = window.innerWidth, height = window.innerHeight;
        q.project(this.eyeCam);
        const foot = (1 - q.y) * height / 2;
        q.copy(this.player.root.position);
        q.y += this.player.height;
        q.project(this.eyeCam);
        if (q.z < -1 || q.z > 1) return;
        const x = (1 + q.x) * width / 2, head = (1 - q.y) * height / 2;
        const half = Math.max(16, Math.abs(foot - head) * 0.4);
        return new DOMRect(x - half, Math.min(head, foot) - 12, half * 2, Math.abs(foot - head) + 24);
      },
      back: (surface) => {
        if (surface === "meeting") {
          if (this.modes.active?.id !== "friend-meeting") return false;
          this.modeExit();
          return true;
        }
        return this.modes.padBackFrom(surface);
      },
      footBack: () => this.modes.start(this.quests.id, "pause-finder"),
      jump: () => this.jump(),
      interact: () => {
        // (the HUD looks for what is near only every 0.12 s: just after a mode closes, look now)
        if (!this.nearest && !this.rides.riding && !this.modes.active) this.updateHud();
        if (!this.rides.riding && (!this.nearest || !useStore.getState().hud.prompt)) return false;
        this.interact();
        return true;
      },
      horn: () => this.horn(),
      manual: (brake) => {
        if (brake) this.rideGoal = null;
        if (this.inputStick(true) === this.pad?.input) {
          this.stopAutoWalk();
          this.rideGoal = null;
        }
      },
    });
    window.addEventListener("pointerdown", this.onWalkPointer, true);
    window.addEventListener("keydown", this.onKeyDown);
    if (EDITION.id === "es") {
      window.addEventListener("pointerdown", this.onInputPointer, true);
      window.addEventListener("keydown", this.onInputKey, true);
    }
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    const el = this.renderer.domElement;
    // one pointer at a time: while the first finger is down, a second one neither drags nor clicks
    el.addEventListener("pointerdown", (e) => {
      if (this.karaoke?.active) return;
      if (this.pointer.down && e.pointerId !== this.pointer.id && el.hasPointerCapture(this.pointer.id)) return;
      this.pointer = { down: true, id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, button: e.button };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", (e) => {
      if (!this.pointer.down || e.pointerId !== this.pointer.id) return;
      const dx = e.clientX - this.pointer.x, dy = e.clientY - this.pointer.y;
      this.pointer.moved += Math.abs(dx) + Math.abs(dy);
      this.pointer.x = e.clientX; this.pointer.y = e.clientY;
      if (this.pointer.moved > 6 && this.rig.mode === "follow") this.rig.drag(dx, dy);
    });
    el.addEventListener("pointerup", (e) => {
      if (e.pointerId !== this.pointer.id) return;
      const wasClick = this.pointer.down && this.pointer.moved < 8;
      this.pointer.down = false;
      if (wasClick && e.button === 0) this.onClick(e.clientX, e.clientY);
    });
    // an iOS edge gesture, a lost capture…: the touch is over (no click), and the camera may follow again
    const release = (e: PointerEvent) => { if (e.pointerId === this.pointer.id) this.pointer.down = false; };
    el.addEventListener("pointercancel", release);
    el.addEventListener("lostpointercapture", release);
    el.addEventListener("wheel", (e) => { if (!this.karaoke?.active && this.rig.mode === "follow") this.rig.zoom(e.deltaY); }, { passive: true });
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  private setInput(input: HudState["input"]) {
    const st = useStore.getState();
    if (EDITION.id === "es" && st.hud.input !== input) st.setHud({ input });
  }

  private onInputPointer = (e: PointerEvent) => {
    if (e.isTrusted) this.setInput(e.pointerType === "touch" || e.pointerType === "pen" ? "touch" : "keyboard");
  };

  // Typing an answer says nothing about a hardware keyboard: a phone's on-screen keyboard sends keydowns too.
  private onInputKey = (e: KeyboardEvent) => { if (e.isTrusted && !this.typingInField(e)) this.setInput("keyboard"); };

  private async startAds() {
    try {
      const { loadTownAds } = await import("./ads/world");
      this.ads = await loadTownAds(this.scene, () => this.haltForAd(), () => !this.disposed);
      if (import.meta.env.DEV && this.ads) Object.assign(window, { __ads: this.ads.dev(this.rig.cam, this.renderer, this.scene) });
    } catch (error) {
      console.warn("Town ads unavailable", error);
    }
  }

  private adSight = (camera: THREE.Vector3, point: THREE.Vector3) => {
    if (this.zone.interior) return true;
    const steps = Math.ceil(camera.distanceTo(point) / 0.5);
    // At a door the camera may stand under the look's arcade, inside this world's wall: that wall hides nothing.
    let within = this.field.solidAt(camera.x, camera.y, camera.z);
    for (let i = 1; i < steps - 1; i++) {
      const k = i / steps;
      if (!this.field.solidAt(THREE.MathUtils.lerp(camera.x, point.x, k),
        THREE.MathUtils.lerp(camera.y, point.y, k), THREE.MathUtils.lerp(camera.z, point.z, k))) within = false;
      else if (!within) return false;
    }
    return true;
  };

  private typingInField(e: Pick<Event, "target">) {
    const t = e.target as HTMLElement;
    return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat && e.key.toLowerCase() === "g") return;
    this.cancelGuidedWalk();
    if (this.karaoke?.active) {
      if (e.key === "Escape" && !e.repeat) { e.preventDefault(); this.karaoke.action("back"); }
      return;
    }
    if (this.flightFilm?.on && this.lookWaits && !this.typingInField(e)) { if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) { this.endFlight(); e.preventDefault(); } return; }
    if (this.typingInField(e) || this.lookWaits) return;
    if (IS_CINEMATIC && e.target instanceof HTMLElement && (e.target.tagName === "SELECT" ||
        ((e.key === " " || e.key === "Enter") && e.target.closest("button, a[href], [role=button]")))) return;
    // (any key ends the first visit's flight over the town)
    if (this.flight) { if (!e.metaKey && !e.ctrlKey && !e.altKey) { this.endFlight(); e.preventDefault(); } return; }
    const st = useStore.getState();
    const k = e.key.toLowerCase();
    if (e.repeat && this.gymHeldKeys.has(k)) { e.preventDefault(); return; }
    if (st.conv.active) return; // the conversation panel handles its own keys
    if (st.hud.panel === "ad" && /^(w|a|s|d|arrow(up|down|left|right))$/.test(k) && !e.altKey && !e.metaKey && !e.ctrlKey) {
      // Walking away closes the reading card, but only a new press does: a key already held as the learner walked up (and its
      // auto-repeat) used to close the card in the same moment it opened (b41).
      if (!adCardClosesOnKey(k, e.repeat, this.adHeldKeys)) { e.preventDefault(); return; }
      st.setHud({ panel: null });
    }
    else if (st.hud.panel) { if (k === "escape" && !e.defaultPrevented && st.hud.panel !== "phonebooth" && st.hud.panel !== "passport") st.setHud({ panel: null }); return; }
    // (at a glyph stone: its card has the keys; Esc puts it away)
    if (this.cave?.readerBlocking) { if (k === "escape" && !e.defaultPrevented) { e.preventDefault(); if (!e.repeat) this.cave?.close(); } return; }
    if (this.modes.owns("gym")) {
      this.gymHeldKeys.add(k);
      const handled = (!this.transitioning || k === "escape")
        && this.modes.input({ kind: "key", key: k, repeat: e.repeat, keys: this.keys, held: this.gymHeldKeys });
      if (handled || k.startsWith("arrow")) e.preventDefault();
      return;
    }
    if (this.modes.world) {
      if (this.transitioning || (radio.store.getState().open && k !== "r")) return;
      if (this.modes.input({ kind: "key", key: k, repeat: e.repeat, keys: this.keys, shift: e.shiftKey })) {
        e.preventDefault(); return;
      }
    }
    if (this.modes.modal) {
      if (k === "escape") this.modes.exit();
      return;
    }
    if (k === "h" && !e.repeat && this.rides.riding?.kind === "car" && !this.modes.owns("road")) {
      this.horn(); e.preventDefault(); return;
    }
    if (this.modes.active && !this.modes.world) {
      if (!this.transitioning && this.modes.input({ kind: "key", key: k, repeat: e.repeat, keys: this.keys, shift: e.shiftKey })) e.preventDefault();
      return;
    }
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", "shift"].includes(k)) {
      this.phoneDriveTouch = null;
      this.keys.add(k); this.stopAutoWalk(); this.rideGoal = null; e.preventDefault(); return;
    }
    // Space: talk or go in, as E, when there is someone or a door to; else a jump (in the air: the second jump). At a wheel it
    // is the brake, for as long as it is held; swimming, a dive
    if (k === " " && (this.rides.riding || this.rides.water?.returning)) {
      this.phoneDriveTouch = null;
      this.keys.add(" "); this.rideGoal = null; e.preventDefault(); return;
    }
    if (k === " ") {
      if (!this.keys.has(" ")) {
        if (this.nearest && !this.hop.air && !this.swimming && !this.cinematic?.eye()) this.interact(e.repeat); else if (!e.repeat) this.jump();
      }
      e.preventDefault(); return;
    }
    if (k === "e" || k === "enter") {
      const returning = !!this.rides.water?.returning;
      if (!e.repeat || !this.waterActionHeld) this.interact(e.repeat);
      this.waterActionHeld ||= returning || !!this.rides.water?.returning;
      e.preventDefault(); return;
    }
    if (k === "c" && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && this.modes.start(this.quests.id, "camera")) { e.preventDefault(); return; }
    if (k === "m") st.setHud({ panel: "map" });
    if (k === "j") st.setHud({ panel: "journal" });
    if (k === "p") st.setHud({ panel: "phone" });
    if (k === "g") {
      if (this.quests.guiding && this.zone.id !== CAVE_ZONE) this.quests.guideCurrent();
      else this.autoWalkToObjective();
    }
    if ((k === "r" || e.code === "KeyR") && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (st.hud.glyph?.solved && !st.hud.glyph.expanded && this.cave) {
        e.preventDefault();
        if (!e.repeat) this.cave.say(st.hud.glyph.opening);
      } else if (k === "r" && !e.repeat) radio.power();
    }
    if (k === "escape" && !e.repeat && this.zone.id === CAVE_ZONE && !this.transitioning) {
      e.preventDefault();
      this.exitCaveExpedition();
      return;
    }
    if (k === "escape" && !e.repeat && this.modes.start(this.quests.id, "pause-finder")) { e.preventDefault(); return; }
    if (k === "escape" && !e.repeat) st.setHud({ panel: "settings" });
  };
  private onKeyUp = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    this.keys.delete(key);
    this.adHeldKeys.delete(key);
    if (key === "e" || key === "enter") this.waterActionHeld = false;
    this.releaseWaterInput();
    this.gymHeldKeys.delete(key);
    if (this.billiards.release(key)) e.preventDefault();
  };
  private onBlur = () => {
    if (IS_CINEMATIC) this.pointer.down = false;
    this.cancelGuidedWalk();
    this.cancelCabinetDrive();
    this.keys.clear(); this.gymHeldKeys.clear(); this.waterActionHeld = false;
    this.releaseWaterInput(); this.billiards.release(" ", true); this.modes.blur();
  };

  horn() {
    if (useStore.getState().hud.panel || this.transitioning || this.session?.active) return;
    if (this.modes.active?.id === "road") { this.modeAction("road", "horn"); return; }
    const car = this.rides.riding;
    if (this.rides.water?.returning) return;
    if (car?.kind !== "car" || this.rides.phase !== "on" || this.t - this.hornAt < 0.36) return;
    this.hornAt = this.t;
    audio.sfx("horn");
    if (this.ambient.nearbyTraffic(car.m.x, car.m.z, 16) && Math.random() < 0.38) this.trafficReplyAt = this.t + 0.45 + Math.random() * 0.45;
  }

  modeStart(id: string, option?: string) {
    this.modes.start(id, option);
    this.observeStreetAndPhone();
  }

  private returnRoadCar(car: Ride, onFoot: boolean, edge: RoadEdge = ROAD_EDITION.edge) {
    this.pad?.cancel();
    const start = edge.return;
    const sin = Math.sin(start.rot), cos = Math.cos(start.rot);
    const spots = [[0, 0], [5, 0], [0, -3.4], [10, 0]];
    const position = spots.map(([along, across]) => ({
      x: start.x + sin * along + cos * across, z: start.z + cos * along - sin * across, rot: start.rot,
    })).find(({ x, z }) => this.rides.freeParkingAt(car, x, z)) ?? start;
    this.keys.clear();
    this.joy.x = this.joy.y = 0;
    this.brake = false;
    this.speedFeel?.restoreTownPose();
    this.rideFov = 0;
    this.rig.dist /= 1 + this.rideBack;
    this.rideBack = 0;
    if (onFoot && this.rides.riding === car) this.endRide(true);
    this.rides.resetPosition(car, position);
    const step = this.rides.carExit(car);
    if (this.rides.riding !== car) {
      this.placeOnFoot(step?.x ?? position.x, step?.z ?? position.z + 2, position.rot);
      if (!onFoot) this.boardRide(car);
    }
    if (!onFoot && this.rides.riding === car) {
      this.loadTownSpeedFeel(car);
      this.rides.update(0, this.t, null);
      this.rideCourse = this.rig.yaw = position.rot;
      this.rig.target.set(position.x, 0, position.z);
      this.rig.snap();
      useStore.getState().setHud({ ride: "car" });
    } else useStore.getState().setHud({ ride: null });
    this.savePlace();
  }

  private snapSeaBoat(boat: Ride) {
    this.surface(true);
    this.rides.syncBoatRider(boat, this.t);
    this.heading = this.rideCourse = this.rig.yaw = boat.m.heading;
    this.rig.mode = "follow";
    this.rig.target.copy(this.player.root.position);
    this.rig.snap();
    useStore.getState().setHud({ ride: "boat", prompt: null });
  }

  private returnSeaBoat(boat: Ride, onFoot: boolean, handoff?: SeaHandoff) {
    this.pad?.cancel();
    this.keys.clear();
    this.setJoystick(0, 0);
    this.brake = false;
    if (onFoot) {
      const mooring = this.seaMooring ?? boat.home;
      this.endRide(true);
      this.rides.resetPosition(boat, mooring);
      const x = Math.max(WORLD.minX + 3, Math.min(WORLD.maxX - 3, mooring.x)), z = SHORE.top + 1;
      const beach = [0, -5, 5, -10, 10].map((d) => ({ x: x + d, z }))
        .find((p) => this.town.walkableAt(p.x, p.z)) ?? { x, z: z + 5 };
      this.placeOnFoot(beach.x, beach.z, 0);
    } else {
      this.rideFov = 0;
      this.rig.dist /= 1 + this.rideBack;
      this.rideBack = 0;
      this.rides.resetBoatReturn(boat, seaReturn(boat), RETURN_SPEED);
      this.moveVel.set(0, 0, 0);
      this.snapSeaBoat(boat);
      if (handoff) {
        const { camera, time } = handoff, cam = this.rig.cam;
        const offset = camera.position.clone().sub(boat.mesh.position);
        this.seaReturnView = { age: 0, from: camera, offset, live: { fov: cam.fov, far: cam.far, near: cam.near } };
        this.splashes.clearDrops();
        this.splashes.boatRing(0, time, boat.m, { match: true });
      }
    }
    this.savePlace();
  }

  private applySeaReturnView(dt: number, w: number, h: number) {
    this.seaReturnFrame = undefined;
    const state = this.seaReturnView;
    const boat = this.rides.riding;
    if (!state || boat?.kind !== "boat" || this.rig.mode !== "follow") {
      this.seaReturnView = undefined;
      return;
    }
    const { cam } = this.rig, { from, offset } = state;
    state.age = Math.min(RETURN_SETTLE, state.age + dt);
    const mix = smoothstep(0, RETURN_SETTLE, state.age);
    const eye = offset.clone().add(boat.mesh.position);
    if (import.meta.env.DEV) this.seaReturnFrame = { age: state.age, eye: eye.toArray(),
      rotation: from.quaternion.toArray(), live: cameraPose(cam) };
    state.live = { near: cam.near, far: cam.far, fov: cam.fov };
    if (mix === 1) {
      this.seaReturnView = undefined;
      return;
    }
    const view = cam.view?.enabled ? cam.view : undefined;
    if (view && mix > 0) cam.setViewOffset(w, h, view.offsetX * mix, view.offsetY * mix, w, h);
    else cam.clearViewOffset();
    cam.position.lerp(eye, 1 - mix);
    cam.quaternion.slerp(from.quaternion, 1 - mix);
    cam.fov = THREE.MathUtils.lerp(from.fov, cam.fov, mix);
    cam.near = THREE.MathUtils.lerp(from.near, cam.near, mix);
    cam.far = THREE.MathUtils.lerp(from.far, cam.far, mix);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    this.rig.seedFollow();
  }

  private checkRoadEntry() {
    if (this.rides.water?.returning) return;
    if (!this.road || this.zone.interior || this.modes.active || this.modes.modal || this.swimming) return;
    if (this.rides.riding) return;
    const p = this.player.root.position;
    const edge = walkEdge(p.x, p.z, this.vel.x, this.vel.z);
    if (edge && this.road.offer(edge)) this.modes.start("road", "walk");
  }

  setJoystick(x: number, y: number, touch?: JoystickTouch) {
    if (touch === "start") {
      const ride = this.rides.riding;
      this.phoneDriveTouch = ride && this.canPhoneDrive() ? { ride, phase: "pressed" } : null;
    } else if (touch === "release") {
      if (this.phoneDriveTouch?.phase === "held") this.phoneDriveTouch.phase = "released";
      else this.phoneDriveTouch = null;
    } else if (!touch) this.phoneDriveTouch = null;
    if (!x && !y) this.adStickHeld = false;
    // A thumb still on the stick from the walk up neither moves the reader nor closes the card; a new push does (b41).
    else if (this.adStickHeld && useStore.getState().hud.panel === "ad") x = y = 0;
    this.joy.x = x; this.joy.y = y;
    if (x || y) {
      const state = useStore.getState();
      if (state.hud.panel === "ad") state.setHud({ panel: null });
      this.stopAutoWalk();
      this.rideGoal = null;
    }
    else { this.helmSteer.reset(); this.releaseWaterInput(); }
  }

  private inputStick(driving = false) { return effectiveStick(this.joy, this.pad?.input, driving); }
  private get braking() { return this.keys.has(" ") || this.brake || !!this.pad?.input?.brake; }

  private ruinsUnderfoot(x: number, z: number) {
    const ruins = THEME.ruins;
    if (ruins?.walk && this.zone.id === "town") return ruinsGround(x - ruins.x, z - ruins.z);
  }

  /** What the player stands on, for the sound of their steps (soundscape.ts): `raised` on a pier's or a terrace's
   *  boards or a bench (ledges.ts). */
  private underfoot(raised: boolean): Surface {
    const p = this.player.root.position;
    return surfaceAt({ indoor: !!this.zone.interior, warm: !!this.zone.interior?.warm, raised, ruins: this.ruinsUnderfoot(p.x, p.z), x: p.x, z: p.z, beachZ: BEACH_Z, park: PARK });
  }

  /** A jump (Space, or the phone's button): not in a conversation, over a panel or through a door. A second press in
   *  the air is a flip, a third the high jump (much higher, two somersaults in all). */
  jump() {
    this.cancelGuidedWalk();
    const st = useStore.getState();
    if (this.session?.active || st.conv.active || st.hud.panel || this.cave?.readerBlocking || this.transitioning || !this.player) return;
    this.leaveBench();
    if (this.modes.active && this.modes.input({ kind: "jump" })) return;
    // (at a wheel the button is the brake: hold(); in the water it is a dive, and the way back up)
    if (this.rides.riding || this.rides.water?.returning || this.waterNeutral) return;
    if (this.swimming) { this.dive(); return; }
    if (this.hop.air) { if (this.hop.flip()) { audio.jump(this.hop.doubled ? 1.5 : 1.3); if (this.hop.doubled) audio.whoosh(); coach.did("jump"); } return; }
    if (this.hop.start()) { audio.jump(); coach.did("jump"); }
  }

  /** The jump button held down or let go: at a wheel it is the brake. */
  hold(on: boolean) { this.brake = on; if (on) this.rideGoal = null; else this.releaseWaterInput(); }

  /** Under the water for a few breaths (and back up at once on a second press): only where it is deep enough for the
   *  camera to follow. */
  private dive() {
    if (this.diveT > 0) { this.diveT = 0; return; }
    const p = this.player.root.position, sur = waterY(p.x, p.z, this.t);
    if (sur === null || sur - floorY(p.x, p.z) < SWIM.dive + 0.9) { audio.splash(0.5); this.splashes.burst(p.x, sur ?? SEA_LEVEL, p.z, 0, 0, 0.8); return; }
    this.diveT = SWIM.breath;
    this.undersea.build();
    audio.splash(0.9);
    this.splashes.burst(p.x, sur, p.z, 0, 0, 1);
  }

  /** Out of the water's own state at once (a door, a ride, a teleport), or (`all` false) only up from a dive. */
  private surface(all: boolean) {
    this.diveT = 0;
    if (!all) return;
    this.swimming = false; this.swimK = 0; this.diveK = 0;
    if (this.player) {
      this.player.swim = 0; this.player.dive = 0;
      this.player.setBackpack?.(true);
      this.player.wading = false;
    }
    this.underWater(false);
  }

  /** The picture under water or in the air again: the fog, the sky, the camera's lean. */
  private underWater(on: boolean) {
    if (on === !!this.airFog) return;
    if (on) {
      this.airFog = (this.scene.fog as THREE.Fog | null) ?? new THREE.Fog("#cfe8f5", 110, 420);
      this.scene.fog = this.undersea.fog;
      this.scene.background = this.undersea.fog.color;
      this.sky.visible = false;
      // (the town is above the water, out of sight: left out of the picture, but for the pier and the boats' hulls,
      // so a dive costs a phone less than the street does)
      for (const o of this.town.group.children) if (o.visible && !o.userData.boat && !/^pier/.test(o.name)) { o.visible = false; this.dry.push(o); }
      this.ambient.group.visible = false;
      this.npcLayer.visible = false;
    } else {
      this.scene.fog = this.zone?.interior ? null : this.airFog;
      this.scene.background = this.zone?.interior ? this.scene.background : null;
      this.sky.visible = !this.zone?.interior;
      this.airFog = null;
      for (const o of this.dry) o.visible = true;
      this.dry.length = 0;
      this.ambient.group.visible = !this.zone?.interior;
      this.npcLayer.visible = true;
    }
  }

  /** A passer-by's kind of line said by someone in the town: a bubble with its meaning, their mouth moving, and their
   *  voice where the passers-by's voices have the line recorded. */
  private saysAloud(line: { en: string; lt: string }, female: boolean, ch: GameCharacter | undefined, own: string | null = null) {
    // (their own voice, if they have one and it has this line; else a passer-by's)
    const voice = own && audio.hasClip(own, 1, line.en) ? own : ambientVoice(female ? "f" : "m");
    const playback = speakTownLine(ch && { actor: ch, id: own ?? voice, scope: "town" }, voice, female, line.en,
      estimatedSpeech(line.en), undefined, this.greeting ??= new ActorTalk());
    if (playback) showTownCaption(line, playback);
    else useStore.getState().toast({ kind: "info", title: L("„{line}“", { line: line.en }), body: line.lt, phrase: line });
  }

  /** A member of the room's staff with no conversation here says their one line (roomPeople.ts `says`), turned to the
   *  player. */
  private staffSays(i: number) {
    const s = this.staff[i], line = s && STAFF_LINES[s.says];
    if (!line || this.session?.active) return;
    this.saysAloud(line, s.female, s.ch);
  }

  /** Somebody in a room who has no talk of their own (the realistic look has more of them than the game): the first time in a room they say where the talking is, then a passer-by's kind of line. */
  private strangerSays(female: boolean) {
    if (this.session?.active) return; const key = `room:${this.zone.id}`, here = this.toldBy.has(key) ? undefined : STAFF_LINES[key]; this.toldBy.add(key);
    this.saysAloud(here ?? AMBIENT_LINES[Math.floor(Math.random() * AMBIENT_LINES.length)], female, undefined);
  }
  private toldBy = new Set<string>();
  /** One has walked into a place that the next task doesn't lead to: who is waiting here, or whom one can talk to, in one line. Not for those one has talked to already. */
  private whoIsHere() {
    const st = useStore.getState(), pr = st.progress, zone = this.zone.id; if (this.currentObjective()?.location === zone) return;
    const at = (s: SituationMeta) => { const i = ORDERED_ROUTE.findIndex((x) => x.id === s.id); return i < 0 ? 999 : i; }, best = this.npcs.map((n) => ({ id: n.id, sit: this.pickSituation(n.id) })).filter((x): x is { id: string; sit: SituationMeta } => !!x.sit && x.sit.location === zone && !sitProgress(pr, x.sit.id).completions).sort((a, b) => at(a.sit) - at(b.sit))[0]; if (!best) return;
    const name = NPCS[best.id]?.name ?? "", date = best.sit.id === "s84-date";
    st.toast({ kind: "info", sitId: best.sit.id, ms: 7000, title: date ? L("Tavo pasimatymas jau laukia") : EXPECTED.has(best.sit.id) ? L("{name} tavęs laukia", { name }) : L("Čia gali pasikalbėti. Prieik prie: {name}", { name }), body: date ? L("{name} sėdi prie vidurinio staliuko. Prieik ir pasisveikink.", { name }) : best.sit.goal });
  }

  /** Into a convertible or the boat: whatever the player was doing on foot stops there. */
  private boardRide(r: Ride, duringTransition = false) {
    const st = useStore.getState();
    if (this.session?.active || st.hud.panel || (this.transitioning && !duringTransition) || this.rides.riding) return false;
    this.stopAutoWalk();
    this.steer.reset(); this.gaitOn = false; this.stepOut = 0; this.jogT = 0;
    this.vel.set(0, 0, 0);
    this.hop.land(this.player.root.position.y); this.applyHop();
    this.surface(true);
    this.player.bank = 0;
    if (!this.rides.board(r)) return false;
    this.pad?.cancel();
    this.observeStreetAndPhone();
    this.keepsake.clear();
    this.ambient.riding = r.kind === "car";
    this.nearest = null;
    this.brake = false;
    st.setHud({ prompt: null });
    audio.sfx("pop");
    if (r.kind === "boat") {
      this.reactions.boat(this.ambient, r);
      this.seaMooring = r.beach?.launch ?? { x: r.m.x, z: r.m.z, rot: r.m.heading };
      this.sea?.prefetch(r);
      if (!r.beach) {
        const p = this.player.root.position;
        this.splashes.burst(r.m.x, waterY(p.x, p.z, this.t) ?? SEA_LEVEL, r.m.z, 0, 0, 0.5);
      }
      this.savePlace();
    } else {
      if (!this.modes.engaged) this.loadTownSpeedFeel(r);
      this.road?.prefetch(r);
      this.boardCarWater(r);
    }
    return true;
  }

  private boardCarWater(ride: Ride) {
    if (!this.rides.waterEligible(ride) || this.zone.id !== "town" || this.modes.engaged) return;
    this.rides.prefetchWater(ride, {
      eligible: () => !this.disposed && this.zone.id === "town" && !this.modes.engaged && !this.flight,
      drops: this.splashes,
      splash: strength => audio.splash(strength),
      wash: () => audio.wash(),
      peopleClear: (clear, reserve) => this.carWaterPeopleClear(clear, reserve),
      arrest: () => {
        this.waterNeutral = this.waterInputHeld();
        this.stopAutoWalk();
        this.rideGoal = null;
        this.trafficReplyAt = undefined;
        this.dustT = 0;
        this.braked = this.kicked = false;
        this.dust.clear();
        useStore.getState().dismissRideToasts();
      },
      foot: foot => this.carWaterFoot(foot),
      snap: () => {
        this.vel.set(0, 0, 0);
        this.moveVel.set(0, 0, 0);
        this.rideCourse = this.rig.yaw = this.heading = this.player.root.rotation.y;
        this.rig.target.copy(this.player.root.position);
        this.rig.motion.speed = 0;
        this.rig.motion.next.copy(this.rig.target);
        this.rig.snap();
      },
      fade: phase => this.carWaterFade(phase),
      save: () => {
        this.waterNeutral = this.waterInputHeld();
        this.hudT = 0;
        this.saveT = 5;
        this.savePlace();
      },
      event: event => { if (event === "contact" || event === "float") this.savePlace(); },
    });
  }

  private carWaterPeopleClear(clear: Parameters<CarWaterAdapter["peopleClear"]>[0], reserve: boolean) {
    for (const n of this.npcs) {
      const p = n.ch.root.position, at = n.approach;
      if (n.ch.root.visible && !clear(p.x, p.z, 0.45)) return false;
      if (reserve && (!clear(n.home.x, n.home.z, 0.55) || at && !clear(at.x, at.z, 0.55))) return false;
    }
    for (const ch of this.extras) if (ch.root.visible && !clear(ch.root.position.x, ch.root.position.z, 0.45)) return false;
    if (reserve) for (const d of this.town.doors) if (!clear(d.outX, d.outZ, 1.1)) return false;
    return this.streetWorld.carWaterPeopleClear(clear, reserve);
  }

  private carWaterFoot(foot: Readonly<CarWaterFoot>) {
    const ch = this.player;
    ch.root.position.set(foot.x, foot.y, foot.z);
    ch.root.rotation.set(0, foot.rot, 0);
    this.heading = foot.rot;
    this.hop.land(foot.y);
    this.applyHop();
    ch.swim = foot.swim * 0.6;
    ch.dive = 0;
  }

  private carWaterFade(phase: Parameters<CarWaterAdapter["fade"]>[0]) {
    if (phase === "clear" && !this.waterFade) return;
    this.waterFade = phase !== "clear";
    const style = document.querySelector<HTMLElement>(".fade")?.style;
    if (this.waterFade) style?.setProperty("--scene-fade-time", "0.18s");
    else style?.removeProperty("--scene-fade-time");
    // Commit the full viewport cover before the car and camera change sites.
    if (phase === "opaque") flushSync(() => useStore.getState().setHud({ fade: 1, fadeOnFrames: true }));
    else useStore.getState().setHud({ fade: phase === "cover" ? 1 : 0 });
  }

  private waterInputHeld() {
    if (this.joy.x || this.joy.y || this.brake) return true;
    const k = this.keys;
    return k.has(" ") || k.has("w") || k.has("a") || k.has("s") || k.has("d")
      || k.has("arrowup") || k.has("arrowleft") || k.has("arrowdown") || k.has("arrowright");
  }

  private releaseWaterInput() {
    if (this.waterNeutral && !this.rides?.water?.returning && !this.waterInputHeld()) this.waterNeutral = false;
  }

  private loadTownSpeedFeel(ride: Ride, mode?: GameMode) {
    this.loadSpeedFeel(() => this.rides.phase !== "out"
      && (mode ? this.modes.active === mode && mode.townDrive === ride : !this.modes.engaged), ride);
  }

  private loadSpeedFeel(accept: () => boolean, ride = this.rides.riding) {
    if (this.speedFeel || this.disposed) return;
    const { zone, session } = this;
    const loader = this.speedFeelLoader ??= new SpeedFeelLoader(this.container, this.rig.cam);
    void loader.acquire(() => import("./rides/speedFeel"), () => {
      const { screen, settings } = useStore.getState();
      return !this.disposed && this.zone === zone && this.session === session && !session?.active
        && this.rides.riding === ride && screen === "play" && settings.play === "town" && accept();
    });
  }

  private releaseTownSpeedFeel() {
    this.speedFeelLoader?.cancel();
    this.dust.clearRolling();
    if (!this.speedFeel?.release()) {
      audio.motor(null);
      audio.rush("wind", 0);
    }
  }

  /** On foot again (Rides.onLeft): where the player stands now, facing away from what they got out of. */
  private leftRide(x: number, y: number, z: number, rot: number) {
    const p = this.player.root.position;
    p.set(x, y, z);
    this.heading = rot;
    this.player.root.rotation.set(0, rot, 0);
    this.afterRide();
    if (this.rides.water?.returning) {
      // Frame the learner at the sill on the first detached draw, including the narrow phone view.
      this.rig.target.copy(p);
      return;
    }
    if (this.seaMooring) {
      this.seaMooring = undefined;
      this.savePlace();
    }
    const sur = waterY(x, z, this.t);
    if (sur !== null && sur - y > 0.3) { audio.splash(Math.min(1, 0.4 + (sur - y) * 0.4)); this.splashes.burst(x, sur, z, 0, 0, 1); }
    else audio.land(this.underfoot(y > 0.05), 0.5);
  }

  private allowsRideHints() {
    const mode = this.modes.active;
    return !mode || (!this.transitioning && !!mode.allowsRideHints?.());
  }

  private showRideToast(toast: Omit<Toast, "id" | "rideHint">, rideHint: NonNullable<Toast["rideHint"]> = "other") {
    if (this.rides.riding && this.allowsRideHints()) useStore.getState().toast({ ...toast, rideHint });
  }

  /** What getting out of a ride leaves behind, however it ended. */
  private afterRide() {
    this.pad?.cancel();
    this.rig.clearTaxiShot();
    if (this.modes.active?.cleanScreen === "menu") useStore.getState().dismissRideToasts();
    const p = this.player.root.position;
    this.hop.land(p.y); this.applyHop();
    this.vel.set(0, 0, 0); this.moveVel.set(0, 0, 0);
    this.gait.sync(this.heading, 0); this.gaitOn = false; this.steer.reset();
    // The touch brake becomes the jump button on exit and can lose its release handler.
    this.brake = false;
    if (!this.rides.water?.returning) this.keys.delete(" ");
    this.rideGoal = null;
    this.helmSteer.reset();
    this.phoneDriveTouch = null;
    this.ambient.riding = false;
    this.nearest = null;
    this.releaseTownSpeedFeel();
    audio.rush("squeal", 0);
    // (the camera comes back to where the player had it)
    this.rig.dist /= 1 + this.rideBack; this.rideBack = 0; this.rideFov = 0;
    this.rig.portraitHelm = false;
    useStore.getState().setHud({ prompt: null, ride: null, fast: false, speedLines: false });
  }

  /** Out of a ride at once, with no hop (a door's zone change, a taxi, a conversation picked from the list). */
  private endRide(keep = false) {
    if (!this.rides) return;
    this.waterNeutral = this.waterActionHeld = false;
    if (!this.rides.riding) {
      this.rides.transferWater();
      if (this.player) this.player.swim = 0;
      return;
    }
    this.rides.abandon(keep);
    this.seaMooring = undefined;
    this.afterRide();
  }

  /** Up on something higher than a bench (a car, a low wall): nobody is talked to and no door gone through from there. */
  private get aloft() { return !this.wild && this.hop.ground > LAND + 0.1; }

  /** Outdoors, walking: the passers-by, their dogs, the cars and the town's people (not the player) that would stand
   *  under about 8 px tall in the picture are left out of it (layer 0 off; back on as they come nearer, and always in a
   *  conversation or a room). */
  private farCull() {
    // (in the surf lesson too: the town is looked at from the sea)
    const on = (this.rig.mode === "follow" || this.rig.mode === "stage") && !this.zone.interior;
    const cam = this.rig.cam, focal = this.container.clientHeight / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const far2 = (2 * focal / 8) ** 2;
    for (const g of [this.ambient.group, this.npcLayer, this.rides.group]) for (const o of g.children) {
      // (not a dog's lead: a line drawn in the world's own coordinates, its place the world's middle)
      if ((o as THREE.Line).isLine) continue;
      const far = on && o.position.distanceToSquared(cam.position) > far2;
      if ((o.userData.far ?? false) === far) continue;
      o.userData.far = far;
      o.traverse((m) => {
        m.userData.l0 ??= m.layers.isEnabled(0);
        if (!m.userData.l0) return;
        if (far) m.layers.disable(0); else m.layers.enable(0);
      });
    }
  }

  /** The hop as drawn (the body off the ground, the legs, the landing's squash). */
  private applyHop() {
    this.player.lift = this.hop.lift;
    this.player.tuck = this.hop.tuck;
    this.player.squash = this.hop.squash;
    this.player.flip = this.hop.spin;
  }

  private poolCompanion(id: string) {
    return HOTEL_POOL_ENABLED && id !== "vale" && POOL_KIDS.some((kid) => kid === id);
  }

  private onClick(cx: number, cy: number) {
    if (this.rides.water?.returning) return;
    const st = useStore.getState();
    if (this.modes.active || this.modes.modal) {
      if (st.hud.panel || this.transitioning || (this.modes.world && radio.store.getState().open)) return;
      const world = this.modes.world;
      if (this.modes.input({ kind: "tap" }) || !world) return;
    }
    if (st.conv.active || this.cave?.readerBlocking || this.transitioning || this.flight) return;
    if (st.hud.panel === "ad") st.setHud({ panel: null });
    else if (st.hud.panel) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.eyeCam);
    const r = this.rides.riding;
    if (!r && !this.modes.engaged && !this.swimming && this.ads?.click(this.raycaster, this.player.root.position, this.adSight)) return;
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), r?.kind === "boat" ? -SEA_LEVEL : 0);
    const p = new THREE.Vector3();
    if (r) {
      const stick = this.inputStick(true);
      if (this.rides.phase !== "on" || this.keys.size || stick.x || stick.y || stick !== this.joy || this.braking ||
          !this.raycaster.ray.intersectPlane(plane, p)) return;
      if (r.kind === "boat") {
        // Leave room for the turn the bay puts into the boat as it approaches its edges.
        const inset = BAY_EDGE.inset + BAY_EDGE.band / 2;
        p.x = THREE.MathUtils.clamp(p.x, BAY.x0 + inset, BAY.x1 - inset);
        p.z = THREE.MathUtils.clamp(p.z, BAY.z0 + inset, SHALLOWS - (BOAT.half - BOAT.wide));
      }
      this.phoneDriveTouch = null;
      this.rideGoal = { x: p.x, z: p.z, still: 0, stopping: false, back: 0, turn: false, tries: 0, age: 0 };
      this.clickMarker(p.x, p.z);
      return;
    }
    if (this.zone.id === "library") {
      // Hit the visible surface, so a tap on a raised book or cushion stops in the aisle.
      const hit = this.raycaster.intersectObjects(this.zone.group.children)[0];
      if (hit) {
        const { x, y, z } = hit.point, display = LIBRARY_DISPLAY;
        const chair = LIBRARY_CHAIRS.findIndex((c) => Math.hypot(c.x - x, c.z - z) < 0.86);
        const stop = y > 0.14 && (Math.abs(x - display.x) < display.w / 2 + 0.02 && Math.abs(z - display.z) < display.d / 2 + 0.02
          ? LIBRARY_STOPS[0] : chair >= 0 ? LIBRARY_STOPS[chair + 1] : undefined);
        if (stop) {
          const bookId = hit.object.name === "library-jackets" && hit.faceIndex != null
            ? hit.object.userData.bookIds[Math.floor(hit.faceIndex / 2)] : undefined;
          this.walkTo(stop.approach.x, stop.approach.z, { kind: "library", id: stop.id, bookId });
          return;
        }
      }
    }
    // a passer-by?
    if (!this.zone.interior) {
      const wh = this.raycaster.intersectObjects(this.ambient.walkerRoots, true);
      const w = wh.length ? this.ambient.walkerFor(wh[0].object) : null;
      if (w && wh[0].distance < 40) {
        const p = this.player.root.position;
        const { female } = w;
        // (a vendor behind a stall has lines of their own: theme.ts `vendors`)
        const pool = w.vendor && VENDOR_LINES.length ? VENDOR_LINES : AMBIENT_LINES;
        const line = pool[Math.floor(Math.random() * pool.length)];
        const voice = ambientVoice(female ? "f" : "m");
        this.greeting?.release(0);
        this.ambient.greet(w, p.x, p.z, () => {
          const state = useStore.getState();
          if (document.hidden || this.transitioning || state.screen !== "play" || state.hud.panel) return;
          const playback = speakTownLine({ actor: w.ch, id: `walker:${w.id}`, scope: "greeting" }, voice, female, line.en,
            estimatedSpeech(line.en), undefined, this.greeting ??= new ActorTalk(), true);
          if (playback) showTownCaption(line, playback);
          else state.toast({ kind: "info", title: L("„{line}“", { line: line.en }), body: line.lt, phrase: line });
        });
        return;
      }
    }
    // staff with a line of their own (roomPeople.ts `says`)?
    if (this.staff.length) {
      const sh = this.raycaster.intersectObjects(this.staff.map((x) => x.ch.root), true);
      const i = sh.length ? this.staff.findIndex((x) => { let o: THREE.Object3D | null = sh[0].object; while (o) { if (o === x.ch.root) return true; o = o.parent; } return false; }) : -1;
      if (i >= 0) { this.staffSays(i); return; }
    }
    // NPC hit?
    const hits = this.raycaster.intersectObjects(this.npcs.filter((n) => !this.poolCompanion(n.id)).map((n) => n.ch.root), true);
    if (hits.length) {
      const actor = this.npcs.find((n) => { let o: THREE.Object3D | null = hits[0].object; while (o) { if (o === n.ch.root) return true; o = o.parent; } return false; });
      if (actor) { const t = actor.approach ?? actor.home; this.walkTo(t.x, t.z, { kind: "npc", id: actor.id }); return; }
    }
    // ground
    if (!this.raycaster.ray.intersectPlane(plane, p)) return;
    // door near the click?
    if (!this.zone.interior) {
      const d = this.town.doors.find((dd) => Math.hypot(dd.outX - p.x, dd.outZ - p.z) < 3.5 || Math.hypot(dd.x - p.x, dd.z - p.z) < 3);
      if (d) { this.walkTo(d.outX, d.outZ, { kind: "door", id: d.loc }); return; }
    } else if (Math.hypot(p.x - this.zone.interior.exit.x, p.z - this.zone.interior.exit.z) < 1.8) {
      this.walkTo(this.zone.interior.exit.x, this.zone.interior.exit.z - 0.6, { kind: "exit" }); return;
    }
    // (in the grotto the ground has dips and an island: the click is taken where it lands, on the floor's level)
    if (this.wild && !this.wild.walkable(p.x, p.z, 0.3)) return;
    this.walkTo(p.x, p.z, { kind: "point" });
    this.clickMarker(p.x, p.z);
  }

  private clickMarker(x: number, z: number) {
    const mat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false });
    const m = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.4, 20).rotateX(-Math.PI / 2), mat);
    m.position.set(x, 0.05, z);
    // The cinematic picture draws the guide, not this scene. Keep the tap's own fade and scale.
    if (EDITION.id === "es" && this.cinematic?.eye()) {
      m.name = this.zone.interior ? "tap" : "town-tap";
      m.position.y += this.wild?.floor(x, z) ?? 0;
      this.guidance.group.add(m);
    } else this.scene.add(m);
    const t0 = performance.now();
    const tick = () => {
      const k = (performance.now() - t0) / 600;
      m.scale.setScalar(1 + k * 1.5);
      mat.opacity = 0.9 * (1 - k);
      if (k < 1) requestAnimationFrame(tick); else { m.removeFromParent(); m.geometry.dispose(); mat.dispose(); }
    };
    tick();
  }

  private onWalkPointer = () => this.cancelGuidedWalk();

  private cancelGuidedWalk() {
    if (this.guidedWalk || this.autoTarget?.guided) this.stopAutoWalk();
    else this.walkRevision++;
  }

  private stopAutoWalk() {
    this.walkRevision++;
    if (this.guidedWalk || this.autoTarget?.guided) {
      this.vel.set(0, 0, 0);
      this.pushDoorT = this.cavePushT = 0;
    }
    this.autoPath = null;
    this.autoTarget = null;
    this.guidedWalk = null;
  }

  walkTo(x: number, z: number, target: WalkTarget | null) {
    if (this.rides.water?.returning) return;
    if (this.guidedWalk || this.autoTarget?.guided) this.stopAutoWalk();
    this.startWalk(x, z, target);
  }

  private startWalk(x: number, z: number, target: WalkTarget | null) {
    this.walkRevision++;
    this.leaveBench();
    const p = this.player.root.position;
    if (this.readingSeat && target?.kind !== "library-seat" && this.modes.owns(READING_SEAT)) this.modes.exit(true);
    const nav = this.zone.nav;
    const outdoors = !this.zone.interior;
    const toSea = outdoors && z < SHORE.limit;
    if (toSea) {
      x = THREE.MathUtils.clamp(x, BAY.x0, BAY.x1);
      z = Math.max(z, BAY.z0 + 0.5);
    }
    // standing on something they jumped onto (a bench's seat): first straight down off it, to the nearest open spot
    // that its back or a wall beside it doesn't stand in the way of; the walk is planned from there
    let from: [number, number] = [p.x, p.z], down: [number, number][] = [];
    if (outdoors && this.ledges && p.z >= SHORE.limit && this.hop.ground > 0.05) {
      let bd = Infinity;
      for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
        const i = nav.idx(p.x + dx * nav.cell, p.z + dz * nav.cell);
        if (!nav.free(i)) continue;
        const [cx, cz] = nav.center(i), d = Math.hypot(cx - p.x, cz - p.z);
        if (d < bd && this.ledges.clear(p.x, p.z, cx, cz, this.hop.y)) { bd = d; from = [cx, cz]; down = [from]; }
      }
    }
    const inSea = outdoors && (p.z < SHORE.limit || (p.z < SHORE.top && p.y < -0.05 && this.wading.depth > 0.08));
    // (a tap on the ground goes as far towards it as one can; a person's talk spot, a door or the way out is walked
    // onto exactly, even when it sits in a grid cell a counter or a wall fills)
    const toward = target?.kind === "point";
    let path: [number, number][] | null = inSea ? [[p.x, p.z], [x, z]]
      : nav.path(from[0], from[1], x, toSea ? SHORE.limit + 0.5 : z, toward);
    if (toSea && !inSea) {
      // The pedestrian grid usually stops above the wading limit. Start the swim from its last reachable shore cell.
      const end = path?.at(-1) ?? from;
      if (end[1] <= SEA_Z + 1.5 * nav.cell) {
        path ??= [from];
        path.push([x, z]);
      }
    }
    if (!path && down.length) path = [from];
    this.autoPath = null; this.autoTarget = null;
    if (!path) {
      if (this.guidedWalk) this.stopAutoWalk();
      const now = performance.now();
      if (target?.guided) {
        useStore.getState().toast({ kind: "info", title: L("Kelias užimtas"), body: L("Nepavyko ten prieiti – kažkas stovi skersai kelio.") });
      } else if (now - this.lastBlockedTap >= 6000) {
        this.lastBlockedTap = now;
        useStore.getState().toast({ kind: "info", title: L("Ten nueiti negalima") });
      }
      return;
    }
    const [endX, endZ] = path.at(-1)!;
    this.autoPath = [...down, ...path.slice(1)];
    const npc = target?.kind === "npc" ? this.npcs.find((n) => n.id === target.id) : undefined;
    if ((endX === x && endZ === z) || (npc && talkDist(npc, { x: endX, z: endZ }) < TALK_RANGE - 0.35)) this.autoTarget = target;
    else if (target?.guided) this.autoTarget = { kind: "point", guided: true };
    this.walkCheck = { time: 0, remaining: Infinity, wait: 0, personWait: 0, again: 0 };
    this.stepOut = 0;
  }

  autoWalkToObjective(mode: GuideMode = this.phoneTask() ? "objective" : this.caveGuideMode) {
    // (at a wheel one drives there oneself: the marks on the ground lead the way)
    if (this.rides.riding) { useStore.getState().toast({ kind: "info", title: L("Pirmiausia išlipk"), body: L("Arba važiuok pats – rodyklės ant žemės rodo kelią.") }); return; }
    if (this.caveLoading || this.transitioning) return;
    this.stopAutoWalk();
    if (this.caveGuideMode !== mode) {
      this.caveGuideMode = mode;
      this.refreshObjective();
    }
    this.walkObjective(mode);
  }

  private continueWalk(walk: () => void) {
    // A later input or zone change takes ownership away from this leg.
    const revision = this.walkRevision, nextZone = this.zoneRevision + 1;
    return () => {
      const { screen, hud, conv } = useStore.getState();
      const stick = this.inputStick();
      if (this.disposed || this.walkRevision !== revision || this.zoneRevision !== nextZone ||
          screen !== "play" || hud.panel || hud.phoneCard || this.cave?.readerBlocking || conv.active || this.session?.active ||
          this.conversationLoads || this.modes.engaged || this.rides.riding || this.keys.size || stick.x || stick.y) return;
      walk();
    };
  }

  private resumeObjectiveWalk(target: WalkTarget | null) {
    const mode = this.guidedWalk;
    return target?.onward && mode ? this.continueWalk(() => this.walkObjective(mode, true)) : undefined;
  }

  private walkObjective(mode: GuideMode, resuming = false) {
    const tgt = this.objectiveTarget(mode);
    if (tgt) {
      if (this.modes.owns("surf")) this.modes.exit(true);
      this.guidedWalk = mode;
      this.startWalk(tgt.x, tgt.z, { ...tgt, guided: true, onward: objectiveWalkContinues(tgt.kind) });
    } else {
      if (this.guidedWalk) this.stopAutoWalk();
      if (!resuming && mode === "objective") useStore.getState().toast({ kind: "info", title: L("Ši užduotis atliekama telefonu"), body: L("Atidaryk telefoną (P) ir paskambink.") });
    }
  }

  // ------------------------------------------------------------------ interaction

  private leaveBench() {
    if (!this.benchReturn) return;
    this.player.root.position.copy(this.benchReturn);
    this.player.setAnim("idle");
    this.player.seatY = .5;
    this.benchReturn = null;
  }

  interact(repeat = false) {
    this.cancelGuidedWalk();
    if (this.barista?.offering) return;
    if (this.rides.water?.returning || this.rides.water?.owns(this.rides.riding)) {
      const st = useStore.getState();
      if (this.rides.riding && !this.session?.active && !st.conv.active && !st.hud.panel
        && !this.transitioning && !this.modes.engaged && !this.flight) this.rides.leave();
      return;
    }
    if (this.modes.active) {
      if (this.modes.world && (repeat || radio.store.getState().open)) return;
      if (!this.session?.active && !useStore.getState().hud.panel && !this.transitioning) this.modes.input({ kind: "interact" });
      return;
    }
    const ride = this.rides.riding;
    if (ride) {
      if (!this.session?.active && !useStore.getState().hud.panel) {
        this.rideGoal = null;
        if (ride.kind === "car" && this.road?.inStrip && !this.rides.carExit(ride)) {
          const exit = this.road.admittedExit;
          this.road.leaveStrip();
          this.returnRoadCar(ride, true, exit);
        } else this.rides.leave();
      }
      return;
    }
    // (the HUD looks for what is near only every 0.12 s, and a step to a new spot (placeOnFoot) forgets it while the
    // prompt still shows: E or the Talk button pressed in that moment looks now)
    if (!this.nearest || (this.cinema && this.zone.id === "museum")) this.updateHud();
    const n = this.nearest;
    if (!n) return;
    if (n.kind === "bench") {
      if (repeat || useStore.getState().hud.panel || this.session?.active) return;
      if (this.benchReturn) this.leaveBench();
      else {
        const p = this.player.root.position;
        if (this.zone.id !== "town" || Math.hypot(p.x - VISITOR_BENCH.x, p.z - VISITOR_BENCH.z) > 2) return;
        this.benchReturn = p.clone();
        this.stopAutoWalk();
        this.gaitOn = false; this.stepOut = 0;
        p.set(VISITOR_BENCH.x + .45, 0, VISITOR_BENCH.z);
        this.player.root.rotation.y = this.heading = 0;
        this.player.seatY = .55;
        this.player.setAnim("sit");
      }
      this.updateHud();
    }
    else if (n.kind === "ride") { const r = this.rides.find(n.id); if (r) this.boardRide(r); }
    else if (n.kind === "phonebooth") {
      const st = useStore.getState();
      if (this.zone.id !== "station" || st.hud.phoneCard || st.hud.panel || st.conv.active || this.conversationLoads) return;
      this.stopAutoWalk();
      this.steer.reset();
      this.stepOut = 0;
      this.vel.set(0, 0, 0);
      this.moveVel.set(0, 0, 0);
      this.keys.clear();
      this.setJoystick(0, 0);
      st.setHud({ panel: "phonebooth" });
    }
    else if (n.kind === "ad" && !repeat && !this.flight) {
      this.updateHud();
      if (this.nearest?.kind === "ad" && this.nearest.id === n.id) {
        this.readAdSpot(n.id);
      }
    }
    else if (n.kind === "noticeboard" && this.noticeboard) {
      const state = useStore.getState();
      if (repeat || state.hud.panel || state.conv.active || this.session?.active || this.flight || this.transitioning) return;
      this.stopAutoWalk();
      this.resetFootInput();
      this.placeOnFoot(BOARD.readX, BOARD.readZ, BOARD.rot + Math.PI);
      this.noticeboard.open();
      state.setHud({ panel: "noticeboard" });
    }
    else if (n.kind === "climb") this.climbOut();
    else if (n.kind === "mode") this.modeStart(n.id);
    else if (n.kind === "movie-tickets") this.talkTo("ben", CINEMA_TICKETS.situation);
    else if (n.kind === "npc") {
      const vendor = n.id === "st_polo" && this.zone.id === "town" ? this.npcs.find(actor => actor.id === n.id) : undefined;
      if (vendor?.approach && talkDist(vendor, this.player.root.position) >= TALK_RANGE) {
        this.walkTo(vendor.approach.x, vendor.approach.z, { kind: "npc", id: vendor.id });
      } else this.talkTo(n.id);
    }
    else if (n.kind === "staff") { if (n.id === "f" || n.id === "m") this.strangerSays(n.id === "f"); else this.staffSays(+n.id); }
    else if (n.kind === "glyph") this.openGlyph(n.id);
    else if (n.kind === "tree") this.talkToTree();
    else if (n.kind === "library" && !repeat) this.libraryAction(n.id);
    else if (n.kind === "passport" && !repeat) useStore.getState().setHud({ panel: "passport" });
    else if (n.kind === "door") this.enterDoor(n.id);
    else if (n.kind === "exit") this.exitInterior(this.wild ? n.id : undefined);
  }

  /** A reading card opens: the learner stops in front of the board, even with a movement key or the stick still held. */
  private haltForAd() {
    this.stopAutoWalk();
    for (const k of this.keys) if (MOVE_KEY.test(k)) { this.adHeldKeys.add(k); this.keys.delete(k); }
    this.adStickHeld = !!(this.joy.x || this.joy.y);
    this.joy.x = this.joy.y = 0;
    this.vel.set(0, 0, 0);
    this.moveVel.set(0, 0, 0);
  }

  readAdSpot(id: string) {
    const { hud, conv } = useStore.getState();
    if (hud.panel || hud.glyph || conv.active || this.session?.active || this.transitioning || this.flight ||
        this.modes.engaged || this.rides.riding || this.rides.water?.returning ||
        this.swimming || this.aloft || this.hop.air || this.diveK >= 0.3) return false;
    return this.ads?.read(id, this.player.root.position) ?? false;
  }

  /** Out of the water onto a pier's boards (a swimmer beside them). */
  private climbOut() {
    const p = this.player.root.position, to = this.rides.climbOut(p.x, p.z);
    if (!to) return;
    const rot = Math.atan2(to.x - p.x, to.z - p.z);
    this.surface(true);
    p.copy(to);
    this.heading = rot;
    this.player.root.rotation.set(0, rot, 0);
    this.afterRide();
    audio.splash(0.6);
    audio.land(this.underfoot(true), 0.6);
  }

  private libraryAction(id: string, bookId?: string) {
    const stop = LIBRARY_STOPS.find((s) => s.id === id);
    if (this.zone.id === "library" && stop) this.onLibraryAction?.(stop.action, stop.chairIndex, bookId);
  }

  private enterDoor(loc: string, onEntered?: () => void) {
    if (loc === CAVE_ZONE) { this.enterCave(this.nearWay ?? "boca", onEntered); return; }
    if (!INTERIOR_IDS.includes(loc)) return; // (asking for the room itself would build it here, before the door: enterZone)
    this.enterZone(loc, undefined, false, "in", onEntered);
  }

  /** Into the grotto by one of its ways (cave/grounds.ts): where that way comes out inside, dropped from above if it is
   *  the sinkhole. */
  private enterCave(wayId: string, onEntered?: () => void, spawn = SPAWNS[wayId]) {
    if (this.transitioning || this.caveLoading || !caveWays().some((w) => w.id === wayId)) return;
    this.caveVia = wayId;
    this.dropIn = spawn.drop ?? 0;
    useStore.getState().dismissCaveApproachToasts();
    this.enterZone(CAVE_ZONE, spawn, false, "in", onEntered);
  }

  exitCaveExpedition() {
    if (!this.wild || this.transitioning) return;
    const exit = caveWays().find((way) => way.id === this.caveVia)?.exit;
    this.stopAutoWalk();
    this.exitInterior(exit);
  }

  private exitWalk(target: WalkTarget | null, exitId = target?.id) {
    const place = target?.place;
    const onEntered = place ? this.continueWalk(() => this.guideToPlace(place.id, place.enterBuilding, true))
      : this.resumeObjectiveWalk(target);
    this.exitInterior(exitId, onEntered);
  }

  exitInterior(exitId?: string, onEntered?: () => void) {
    if (!this.zone.interior) return;
    const loc = this.zone.id;
    // (the grotto is left where one went in: its water comes up at the cave's mouth, its cleft at La Grieta; gone in
    // by the sinkhole, the water brings one up beside it, in the cenote)
    if (this.wild) {
      const id = exitId ?? this.wild.exits[0].id, W = caveWays();
      const way = W.find((w) => w.id === this.caveVia && w.exit === id) ?? W.find((w) => w.exit === id) ?? W[0];
      this.cave?.close();
      this.releaseStoneFraming();
      this.enterZone("town", way.out, false, undefined, () => {
        this.renderer.domElement.focus({ preventScroll: true });
        onEntered?.();
      });
      return;
    }
    const door = this.town.doors.find((d) => d.loc === loc);
    if (loc === "airport") { this.enterZone("town", AIRPORT_EXIT, false, onEntered ? undefined : "out", onEntered); return; }
    if (door) {
      // a metre further out than the door's own spot (clear of an awning's edge, so the camera has room behind)
      const x = door.outX + Math.sin(door.rot), z = door.outZ + Math.cos(door.rot);
      const out = this.town.walkableAt(x, z) ? { x, z } : { x: door.outX, z: door.outZ };
      this.enterZone("town", { ...out, rot: door.rot }, false, onEntered ? undefined : "out", onEntered);
    } else this.enterZone("town", undefined, false, undefined, onEntered);
  }

  sitsForNpc(npc: string): SituationMeta[] { return this.npcToSits.get(npc) ?? []; }

  /** Which situation to start with this NPC face to face: the objective, else the first not yet completed, else
   *  the first. Calls never start this way (Kate calls you on video, and also leads the team meeting in the office). */
  pickSituation(npc: string): SituationMeta | null {
    const list = this.sitsForNpc(npc).filter((s) => !isCall(s));
    if (!list.length) return null;
    const pr = useStore.getState().progress;
    const obj = list.find((s) => s.id === pr.objective);
    if (obj) return obj;
    if (this.cinema && this.zone.id === "museum" && npc === "ben") return SITUATION_BY_ID["s70-museum"];
    return list.find((s) => !sitProgress(pr, s.id).completions) ?? list[0];
  }

  private questAvailable() {
    return this.modeHost.canStart(true) && !this.modes.active && !this.modes.modal && !this.rides.riding && !this.swimming
      && !useSurf.getState().picking && !document.hidden;
  }

  private blurredFrom = 0;
  /** Is the look still making this room? Only its soft picture is to be seen until then (real/ui/pause.ts: for a minute at most). */
  private get blurred() {
    const c = this.cinematic, id = this.zone.id;
    if (!c || !this.zone.interior || !c.room(id) || c.ready(id)) { this.blurredFrom = 0; return false; }
    return performance.now() - (this.blurredFrom ||= performance.now()) < 60000;
  }

  talkTo(npc: string, sitId?: string) {
    if (this.session?.active || this.poolCompanion(npc)) return;
    if (this.blurred) { const visit = this.zoneRevision; this.afterZoneDelay(() => { if (this.zoneRevision === visit) this.talkTo(npc, sitId); }, 300); return; } // (whoever one talks to is seen first)
    if (this.quests.handlesNpc(npc)) {
      this.modes.start(this.quests.id, "visit");
      return;
    }
    const sit = sitId ? SITUATION_BY_ID[sitId] : this.pickSituation(npc);
    if (!sit) {
      const def = NPCS[npc];
      const main = this.secondary.get(npc);
      const mainNpc = main ? NPCS[main.npc] : null;
      if (def) { const a = this.npcs.find((n) => n.id === npc); a?.ch.setAnim("wave"); setTimeout(() => { if (a?.ch.anim === "wave") a.ch.setAnim(a.sit ? "sit" : "idle"); }, 1400); }
      useStore.getState().toast({ kind: "info", title: def ? L("{name}: „Hi there!“", { name: def.name }) : "Hi!",
        body: mainNpc ? L("Pirmiausia pasikalbėk su {main} – {name} prisijungs prie pokalbio.", { main: mainNpc.name, name: def?.name ?? L("šis žmogus") }) : L("Šis žmogus kol kas tik pasisveikina."),
        phrase: def ? { en: EDITION.id === "es" ? "¡Hola!" : AMBIENT_LINES[0].en, lt: L("Labas!") } : undefined,
        passing: def ? undefined : new PassingLine("Hi!", "", Date.now() / 1000) });
      return;
    }
    const actor = this.npcs.find((n) => n.id === npc) ?? null;
    this.requestConversation(sit.id, actor);
  }

  private scenarioArrival(sit?: SituationMeta) {
    if (!sit || isCall(sit)) return;
    const npc = sit.npc === "sam" || sit.npc === "emma" ? this.chosenDatePartner() : sit.npc;
    const kind = LOCATIONS[sit.location]?.kind;
    const outside = OUTDOOR_NPCS.find((n) => n.npc === npc);
    const hasRoom = kind === "interior" || (kind === "outdoor" && !outside
      && THEME.roomNpcs[sit.location]?.some((n) => n.npc === npc));
    const interior = !isTownQuest(sit.id) && sit.id !== POOL_SITUATION && hasRoom
      ? getInterior(sit.location) : null;
    const spot = interior ? interior.npcs.find((n) => n.npc === npc) : outside;
    const spawn = !spot ? undefined
      : sit.id === CINEMA_TICKETS.situation ? { x: CINEMA_TICKETS.x, z: CINEMA_TICKETS.z, rot: Math.atan2(spot.x - CINEMA_TICKETS.x, spot.z - CINEMA_TICKETS.z) }
      : spot.ax !== undefined && spot.az !== undefined ? { x: spot.ax, z: spot.az, rot: Math.atan2(spot.x - spot.ax, spot.z - spot.az) }
      : inFrontOf(spot.x, spot.z, spot.rot, "sit" in spot && spot.sit ? 1.9 : TALK_STAND.arrive);
    return { npc, zone: interior ? sit.location : "town", spawn };
  }

  /** Situation picker: take the player to the scene card, in front of the NPC or in a call. */
  startScenario(sitId: string, alreadyPlaced = false) {
    const sit = SITUATION_BY_ID[sitId];
    if (!sit || this.disposed || this.enteringFirstExterior) return;
    const st = useStore.getState();
    st.setHud({ panel: null });
    this.modes.exit(true);
    this.lastScenario = sitId;
    prefetchSituations([sitId]);
    const go = () => {
      const arrival = this.scenarioArrival(sit);
      if (!arrival) {
        // A link can open a call on the first visit before the flyover has landed.
        if (this.flight) this.enterZone("airport", ARRIVAL, true);
        this.call(sitId);
        return;
      }
      const talk = () => {
        if (sitId === CENOTE_TOUR?.id) this.cenoteTour?.updateGuide();
        this.afterSceneDelay(() => this.talkTo(arrival.npc, sitId), 150);
      };
      if (alreadyPlaced) talk();
      else this.enterZone(arrival.zone, arrival.spawn, true, undefined, talk);
    };
    // "Dar kartą" / "Kita situacija" after a taxi, bus or plane ride was queued: no ride (and no
    // teleport or black fade in the middle of the new conversation). Before close(), which runs endSession.
    this.cancelRide();
    this.phone.dismiss();
    if (this.session?.active) { this.session.close(); this.afterSceneDelay(go, 250); } else go();
  }
  private afterSceneDelay(run: () => void, delay: number) {
    const timer = setTimeout(() => {
      try { if (!this.disposed) run(); } finally { this.sceneDelays.delete(timer); }
    }, delay);
    this.sceneDelays.add(timer);
    this.observeStreetAndPhone();
  }

  lastScenario: string | null = null;

  /** The same situation again, from the start. */
  restartScenario() {
    const id = this.session?.sit.id ?? this.lastScenario;
    if (id) this.startScenario(id);
  }

  /** The next situation in the recommended order. */
  nextScenarioId(after?: string): string | null {
    const list = ORDERED_ROUTE;
    const i = list.findIndex((s) => s.id === (after ?? this.lastScenario));
    return list[(i + 1) % list.length]?.id ?? null;
  }

  /** Phone and video calls from the phone UI. */
  call(sitId: string, fromCard = false) {
    if (this.disposed || this.enteringFirstExterior || this.session?.active) return;
    const sit = SITUATION_BY_ID[sitId];
    if (!sit) return;
    useStore.getState().setHud({ panel: null });
    this.requestConversation(sitId, null, fromCard);
  }

  /** The grotto's great tree speaks (x04-yaxche; cave/quest.ts says when: the heart found, the learner on its
   *  island). Nobody stands for the tree: its conversation has no figure, and the camera is put on the tree itself. */
  private talkToTree() {
    if (this.session?.active || this.transitioning || !this.cave || !this.wild || this.cave?.readerBlocking) return;
    whenLoaded(CAVE_TREE, (def) => { this.startSession(def, null); this.aimTree(); }, () => !this.session?.active && !!this.cave && !this.transitioning);
  }

  private openGlyph(id: string) {
    const cave = this.cave, at = this.player.root.position;
    if (!this.wild || this.transitioning || this.session?.active || useStore.getState().hud.panel
      || this.hop.air || cave?.near(at)?.id !== id || !cave.open(id)) return;
    this.stopAutoWalk();
    this.resetFootInput();
    this.vel.set(0, 0, 0);
    this.moveVel.set(0, 0, 0);
    this.releaseStoneFraming();
    this.guidance.group.visible = false;
  }

  frameCaveQuiz(opening: number, panel: DOMRectReadOnly) {
    const wild = this.wild, { glyph, cave: card } = useStore.getState().hud;
    if (!wild || glyph?.opening !== opening || glyph.solved) return;
    const chamber = CHAMBERS.findIndex((room) => room.stones.some((stone) => stone.id === glyph.id));
    const stone = CHAMBERS[chamber]?.stones.find((candidate) => candidate.id === glyph.id);
    if (!stone) return;
    const canvas = this.renderer.domElement.getBoundingClientRect();
    const gate = card && card.n === chamber + 1 && card.lit === card.stones - 1 && card.open === card.n
      ? GATES.find((candidate) => candidate.stones === chamber) : undefined;
    const shot = this.caveCode?.aimStone(wild.space, stone, this.rig.cam, canvas,
      { left: panel.left - canvas.left, top: panel.top - canvas.top }, isPhoneDevice() && canvas.width < canvas.height,
      gate);
    if (!shot) return;
    this.stoneFraming = opening;
    this.stoneExit = gate ? { stone, gate } : undefined;
    this.player.root.visible = false;
    this.rig.frameStone({ ...shot, fov: this.rig.cam.fov });
    if (!useStore.getState().hud.caveStonePortrait) useStore.getState().setHud({ caveStonePortrait: true });
  }

  private releaseStoneFraming(walking = false) {
    if (this.stoneFraming === undefined && (!this.caveWalkShotUntil || walking)) return;
    const { hud, setHud } = useStore.getState();
    const exit = this.stoneExit;
    this.stoneFraming = undefined;
    this.stoneExit = undefined;
    this.caveWalkShotUntil = 0;
    this.player.root.visible = true;
    if (walking && hud.glyph?.solved && exit && this.wild && this.caveCode) {
      const dock = document.querySelector(".stone-phrase-docked .glyph-card");
      const canvas = this.renderer.domElement.getBoundingClientRect(), at = this.player.root.position;
      const dockTop = canvas.width < canvas.height ? (dock?.getBoundingClientRect().top ?? canvas.bottom - 230) - canvas.top : canvas.height - 48;
      const shot = this.caveCode.aimGatePassage(this.wild.space, at, this.player.height, exit.stone, exit.gate, this.rig.cam, canvas, dockTop);
      if (shot) {
        this.rig.yaw = Math.atan2(exit.gate.x - at.x, exit.gate.z - at.z);
        this.rig.frameStone(shot, true);
        this.caveWalkShotUntil = this.t + 1.4;
        return;
      }
    }
    this.rig.clearStoneShot();
    if (hud.caveStonePortrait) setHud({ caveStonePortrait: false });
  }

  private frameKinDirection() {
    if (!this.caveCode || !this.wild) return;
    const shot = this.caveCode.aimKinDirection(this.wild.space, this.player.root.position);
    this.rig.yaw = Math.PI;
    this.rig.frameStone(shot, true);
    this.caveWalkShotUntil = this.t + 1.2;
    return this.rig.yaw;
  }

  /** The camera for the tree's conversation: from behind the learner and to one side, out over the lake, looking up
   *  the trunk into the low boughs and their flowers, from where the grotto's own space is open.
   *  The learner turns to the tree. */
  private aimTree() {
    const wild = this.wild;
    if (!wild) return;
    const t = CAVE_TREE_AT, p = this.player.root.position;
    const dir = new THREE.Vector3(t.x - p.x, 0, t.z - p.z);
    if (dir.lengthSq() < 0.01) dir.set(0, 0, -1);
    dir.normalize();
    this.heading = Math.atan2(dir.x, dir.z);
    this.player.setAnim("idle");
    // (a wide screen shows the trunk from the learner at its foot up into the low flowers; an upright phone's strip of a
    // picture, a narrow look up the trunk into the boughs and the hanging flowers)
    const upright = this.container.clientWidth <= 900 && this.container.clientHeight > this.container.clientWidth;
    const side = new THREE.Vector3(dir.z, 0, -dir.x), look = new THREE.Vector3(t.x, upright ? 6 : 3.6, t.z), head = new THREE.Vector3(p.x, p.y + 1.5, p.z);
    let best: THREE.Vector3 | null = null;
    // (the side the camera is on now first: the short way round)
    const now = Math.sign((this.rig.cam.position.x - p.x) * side.x + (this.rig.cam.position.z - p.z) * side.z) || 1;
    search: for (const back of upright ? [9.5, 8, 6.5, 5] : [7.5, 6.5, 5.5, 4.5]) for (const s of [now, -now]) for (const off of upright ? [1.3, 0.8] : [2.6, 1.8, 1.1]) {
      const pos = new THREE.Vector3(p.x, 0, p.z).addScaledVector(dir, -back).addScaledVector(side, s * off).setY(p.y + 2.3 + back * 0.08);
      if (wild.space.inside(pos) || wild.space.free(pos, head) < 0.999 || wild.space.free(pos, look) < 0.6) continue;
      best = pos;
      break search;
    }
    this.rig.talk = { pos: best ?? new THREE.Vector3(p.x, p.y + 2.4, p.z).addScaledVector(dir, -3.2), look };
    this.talkTree = true;
    this.rig.mode = "talk";
  }

  private requestConversation(sitId: string, actor: NpcActor | null, fromCard = false) {
    this.cancelGuidedWalk();
    const zoneRevision = this.zoneRevision, mode0 = this.modes.active, ride0 = this.rides?.riding ?? null, swim0 = this.swimming;
    const busy = () => (this.modes.engaged && (!this.modes.world || this.modes.active !== mode0)) || this.modes.hasQueued
      || (this.rides?.riding ?? null) !== ride0 || (this.swimming && !swim0);
    if (actor) void loadTalkFraming();
    this.quests.stopReplay();
    this.conversationLoads++;
    this.observeStreetAndPhone();
    let opened = false, late = false;
    const begin = () => whenLoaded(sitId, (def) => {
      this.startSession(def, actor, fromCard && sitId === "p24-flood" ? FLOOD_INCOMING_INTRO : undefined);
      opened = true;
    }, () => !this.disposed && !this.enteringFirstExterior && !this.session?.active && !busy()
      && (!actor || (this.zoneRevision === zoneRevision && this.npcs.includes(actor) && (!late || actor.ch.root.position.distanceTo(this.player.root.position) < 6))), () => {
      if (this.disposed) return;
      this.conversationLoads--;
      if (fromCard && !opened) this.phone.markMissed(sitId);
    });
    // The realistic look: not before whoever one talks to (in the street: the townspeople) is there, or they would change in the middle of the talk (20 s at most). First the room, as long as its soft picture is up (`blurred`).
    const look = this.cinematic, room = this.zone.id;
    const waits = () => !!actor && !!look && (room === "town" || look.room(room)) && !look.ready(room, actor.id) && !this.disposed && !busy() && this.zoneRevision === zoneRevision;
    if (!waits()) { begin(); return; }
    late = true; // (whoever has walked away meanwhile isn't called back)
    const asked = performance.now(), title = L("Kraunamas pokalbis…"); let said = false, from = asked;
    const often = setInterval(() => {
      const now = performance.now(), st = useStore.getState(), soft = this.blurred; if (soft) from = now; // (first the room, as long as its soft picture is up: a minute at most)
      if (waits() && (soft || ((room === "town" || look!.ready(room)) && now - from < 20000))) { if (!said && now - asked > 600) { said = true; st.toast({ kind: "info", title, ms: 20000 }); } return; }
      clearInterval(often); for (const x of [...st.toasts, ...st.townToasts.map((q) => q.toast)]) if (x.title === title) st.dismissToast(x.id);
      begin();
    }, 100);
  }

  private phoneSnapshot(): PhoneSnapshot {
    const st = useStore.getState(), hud = st.hud;
    const p = this.player?.root.position;
    const atCenote = p && cenoteGrounds && !this.zone?.interior && p.x >= cenoteGrounds.minX && p.x <= cenoteGrounds.maxX
      && p.z >= cenoteGrounds.minZ && p.z <= cenoteGrounds.maxZ;
    const caveWalk = this.guidedWalk === "cave" || this.autoTarget?.kind === "cave-entry";
    return {
      town: !this.disposed && st.screen === "play" && st.settings.play === "town",
      onFoot: !!p && !this.rides?.riding && !this.swimming && !this.cave && !this.wild && !caveWalk && !atCenote && !(EDITION.id === "es" && this.wet),
      grounded: !this.hop.air && !this.aloft,
      visible: !document.hidden,
      enabled: st.settings.phoneCalls,
      conversation: !!this.session?.active || st.conv.active,
      panel: !!hud.panel,
      dialog: !!hud.glyph || !!this.karaoke?.active || radio.store.getState().open || (this.debugAudio && audioDiagnosticsPaused()),
      guide: !!hud.coach && !hud.phoneCard,
      banner: !!hud.zoneBanner,
      cardOpen: !!hud.phoneCard,
      streetBlocked: this.streetLife?.blocksPhone,
      flight: !!this.flight || hud.flight,
      loading: !!this.caveLoading || this.conversationLoads > 0 || this.sceneDelays.size > 0,
      transition: this.transitioning || !!hud.fade || this.rideTimer !== undefined,
      mode: this.modes.engaged || this.modes.hasQueued || !!hud.modeScreen,
    };
  }

  private streetSnapshot(snapshot = this.phoneSnapshot()): StreetSnapshot {
    return { ...snapshot, outdoors: this.zone?.id === "town" };
  }

  private observeStreetAndPhone() {
    this.phone.observe(this.phoneSnapshot());
    this.streetLife?.observe(this.streetSnapshot());
  }

  streetNow = import.meta.env.DEV ? (id?: string, cast?: string) => {
    this.streetLife?.observe(this.streetSnapshot());
    return this.streetLife?.streetNow(id, cast) ?? false;
  } : undefined;

  streetChatterNow = import.meta.env.DEV ? (id?: string) => {
    this.streetLife?.observe(this.streetSnapshot());
    return this.streetLife?.streetChatterNow(id) ?? false;
  } : undefined;

  streetState = import.meta.env.DEV ? () => this.streetLife?.streetState() : undefined;
  streetAdvance = import.meta.env.DEV ? (seconds: number) => this.streetLife?.streetAdvance(seconds, this.streetSnapshot()) : undefined;

  handlePhoneCard(id: string, answer: boolean) {
    const snapshot = this.phoneSnapshot();
    this.phone.observe(snapshot);
    if (!answer) this.phone.dismiss(id);
    else if (snapshot.visible && this.phone.answer(id)) this.call(id, true);
  }

  phoneDueNow() { this.phone.dueNow(); }
  textsDueNow() { if (import.meta.env.DEV) this.phone.texts.dueNow(); }
  textsState() { return this.phone.textsState(); }

  private reactionsBlocked() {
    const s = this.phoneSnapshot();
    return this.zone?.id !== "town" || !s.town || !s.visible || s.conversation || s.panel || s.dialog ||
      s.cardOpen || s.flight || s.loading || s.transition || s.mode || this.rig.mode === "talk" ||
      inTownRuins(this.player.root.position);
  }

  react(kind: ReactKind, { force = false } = {}) {
    if (!import.meta.env.DEV || !this.player) return false;
    const { x, z } = this.player.root.position;
    return this.reactions.debug(kind, this.ambient, this.rides, x, z, force);
  }
  reactState() { return this.reactions.schedule.state(); }
  reactPosition(id: number) { return this.reactions.position(id, this.eyeCam, this.container.clientWidth, this.container.clientHeight); }
  dismissReaction(id: number) { this.reactions.dismiss(id); }

  placeForReaction(kind: "honk" | "bump", excludeCar?: number) {
    if (!import.meta.env.DEV || this.reactionsBlocked() || !this.player || this.rides.riding) return false;
    const spot = reactionTestSpot(this.ambient, this.zone.colliders, this.player.root.position, kind, excludeCar);
    if (!spot) return false;
    this.autoPath = null; this.autoTarget = null;
    this.vel.set(0, 0, 0);
    this.setJoystick(0, 0);
    this.placeOnFoot(spot.x, spot.z, spot.heading);
    return spot;
  }

  phoneState() {
    const { hud, progress } = useStore.getState();
    return { card: hud.phoneCard, missed: progress.phone?.missed ?? {}, invitation: progress.phone?.invitation ?? null };
  }

  finishPhoneCallForTest(id: string, state: Record<string, unknown> = {}) {
    const session = this.session;
    if (!session?.active || session.sit.id !== id || !isCall(session.sit)) return false;
    Object.assign(session.conv.s, state);
    session.conv.completed = true;
    session.close();
    return true;
  }

  private cancelCabinetDrive() {
    if (useArcade.getState().playing === "road" && this.modes.owns("road")) this.modes.exit(true);
  }

  private phoneVisibility = () => {
    if (document.hidden) this.cancelCabinetDrive();
    this.wasHidden = true;
    if (document.hidden) this.cinema?.silence();
    this.reactions.observe(!!this.session?.active || useStore.getState().conv.active);
    this.observeStreetAndPhone();
  };

  private phonePageHide = () => {
    this.reactions.clear();
    if (this.rides?.riding?.kind === "boat" || this.rides?.water?.safeSave() || this.cenoteTour?.active) this.savePlace();
    this.phone.dismiss();
    if (useStore.getState().progress.phone) {
      useStore.getState().updateProgress((p) => this.phone.saveClock(p));
    }
  };

  private startSession(sit: SituationDef, actor: NpcActor | null, introOverride?: string, firstChoice = false) {
    if (this.coconutCloseUntil) { this.coconutCloseUntil = 0; this.rig.stage = null; }
    this.cave?.close();
    this.releaseStoneFraming();
    this.leaveBench();
    this.pad?.cancel();
    this.ambient.cancelGreeting();
    this.greeting?.release(0);
    this.naturalView?.stop();
    this.naturalView = undefined;
    this.modes.exit(true);
    this.keepsake.clear();
    this.cancelRide();
    // a hop ends at once, and the player's own walk gives way to the conversation's stop (as it always was)
    this.hop.land(this.hop.ground); this.applyHop();
    this.steer.reset(); this.gaitOn = false; this.stepOut = 0; this.jogT = 0;
    this.fader.reset();
    CUT.r.value = 0;
    this.stopAutoWalk(); this.keys.clear(); this.joy = { x: 0, y: 0 };
    this.talkNpc = actor;
    coach.did("talk");
    const st = useStore.getState();
    st.setHud({ prompt: null, panel: null });
    if (actor) {
      // face each other (both turn in a moment: updatePlayer and updateNpcs); the camera on the person spoken with,
      // and then on whoever else taking part speaks, if they stand nearby (Mark at the party, Nora at dinner…): aimTalk
      const reach = THEME.talkCamera?.reach ?? 7, a = actor.ch.root.position;
      this.settleTalkDistance(actor);
      this.talkCast = [actor, ...(sit.npcs ?? []).map((id) => this.npcs.find((n) => n.id === id)).filter((n): n is NpcActor => !!n && n !== actor && n.ch.root.position.distanceTo(a) < reach)];
      this.rig.mode = "talk";
      // TalkFraming must measure its first pose with the original close-shot lens.
      this.rig.updateDepth();
      this.aimTalk(actor);
      this.player.setAnim("idle");
    }
    const autoHandoff = sit.id === POOL_SITUATION || this.cenoteTour?.chat(sit.id);
    const session: Session = new Session(sit.id, {
      recordedOnly: autoHandoff,
      autoClose: autoHandoff ? () => this.modes.hasQueued : undefined,
      npcTalk: (id, seconds) => {
        if (this.session === session && isCall(sit)) this.callVoice = { id, until: this.t + seconds };
        if (this.session !== session || this.rig.mode !== "talk") return;
        if (sit.id === "x16-cocos") this.cocosShow?.speechDuration(seconds);
        const speaker = this.talkCast.find((n) => n.id === id);
        if (speaker) this.aimTalk(speaker);
      },
      npcVoice: actor && !isCall(sit) ? (id, line, replay) =>
        !this.disposed && this.session === session && session.active && this.rig.mode === "talk"
          ? talkVoice(this.talkCast, this.npcs, this.npcLayer, id, line, replay) : undefined : undefined,
      npcReact: (id, kind, repeat) => { if (this.session === session) this.naturalView?.feedback(id, repeat ? "repeat" : kind); },
      // ignore events from a conversation already closed (e.g. Esc during the driver's goodbye):
      // its "taxi-ride" would otherwise be queued for the next, unrelated conversation
      onEvent: (name, data) => { if (this.session === session) this.onSessionEvent(name, data); },
      onEnd: (s, completed) => this.endSession(s, completed),
    }, introOverride);
    this.session = session;
    void this.session.begin(firstChoice);
    if (actor) this.startTalkCamera(session, actor);
  }

  /** A standing talk at a comfortable distance (owner, 27 Nov 2026, Mónica in the gym: "a bit near for talking to
   *  someone, no?"): with someone standing and no counter between them (a counter has its own spot to talk from,
   *  NpcActor.approach), a learner who walked up nose to nose steps back to TALK_STAND.near, where there is room. */
  private settleTalkDistance(actor: NpcActor) {
    if (actor.sit || actor.approach || this.rides.riding || this.swimming || this.wild) return;
    const p = this.player.root.position, q = actor.ch.root.position;
    let dx = p.x - q.x, dz = p.z - q.z;
    const d = Math.hypot(dx, dz);
    if (d >= TALK_STAND.min) return;
    if (d < 0.05) { dx = Math.sin(actor.ch.root.rotation.y); dz = Math.cos(actor.ch.root.rotation.y); } else { dx /= d; dz /= d; }
    // (straight back first; if that is in something, a little to either side)
    const zone = this.zone, base = Math.atan2(dx, dz);
    for (const turn of [0, 0.45, -0.45, 0.9, -0.9]) {
      const x = q.x + Math.sin(base + turn) * TALK_STAND.near, z = q.z + Math.cos(base + turn) * TALK_STAND.near;
      if (zone.colliders.blocked(x, z, 0.38) || !zone.nav.free(zone.nav.idx(x, z))) continue;
      if (!zone.interior && Math.abs(floorY(x, z) - p.y) > 0.25) continue;
      this.placeOnFoot(x, z, Math.atan2(q.x - x, q.z - z), true);
      return;
    }
  }

  private startTalkCamera(session: Session, host: NpcActor) {
    const zone = this.zone, people = this.npcs, { run, sitId, hostId } = useStore.getState().conv;
    const hasArt = !!sceneFor(sitId, hostId);
    const live = () => {
      const { conv } = useStore.getState();
      return !this.disposed && this.session === session && session.active && conv.active && conv.run === run
        && this.zone === zone && this.talkNpc === host && this.rig.mode === "talk";
    };
    const valid = (speaker: NpcActor) => live() && this.talkSpeaker === speaker && this.npcs.includes(speaker);
    void loadTalkFraming().then((module) => {
      const speaker = this.talkSpeaker;
      if (!module || !speaker || !valid(speaker)) return;
      const cart = THEME.beach?.cocos;
      const referent = zone.id === "town"
        ? (sitId === "x16-cocos" && cart ? cocosReferent(cart) : ruinsTalkReferent(sitId))
        : undefined;
      this.talkCamera = new module.TalkPresentation(this.renderer.domElement, this.rig, speaker,
        (to) => to === this.talkSpeaker && valid(this.talkSpeaker), hasArt, () => ({
          learner: this.player, people: [...this.npcs.map((n) => n.ch), ...this.extras], cast: this.talkCast,
          scene: this.scene, room: zone.interior, wild: zone.interior?.wild?.space, referent,
          field: zone.interior ? undefined : this.field, max: THEME.talkCamera?.max ?? 30,
        }), () => {
          const { settings, conv } = useStore.getState();
          return this.transitioning || (hasArt && picturesOn(settings) && !!sceneDuringLine(sitId, hostId, conv.lineKey));
        }, () => {
          const { conv } = useStore.getState();
          return conv.lineKey && referent?.lines.includes(conv.lineKey) ? conv.speaking : null;
        }, sitId === "x16-cocos" ? layout => this.cocosShow?.frame(layout, this.rig) ?? false : undefined);
      if (!isCall(session.sit)) this.naturalView = module.bindTownTalk({
        run, zone, host, cast: this.talkCast, people, player: this.player, audio, referent,
        authoredCast: session.sit.npcs, extras: this.extras, layer: this.npcLayer, work: AT_WORK,
        speaker: () => this.npcs === people && live() ? this.talkSpeaker : null,
        mode: () => this.modes.active,
      }, hasArt, () => !!this.talkCamera?.layout && !!this.rig.talk && !this.covered, () => this.transitioning);
    });
  }

  private updatePepeDiscovery(dt: number, onLawn: boolean) {
    if (!onLawn) this.pepeVoice?.abort();
    const camera = this.rig.cam;
    const player = this.player.root.position;
    if (!this.pepeDiscovery?.update(dt, player, this.heading, camera, onLawn,
      (eye, point) => {
        if (eye === camera.position && covers(eye, point, {
          x: player.x, y: player.y, z: player.z, top: player.y + this.player.height, r: 0.3,
        })) return false;
        // End the ray just above the stone: it is what we are looking at.
        const distance = eye.distanceTo(point);
        this.pepeSight.copy(point).lerp(eye, Math.min(1, 0.18 / distance));
        return this.field.free(eye, this.pepeSight) >= 0.999;
      })) return;
    const rosario = NPCS.rosario, say = this.pepeQuote;
    if (!rosario || !say) return;
    const voice = new AbortController();
    this.pepeVoice = voice;
    const npc = this.npcs.find(({ id }) => id === "rosario");
    const speaker = npcVoice(rosario), speed = rosario.speed ?? 1;
    npc?.ch.talk(audio.clipDuration(speaker, speed, say.say) ?? estimatedSpeech(say.en), () => audio.level(false));
    const playback = audio.play(speaker, speed, say.say, { optional: true, signal: voice.signal }).finally(() => {
      if (this.pepeVoice === voice) this.pepeVoice = undefined;
    });
    const finishCaption = showNpcCaption({ key: "sun", sentence: say, situationId: "x08-rosario", speakerId: "rosario" });
    void playback.then((played) => { if (played) finishCaption?.(); });
  }

  private stopTalkCamera(release = false) {
    if (!this.naturalView?.stop(release)) this.naturalView = undefined;
    this.talkCamera?.dispose();
    this.talkCamera = undefined;
    this.talkSpeaker = null;
  }

  private aimTalk(to: NpcActor) {
    if (this.talkSpeaker === to || !this.talkCast.includes(to) || !this.npcs.includes(to)) return;
    this.talkSpeaker = to;
    const p = this.player.root.position, a = to.ch.root.position;
    if (Math.hypot(a.x - p.x, a.z - p.z) > 0.1) this.heading = Math.atan2(a.x - p.x, a.z - p.z);
    this.talkCamera?.aim(to);
    this.naturalView?.aim(to.id);
  }

  private onSessionEvent(name: string, data: any) {
    showConversationEvent(name, data);
    if (name === "pay") audio.sfx("coin");
    if (name === "cocos-mission" && this.session?.sit.id === "x16-cocos") this.cueCocosMission(data.phase);
    if (name === "cocos-show" && this.session?.sit.id === "x16-cocos" && this.zone.id === "town" && THEME.beach?.cocos) {
      if (data?.phase === "done") { this.cocosShow?.stop(); this.player.root.visible = true; }
      else {
        this.cueCocosMission("show");
        this.player.root.visible = false;
        this.cocosShow ??= new CocosShow(THEME.beach.cocos);
        this.cocosShow.cue(this.scene, data.phase, { straw: data?.straw === true, large: data?.large === true }, this.talkNpc?.ch, this.player);
      }
    }
    if (name === "taxi-ride" && data?.to) this.pendingRide = { to: data.to, by: "taxi" };
    if (name === "bus-ride" && data?.to) this.pendingRide = { to: data.to, by: "bus" };
    if (name === "go" && data?.zone) this.pendingRide = { to: data.zone, by: "taxi" };
    if (name === "board") this.pendingRide = { to: "airport", by: "plane" };
    // (an alux of the grotto lets the learner pass: their gate opens, src/game/cave)
    if (name === "alux-pass" && data?.gate) this.cave?.pass(data.gate);
    // (the grotto's great tree has said what it had to say: the stones speak again)
    if (name === "tree-heard") this.cave?.treeHeard();
    if (name === "ruins-pepe" && this.zone.id === "town" && this.session?.sit.id === "x08-rosario") {
      const pepe = ruinsTalkReferent("x08-rosario");
      const line = this.session.sit.lines.sun?.[0];
      const look = useStore.getState().progress.profile;
      if (pepe && line) {
        this.pepeQuote = compose(line, {}, { speaker: "f", addressee: look?.gender ?? "f", look: () => undefined,
          formal: true, variety: variety() });
        this.pepeDiscovery ??= new PepeDiscovery(pepe.point);
        this.pepeDiscovery.arm();
      }
    }
    // "¿Probamos una ola?": remember the level for the end card's surf lesson button.
    if (name === "surf" && this.surf) this.pendingSurf = { data };
    else this.modes.event(name, data);
    const st = useStore.getState();
    if (name === "give" && data?.item) {
      // known props, else the situation's own item (a jacket, a medicine…) in the accusative
      const it = givenItem(this.session?.sit, data.item);
      st.toast({ kind: "success", title: `${it[0]} ${L("Gavai: {item}", { item: it[1] })}`, ms: 2600 });
    }
    if ((name === "mark-map" || name === "mark-location") && data?.to && LOCATIONS[data.to]) {
      st.toast({ kind: "info", title: `📍 ${L("Pažymėta žemėlapyje: {place}", { place: LOCATIONS[data.to].lt })}`, body: L("Žemėlapis – M."), ms: 4000 });
    }
    if (name === "sign") st.toast({ kind: "success", title: "✍️ " + L("Pasirašyta"), ms: 2200 });
  }
  private pendingRide: { to: string; by: "taxi" | "bus" | "plane" } | null = null;

  private endSession(sit: SituationDef, completed: boolean) {
    const purchase = sit.id === "x16-cocos" && this.session?.conv.s.paid ? this.session.conv.s : undefined;
    const coconutOrder = purchase && { straw: purchase.straw === true, large: purchase.size === "large" };
    const wasReduced = this.talkCamera?.reducedMotion;
    const reduce = reducedMotion();
    const returnToRuins = this.zone.id === "town" && isRuinsChat(sit.id);
    if (returnToRuins && this.rig.mode === "talk" && !this.covered && !reduce) {
      this.rig.captureFollowHandoff(this.player.root.position);
    }
    this.session = null;
    this.stopTalkCamera(true);
    useStore.getState().setConv({ active: false });
    this.rig.talk = null;
    this.talkTree = false;
    this.talkCast = [];
    this.player.root.visible = true;
    this.rig.mode = this.room ? "interior" : "follow";
    this.rig.cam.clearViewOffset();
    if (wasReduced || reduce && returnToRuins) this.rig.snap();
    else if (returnToRuins) this.rig.restoreFollowHandoff(this.screenW, this.screenH);
    // the person stays turned to the player and turns back home in their own time (updateNpcs)
    this.talkNpc = null;
    this.cocosShow?.stop();
    if ((completed || coconutOrder) && !this.swimming && !this.rides.riding && !this.modes.active && !this.modes.hasQueued) {
      const kind = keepsakeFor(sit.id);
      if (kind) this.keepsake.show(this.player.rightHand, kind, coconutOrder);
      if (coconutOrder) {
        this.coconutCloseUntil = this.t + 2;
        this.rig.mode = "stage";
        this.updateCoconutCloseup();
        this.rig.stageSnap();
      }
    }
    if (this.pendingRide) { const r = this.pendingRide; this.pendingRide = null; this.ride(r.to, r.by); }
    this.pendingSurf = null;
    this.modes.launchQueued();
    // (a conversation off the route, the grotto's aluxes, is nobody's task: the tasks stay as they were)
    if (completed && !sit.bonus) this.advanceObjective(sit);
    // (someone who has found the grotto hears when the town's conversations have woken another of its chambers)
    if (completed && !sit.bonus && caveWays().length) {
      const pr = useStore.getState().progress, n = ROUTE.filter((q) => sitProgress(pr, q.id).completions > 0).length;
      // (and someone who has not, a rumor, once: after their tenth conversation)
      if (!pr.cave?.seen && n === 10 && sitProgress(pr, sit.id).completions === 1) setTimeout(() => useStore.getState().toast({ kind: "tip", title: L("Sako, kad Ka'an cenotės oloje kažkas švyti…"), body: L("Cenotė – miestelio vakaruose, už apžvalgos aikštelės. Nuplauk pažiūrėti."), ms: 9000 }), 4200);
    }
    this.refreshObjective();
    const hud = useStore.getState().hud;
    if (returnToRuins && hud.objective && !hud.objective.followUp
      && SITUATION_BY_ID[hud.objective.sitId]?.location === "airport") {
      useStore.getState().setHud({ ruinsFoldedObjective: hud.objective.sitId });
    }
  }

  closeConversation() { this.session?.close(); }
  private cueCocosMission(phase: CocosMissionPhase) {
    if (this.session?.sit.id !== "x16-cocos") return;
    useStore.getState().setConv({
      checklist: cocosMission(this.session.conv.checklist(), phase, learnerLabel("x16-cocos", "Watch Don Polo")),
      stepId: phase === "pulp" ? "pulp" : "pay",
      stepProgress: { step: phase === "pulp" ? 7 : 6, of: 7 },
    });
  }
  private updateCoconutCloseup() {
    if (!this.coconutCloseUntil) return;
    if (this.session || this.t >= this.coconutCloseUntil || !this.keepsake.kind) {
      this.coconutCloseUntil = 0;
      const reduce = reducedMotion();
      if (!reduce) this.rig.captureFollowHandoff(this.player.root.position);
      this.rig.stage = null;
      this.rig.mode = this.room ? "interior" : "follow";
      if (reduce) this.rig.snap();
      else this.rig.restoreFollowHandoff(this.screenW, this.screenH);
      return;
    }
    const look = this.keepsake.focus(new THREE.Vector3());
    if (!look) return;
    // View across the walking side: the ray behind the shell falls on paving beyond the cart end.
    const offset = new THREE.Vector3(1.12, 0.46, 0.10).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.heading);
    this.rig.stage = { pos: look.clone().add(offset), look, rate: 12, fov: 45, shiftY: 0 };
  }
  modeOffer(sitId: string) { return this.modes.offer(sitId); }
  modeFromConversation(id: string) {
    if (!this.modes.queue(id)) return;
    if (id === "surf" && this.pendingSurf) this.modes.event(id, this.pendingSurf.data);
    this.pendingRide = null;
    if (this.session?.active) this.session.close(); else this.modes.launchQueued();
  }
  modeExit() { this.modes.exit(); }
  modeAction(id: string, name: string, value?: string | boolean) {
    if (this.transitioning || useStore.getState().hud.panel) return;
    if (id === "directions") { this.quests.directionAction(name); return; }
    if (id === "photowalk" && name === "replay-clue") { this.quests.replayClue(); return; }
    const mode = this.modes.active ?? (id === "barista" && this.modes.owns(id) ? this.modes.get(id) : null);
    if (mode?.id === id) {
      if (id === "road" && name === "guide") this.arcade?.forgetReturn();
      mode.action?.(name, value);
    }
  }
  debugBilliards() {
    const debug = this.billiards.debug();
    if (!debug) return undefined;
    return {
      ...debug,
      start: (group?: "solids" | "stripes") => {
        if (this.transitioning || this.modes.active || this.session?.active) return false;
        useStore.getState().setHud({ panel: null });
        if (this.zone.id !== BILLIARDS_PLACE) this.enterZone(BILLIARDS_PLACE, TABLE_PROMPT, true);
        return this.modes.start("billiards", group);
      },
    };
  }
  baristaDrag(phase: ServingDrag, dx: number, dy: number) {
    if (this.modes.owns("barista") && !this.transitioning && !useStore.getState().hud.panel) {
      this.barista?.dragServing(phase, dx, dy);
    }
  }
  debugBarista() {
    if (!import.meta.env.DEV) return undefined;
    return {
      start: () => {
        if (this.transitioning || this.modes.active || this.session?.active) return false;
        useStore.getState().setHud({ panel: null });
        if (this.zone.id !== BARISTA_CONVERSATION.location) this.enterZone(BARISTA_CONVERSATION.location, BARISTA_PROMPT, true);
        return this.modes.start("barista", "debug");
      },
      state: () => this.barista?.state() ?? null,
      offerLine: () => this.barista?.offerLine() ?? null,
    };
  }
  debugLoteria() {
    if (!import.meta.env.DEV) return undefined;
    const mode = this.modes.get("loteria") as LoteriaMode | undefined;
    if (!mode) return undefined;
    return {
      stage: (seed = 1, speed = 1) => {
        if (this.transitioning || this.modes.engaged || this.session?.active) return false;
        useStore.getState().setHud({ panel: null });
        this.enterZone("town", LOTERIA_APPROACH, true, undefined, () => mode.debug(seed, speed));
        return true;
      },
      state: () => mode.state(),
    };
  }
  get activeSession() { return this.session; }

  /** Taxi or bus: fade, travel, arrive in front of the destination. After boarding a plane the
   *  trip is over and the player is back outside the airport. */
  ride(to: string, by: "taxi" | "bus" | "plane" = "taxi") {
    if (this.disposed || this.transitioning) return;
    const st = useStore.getState();
    const dest = by === "plane" ? AIRPORT_EXIT : this.arrivalPoint(to);
    if (!dest) return;
    this.keepsake.clear();
    const banner = by === "plane" ? { title: "✈️ " + L("Gero skrydžio!"), sub: L("…ir sveiki sugrįžę į Maple Harbor") }
      : { title: by === "bus" ? "🚌 " + L("Važiuojame autobusu…") : "🚕 " + L("Važiuojame…"), sub: LOCATIONS[to]?.name };
    st.setHud({ fade: 1, fadeOnFrames: false, zoneBanner: banner });
    audio.sfx("car");
    clearTimeout(this.rideTimer);
    this.rideTimer = setTimeout(() => {
      this.rideTimer = undefined;
      if (this.disposed) return;
      // a conversation has started meanwhile: stay put, just lift the fade
      if (this.session?.active) { useStore.getState().setHud({ fade: 0, zoneBanner: null }); return; }
      this.enterZone("town", dest, true, undefined, () => {
        useStore.getState().setHud({ zoneBanner: banner });
        this.afterZoneDelay(() => {
          if (useStore.getState().hud.zoneBanner?.title === banner.title) useStore.getState().setHud({ zoneBanner: null });
        }, 3200);
      }, 700);
    }, by === "plane" ? 2600 : 1400);
  }
  private rideTimer: ReturnType<typeof setTimeout> | undefined;
  taxiRide(to: string) { this.ride(to, "taxi"); }

  /** A new conversation is starting: forget a queued ride, and call off one still on its way
   *  (lift its fade and banner; the player stays where the conversation puts them). */
  private cancelRide() {
    this.pendingRide = null;
    this.modes.cancelQueued();
    // (and a surf lesson the conversation asked for: another conversation was picked instead)
    this.pendingSurf = null;
    if (this.rideTimer === undefined) return;
    clearTimeout(this.rideTimer);
    this.rideTimer = undefined;
    useStore.getState().setHud({ fade: 0, zoneBanner: null });
  }

  /** Where the player appears when arriving at a place by taxi (outside its door, or a drop-off spot). */
  private arrivalPoint(loc: string): { x: number; z: number; rot: number } | null {
    if (loc === "airport") return AIRPORT_EXIT;
    const door = this.town.doors.find((d) => d.loc === loc);
    if (door) {
      const off = 1.5;
      const dx = door.face === "e" ? off : door.face === "w" ? -off : 0, dz = door.face === "s" ? off : door.face === "n" ? -off : 0;
      return { x: door.outX + dx, z: door.outZ + dz, rot: door.rot };
    }
    if (DROPOFF[loc]) return DROPOFF[loc];
    if (this.cenoteTour && loc === CENOTE_TOUR?.location) return this.cenoteTour.home;
    const o = OUTDOOR_NPCS.find((n) => this.sitsForNpc(n.npc).some((s) => s.location === loc));
    return o ? { x: o.ax ?? o.x, z: (o.az ?? o.z) + 2.5, rot: Math.PI } : null;
  }

  private visitArcadeGame(id: TownGame, instant = false, onEntered?: () => void) {
    const enter = (zone: string, spawn: { x: number; z: number; rot: number }) =>
      this.enterZone(zone, spawn, instant, undefined, onEntered);
    switch (id) {
      case "barista":
        if (this.barista?.available()) enter(BARISTA_CONVERSATION.location, BARISTA_PROMPT);
        else this.visitArcadeHost(BARISTA_CONVERSATION.situation, instant, onEntered);
        break;
      case "photowalk": this.visitArcadeHost(PHOTO_WALK_SITUATION, instant, onEntered); break;
      case "gym": enter(GYM_ENTRY.location, { ...GYM_MAT, rot: Math.PI / 2 }); break;
      case "surf": if (SURF_SPOT) enter("town", SURF_SPOT.start); break;
      case "taxi": enter("town", TAXI_APPROACH); break;
      case "loteria": enter("town", LOTERIA_APPROACH); break;
      case "pool": {
        const spot = sitProgress(useStore.getState().progress, POOL_SITUATION).completions ? POOL_CIRCLE.learner : POOL_TALK;
        enter("town", { ...spot, rot: Math.PI });
        break;
      }
      case "sea": {
        const beach = this.rides.find("playa")!.home;
        const shore = inFrontOf(beach.x, beach.z, beach.rot + Math.PI, BOAT.half + 0.7);
        enter("town", this.rides.boatApproach(shore.x, shore.z) ?? shore);
        break;
      }
    }
  }

  private visitArcadeHost(situation: string, instant = false, onEntered?: () => void) {
    const arrival = this.scenarioArrival(SITUATION_BY_ID[situation]);
    if (arrival?.spawn) this.enterZone(arrival.zone, arrival.spawn, instant, undefined, onEntered);
  }

  /** Review builds only: place the player at the activity, then launch it once the town's fade releases input. */
  reviewGo(go: ReviewGo) {
    if (import.meta.env.VITE_BOOK_REVIEW !== "1" || this.disposed) return;
    this.afterReviewFade(() => {
      useStore.getState().setHud({ panel: null });
      this.modes.exit(true);
      const start = REVIEW_START[go];
      const launch = () => this.afterReviewFade(() => this.startReviewGame(start));
      switch (start.kind) {
        case "picker": {
          const road = cabinetPose("road"), pool = cabinetPose("billiards");
          this.enterZone(BILLIARDS_PLACE, { x: (road.x + pool.x) / 2, z: (road.z + pool.z) / 2, rot: road.rot }, true);
          return;
        }
        case "cabinet": this.enterZone(BILLIARDS_PLACE, cabinetPose(start.id), true, undefined, launch); return;
        case "cenote":
          if (this.cenoteTour) this.enterZone("town", this.cenoteTour.home, true, undefined, launch);
          return;
        case "conversation": this.visitArcadeHost(start.situation, true, launch); return;
        case "glyph": this.reviewGrotto(); return;
        case "sea":
        case "photo":
        case "mode": {
          switch (start.id) {
            case "barista": this.enterZone(BARISTA_CONVERSATION.location, BARISTA_PROMPT, true, undefined, launch); break;
            case "pool": this.enterZone("town", { ...POOL_CIRCLE.learner, rot: Math.PI }, true, undefined, launch); break;
            case "karaoke": {
              const { x, z } = KARAOKE_PROMPT;
              this.enterZone(KARAOKE_PLACE, { x, z, rot: Math.atan2(KARAOKE_MARK.x - x, KARAOKE_MARK.z - z) }, true, undefined, launch);
              break;
            }
            default: this.visitArcadeGame(start.id, true, launch);
          }
        }
      }
    });
  }

  private afterReviewFade(run: () => void | boolean, attempt = 0) {
    if (this.disposed) return;
    if (!this.transitioning && run() !== false) return;
    if (attempt < 50) this.afterZoneDelay(() => this.afterReviewFade(run, attempt + 1), 200);
  }

  private startReviewGame(start: ReviewStart) {
    switch (start.kind) {
      case "cabinet":
        if (this.modes.start("arcade")) this.arcade?.action("play");
        break;
      case "mode": this.modes.start(start.id, start.option); break;
      case "sea": this.reviewSea(start.id); break;
      case "photo":
        this.modes.event(start.id, undefined);
        this.modes.start(start.id, start.option);
        break;
      case "cenote":
      case "conversation": {
        const zone = this.zoneRevision;
        whenLoaded(start.situation, (def) => {
          if (start.kind === "cenote") this.modes.start(start.id, start.option);
          else {
            const actor = this.npcs.find(({ id }) => id === def.npc);
            if (actor) this.startSession(def, actor, undefined, true);
          }
        }, () => !this.disposed && !this.transitioning && this.zoneRevision === zone && !this.session?.active);
        break;
      }
    }
  }

  private reviewGrotto() {
    const way = preferredCaveEntry();
    if (!way) return;
    const saved = useStore.getState().progress.cave;
    const stones = CHAMBERS.flatMap(({ stones }) => stones);
    const stone = (saved?.heart ? undefined : stones.find(({ id }) => !saved?.lit.includes(id))) ?? stones[0];
    const spawn = inFrontOf(stone.x, stone.z, stone.rot, 1.5);
    this.enterCave(way.id, () => this.afterReviewFade(() => {
      if (!this.cave) return;
      this.openGlyph(stone.id);
      return useStore.getState().hud.glyph?.id === stone.id;
    }), spawn);
  }

  private reviewSea(id: string) {
    const boat = this.rides.find("playa"), sea = this.sea;
    if (!boat || !sea || !this.boardRide(boat)) return;
    this.afterReviewFade(() => {
      if (this.rides.riding !== boat) return;
      if (this.rides.phase !== "on" || !sea.debug().ready) return false;
      // Arrive at the open-water trigger under way, so the usual sea handoff takes over.
      this.rides.resetPosition(boat, { x: boat.m.x, z: BAY.z0 + BOAT.half - 0.1, rot: Math.PI });
      boat.m.speed = 3;
      this.snapSeaBoat(boat);
      if (this.modes.start(id)) this.savePlace();
    });
  }

  teleportTo(loc: string) {
    const dest = this.arrivalPoint(loc);
    if (dest) { this.modes.exit(true); this.enterZone("town", dest); }
  }

  // ------------------------------------------------------------------ objectives

  orderedSituations(): SituationMeta[] {
    return pickerSituations();
  }

  guideToPoolHall() { this.guideToPlace(BILLIARDS_PLACE, true); }

  guideToPlace(place: WalkPlace, enterBuilding = false, resuming = false) {
    if (this.rides.riding || this.modes.active || (this.transitioning && !resuming)) return;
    if (this.zone.id === place) {
      if (place === GYM_ENTRY.location) this.walkTo(GYM_MAT.x, GYM_MAT.z, { kind: "point", guided: true });
      if (place === "town-hall") this.walkTo(0, 0.1, { kind: "point", guided: true });
      return;
    }
    const door = this.town.doors.find((d) => d.loc === place);
    if (!door) return;
    if (!this.zone.interior) {
      this.walkTo(door.outX, door.outZ, { kind: enterBuilding && INTERIOR_IDS.includes(place) ? "door" : "point", id: place, guided: true });
    } else if (this.wild) {
      const saved = useStore.getState().progress.cave ?? emptyCave();
      const exit = this.caveExitTarget(saved);
      this.walkTo(exit.x, exit.z, exit.kind === "exit" ? { ...exit, place: { id: place, enterBuilding }, guided: true } : { kind: "point", guided: true });
    } else {
      const { x, z } = this.zone.interior.exit;
      this.walkTo(x, z - 0.6, { kind: "exit", place: { id: place, enterBuilding }, guided: true });
    }
  }

  setObjective(sitId: string | null) {
    if (this.guidedWalk && !this.transitioning) this.stopAutoWalk();
    this.caveGuideMode = "objective";
    const st = useStore.getState();
    if (st.hud.ruinsFoldedObjective !== sitId) st.setHud({ ruinsFoldedObjective: undefined });
    st.updateProgress((p) => { p.objective = sitId; });
    this.refreshObjective();
  }

  private advanceObjective(done: SituationDef) {
    const pr = useStore.getState().progress;
    if (pr.objective && pr.objective !== done.id) return;
    const next = ORDERED_ROUTE.find((s) => !sitProgress(pr, s.id).completions);
    this.setObjective(next?.id ?? null);
    // (in the situation picker flow the end-of-conversation buttons offer the next one instead)
    if (next && !this.lastScenario) setTimeout(() => useStore.getState().toast({ kind: "info", sitId: next.id, title: L("Kita užduotis"), body: `${next.title.lt} — ${LOCATIONS[next.location]?.lt ?? ""}` }), 2500);
  }

  currentObjective(): SituationMeta | null {
    const pr = useStore.getState().progress;
    if (pr.objective && SITUATION_BY_ID[pr.objective]) return SITUATION_BY_ID[pr.objective];
    const first = ORDERED_ROUTE.find((s) => !sitProgress(pr, s.id).completions) ?? null;
    return first;
  }

  private phoneTask() {
    const phone = useStore.getState().progress.phone;
    if (phone?.office && (phone.followUp === "office" || !phone.invitation)) {
      return { id: "s90-running-late", loc: "office", title: OFFICE_TASK };
    }
    const invite = phone?.invitation;
    const loc = invite && invitationLocation(invite.place);
    return invite && loc ? { id: "s83-invite-call", loc, title: invitationTitle(invite) } : null;
  }

  private updatePhoneTasks(dt: number, snapshot: PhoneSnapshot) {
    const progress = useStore.getState().progress.phone;
    const invite = progress?.invitation;
    if (!progress?.office) this.officeRequested = false;
    if (!invite && !progress?.office && !this.meeting) return;
    const outdoors = !this.zone.interior;
    if (invite && outdoors && !this.meeting && !this.loadMeeting) {
      this.loadMeeting = true;
      // Puerto Colibrí's learner table arrives with s83, including after loading a saved invitation.
      const lines = EDITION.id === "es" ? loadSituation("s83-invite-call") : undefined;
      void Promise.all([import("./phone/meeting"), lines]).then(([{ FriendMeeting }]) => {
        if (this.disposed) return;
        const mode = this.meeting = new FriendMeeting(this.modeHost, this.town, () => this.refreshObjective());
        this.modes.register(mode);
      }, (error) => {
        console.warn("Friend meeting unavailable", error);
        // (a moment without the net: asked for again, or she would never come to the agreed place)
        setTimeout(() => { this.loadMeeting = false; }, 10000);
      });
    }

    if (this.meeting) {
      this.meeting.waitAt((invite && invitationLocation(invite.place)) ?? null);
      this.meeting.updateActor(dt, outdoors);
    }
    if (!snapshot.visible || !freeToWalk(snapshot)) return;
    if (outdoors && this.meeting?.nearPlayer()) {
      this.modeStart(this.meeting.id);
      return;
    }
    if (progress?.office) {
      const door = outdoors && this.town.doors.find((d) => d.loc === "office");
      const p = this.player.root.position;
      const indoors = this.zone.id === "office";
      const atDoor = !!door && Math.hypot(door.outX - p.x, door.outZ - p.z) < 3;
      if (!indoors && !atDoor) this.officeRequested = false;
      else if (!this.officeRequested) {
        this.officeRequested = true;
        if (indoors) this.startScenario("s34-meeting");
        else this.fadeThen(() => { if (!this.disposed) this.startScenario("s34-meeting"); });
      }
    }
  }

  private caveExitTarget(saved: CaveSave): GuideTarget {
    const exits = this.wild!.exits;
    const exit = exits.find((e) => e.id === "grieta") ?? exits[0];
    return this.caveCode?.caveGateTarget(this.player.root.position, exit, saved, this.cave?.seeAll) ?? { ...exit, kind: "exit" };
  }

  /** The destination of the current leg, or the saved task's exterior target for the town map. Cave prerequisites use
   *  the same route for the arrow, beacon and walk. */
  objectiveTarget(mode: GuideMode = "objective", townMap = false): GuideTarget | null {
    const task = mode === "objective" ? this.phoneTask() : null;
    const sit = this.currentObjective();
    const p = this.player.root.position;
    const loc = sit && LOCATIONS[sit.location];
    const interior = townMap ? undefined : this.zone.interior;
    const saved = !townMap && this.cave ? useStore.getState().progress.cave ?? emptyCave() : null;
    const all = this.cave?.seeAll;
    const stayInCave = mode === "cave" || (!task && sit?.location === CAVE_ZONE);
    if (this.cave && saved && mode === "cave") {
      const next = this.cave.guide(p);
      return next && (this.caveCode?.caveGateTarget(p, next, saved, all) ?? next);
    }
    if (mode === "objective" && !task && (!sit || !loc || isCall(sit))) return null;
    if (saved && !stayInCave) return this.caveExitTarget(saved);
    if (stayInCave && !interior) {
      const way = preferredCaveEntry();
      if (!way) return null;
      const stand = way.id === "grieta" ? way.out : way;
      return { kind: "cave-entry", id: way.id, x: stand.x, z: stand.z, person: way };
    }
    const exit = interior ? { kind: "exit" as const, x: interior.exit.x, z: interior.exit.z - 0.4 } : null;
    if (task) {
      if (!townMap && this.zone.id === "office" && task.loc === "office") {
        const kate = this.npcs.find((npc) => npc.id === "kate");
        return kate ? { kind: "point", x: kate.home.x, z: kate.home.z } : null;
      }
      if (exit) return exit;
      const point = this.arrivalPoint(task.loc);
      return point ? { kind: "point", x: point.x, z: point.z } : null;
    }
    // An outdoor place can have a room inside it, where the person is found through the door.
    if (!sit || !loc || mode === "cave") return exit;
    const outside = loc.kind === "outdoor" || isTownQuest(sit.id) || sit.id === POOL_SITUATION ? OUTDOOR_NPCS.find((n) => n.npc === sit.npc) : undefined;
    if (outside) return exit ?? { kind: "npc", id: sit.npc, ...talkAt(outside) };
    if (loc.kind === "outdoor" && !THEME.roomNpcs[sit.location]?.some((n) => n.npc === sit.npc)) return null;
    if (this.zone.id === sit.location && interior) {
      const npc = sit.npc === "sam" || sit.npc === "emma" ? this.chosenDatePartner() : sit.npc;
      const npcs = interior.npcs;
      const spot = npcs.find((n) => n.npc === npc) ?? npcs[0];
      if (!spot) return null;
      const target = { kind: "npc" as const, id: spot.npc, ...talkAt(spot),
        ...(sit.id === CINEMA_TICKETS.situation && { x: CINEMA_TICKETS.x, z: CINEMA_TICKETS.z }) };
      return (saved && this.caveCode?.caveGateTarget(p, target, saved, all)) || target;
    }
    if (exit) return exit;
    if (sit.location === "airport") return { kind: "door", id: "airport", x: AIRPORT_EXIT.x, z: AIRPORT_EXIT.z };
    const d = this.town.doors.find((dd) => dd.loc === sit.location);
    return d ? { kind: "door", id: d.loc, x: d.outX, z: d.outZ } : null;
  }

  private guidanceTarget() {
    // A requested cave quest walk keeps its own route while it is in progress.
    const mode = this.phoneTask() && this.guidedWalk !== "cave" ? "objective" : this.caveGuideMode;
    return this.objectiveTarget(mode);
  }

  private routeVisualTarget() {
    const target = this.autoTarget;
    return target?.directions && this.zone.id === "town"
      ? directionsTarget(this.autoPath, target, useTownQuests.getState().directions) : null;
  }

  refreshObjective() {
    // (the talk spots marked all the time, in the town: theme.ts `talkMarks`)
    this.guidance.setMarks(this.zone?.interior ? [] : THEME.talkMarks.flatMap((id) => {
      const o = OUTDOOR_NPCS.find((n) => n.npc === id);
      return o ? [{ ...talkAt(o), beamBase: EDITION.id === "es" && id === "dot" ? 2.25 : undefined }] : [];
    }));
    const sit = this.currentObjective();
    const st = useStore.getState();
    const task = this.phoneTask();
    if (task) {
      st.setHud({ objective: { followUp: true, targetLoc: task.loc, sitId: task.id, title: task.title, goal: "", where: LOCATIONS[task.loc].lt, dist: null, angle: null, inside: this.zone.id === task.loc } });
      this.showBeacon(this.guidanceTarget());
      this.pathT = 0;
      return;
    }
    if (!this.cave && this.caveGuideMode === "cave") {
      st.setHud({ objective: { sitId: CAVE_ZONE, title: LOCATIONS[CAVE_ZONE].name, goal: "", where: "", dist: null, angle: null, inside: false } });
      this.showBeacon(this.guidanceTarget());
      this.pathT = 0;
      return;
    }
    if (!sit) {
      st.setHud({ objective: null });
      this.showBeacon(this.guidanceTarget());
      this.guidance.setPath(null);
      this.pathT = 0;
      return;
    }
    const loc = LOCATIONS[sit.location];
    const tgt = this.guidanceTarget();
    st.setHud({ objective: { sitId: sit.id, title: sit.title.lt, goal: sit.goal, where: loc?.lt ?? "", dist: null, angle: null, inside: this.zone.id === sit.location } });
    this.showBeacon(tgt);
    this.pathT = 0;
  }

  /** The beacon over the objective's door or person; for someone talked to across a counter (a spot of their own), it
   *  stays over them and its ring lies on that spot, where the trail ends. */
  private nextDoor: string | null = null;
  private showBeacon(tgt: ReturnType<Game["objectiveTarget"]>, hideBeam = false) {
    this.nextDoor = tgt?.kind === "door" && tgt.id ? tgt.id : null;
    // The exit beam would stand between the doorway camera and the book.
    if (!tgt || (tgt.kind === "exit" && this.zone?.id === "town-hall")) { this.guidance.setBeacon(null); return; }
    const over = tgt.person ?? tgt;
    const glyph = EDITION.id === "es" && !!this.cave && tgt.kind === "glyph";
    this.guidance.setBeacon(over.x, over.z, glyph ? GLYPH_BEACON_HEIGHT : this.cave ? 1.8 : tgt.kind === "npc" ? 2.9 : 3.8,
      tgt.person ? { x: tgt.x, z: tgt.z } : undefined, hideBeam || !!this.cave, this.zone?.id === "library" && tgt.kind === "exit", glyph);
  }

  // ------------------------------------------------------------------ loop

  private onResize = () => { if (!this.disposed) this.syncSize(); };

  private syncSize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (w <= 0 || h <= 0 || (w === this.screenW && h === this.screenH)) return;
    if (!this.modes.owns("road")) this.speedFeel?.clearPose();
    this.renderer.setSize(w, h);
    this.rig.resize(w, h, w > h && h <= 520);
    this.screenW = w;
    this.screenH = h;
    this.talkCamera?.resize();
    if (this.talkTree) this.aimTree();
  }

  screenState() {
    const { width: bufferW, height: bufferH } = this.renderer.domElement;
    const { aspect, fov } = this.rig.cam;
    return { w: this.container.clientWidth, h: this.container.clientHeight, bufferW, bufferH, pixelRatio: this.renderer.getPixelRatio(), aspect, fov, follow: this.rig.followScale };
  }

  /** Resolution that follows the phone: every 2 s, slow frames (under about 45 a second) lower the pixel ratio a
   *  step, and 6 s of easy frames raise it again, between 1 and the quality's top. */
  private perf = { last: 0, acc: 0, n: 0, easy: 0 };
  private adaptResolution(now: number) {
    const own = this.cinematic?.ratio(); // (the realistic look goes by its own steps: real/pace.ts)
    if (own) { if (Math.abs(this.renderer.getPixelRatio() - own) > 0.01) this.renderer.setPixelRatio(own); return; }
    if (this.lookWaits) { this.perf.last = 0; return; } // (behind its waiting pictures the page is busy: slow frames there say nothing about how fast this device draws)
    const p = this.perf;
    if (p.last) { p.acc += Math.min(now - p.last, 100); p.n++; }
    p.last = now;
    if (p.acc < 2000) return;
    const avg = p.acc / p.n, q = useStore.getState().settings.quality;
    p.acc = 0; p.n = 0;
    const top = Math.min(window.devicePixelRatio, q === "high" ? 1.75 : 1), pr = this.renderer.getPixelRatio();
    if (avg > 22 && pr > 1) { this.renderer.setPixelRatio(Math.max(1, pr - 0.25)); p.easy = 0; }
    else if (avg < 17 && pr < top) { if ((p.easy += 2) >= 6) { this.renderer.setPixelRatio(Math.min(top, pr + 0.25)); p.easy = 0; } }
    else p.easy = 0;
  }

  private applyWalkingViewShift(w: number, h: number, talking: boolean) {
    if (this.stoneFraming !== undefined || this.caveWalkShotUntil) {
      this.rig.applyViewShift(w, h, 0, 0);
      return;
    }
    const stageShift = this.rig.mode === "stage" ? this.rig.stage?.shiftY : undefined;
    const walkingLens = this.rig.mode === "follow" || this.rig.mode === "interior";
    const uprightShift = this.rig.mode !== "talk" && h > w * 1.15 ? (this.rig.mode === "follow" ? 0.12 : 0.1) : 0;
    const corner = this.rig.mode === "interior" ? this.rig.cabinetCornerFrame() : 0;
    const shift = this.sidewaysPhone && walkingLens && !talking ? 0.1 : uprightShift - 0.13 * corner;
    let y = this.zone?.id === "library" && walkingLens ? 0 : h * (stageShift ?? -shift);
    if (this.rig.hasTaxiShot && isPhoneDevice()) {
      const stick = this.container.parentElement?.querySelector(".joy");
      y = this.rig.taxiTouchShift(w, h, stick?.getBoundingClientRect().top ?? h - 158);
    }
    this.rig.applyViewShift(w, h, 0, y);
    if (walkingLens && !talking && this.sceneStripTop !== undefined && this.player.root.visible && !this.flight) {
      this.rig.cam.updateMatrixWorld();
      const foot = this.tmpV.copy(this.player.root.position).project(this.rig.cam);
      const overlap = (1 - foot.y) * h / 2 + 8 - this.sceneStripTop;
      if (foot.z > -1 && foot.z < 1 && overlap > 0) this.rig.applyViewShift(w, h, 0, y + overlap);
    }
  }

  private readonly sunShadowAnchor = new SunShadowAnchor();
  private readonly snapSunShadow = !(import.meta.env.DEV && typeof window !== "undefined"
    && new URLSearchParams(window.location?.search ?? "").get("shadow") === "base");

  private updateViewLights() {
    const p = this.player.root.position;
    this.sun.position.set(p.x - 40, 70, p.z + 30);
    this.sun.target.position.set(p.x, 0, p.z);
    this.fx?.frame(p, !!this.zone.interior);
    // Styled rooms can change the light direction, so snap their final light too.
    if (this.snapSunShadow && this.renderer.shadowMap.enabled) this.sunShadowAnchor.snap(this.sun);
    this.sky.position.copy(this.rig.cam.position);
  }

  /** The "cinematic" trial style: in the town and in its rooms it draws the frame instead (real/cinematic.ts); else absent. */
  private cinematic?: Cinematic;
  /** It is still being made ready: pictures of the town cover it (real/veil.ts), nothing is drawn, no key counts. */
  private lookWaits = IS_CINEMATIC;
  /** The camera of the picture on the screen (name tags, clicks). */
  private get eyeCam() { return this.cinematic?.eye() ?? this.rig.cam; }
  /** Pictures of the town over everything until `until` is done (a minute at most). */
  private coverLook: (until: Promise<unknown>) => void = () => {};
  private stopLook?: () => void;
  private async startCinematic() {
    // Vite must see the build switch here to leave the trial imports out of a regular build.
    if (import.meta.env.PROD && import.meta.env.VITE_WORLD_STYLES !== "1") return;
    this.lookWaits = true;
    const controller = new AbortController(), { signal } = controller, originalHop = this.hop;
    // The player can still type after a small graphics card falls back to the usual look.
    const focus = (e: FocusEvent) => {
      if (this.typingInField(e) || (e.target as HTMLElement)?.tagName === "SELECT") this.keys.clear();
    };
    document.addEventListener("focusin", focus);
    const canvas = this.renderer.domElement, blocked = new WeakSet<object>();
    let warning: HTMLElement | undefined, lostTimer = 0, coverTimer = 0, current: import("./real/veil").Veil | undefined;
    const restored = () => { clearTimeout(lostTimer); warning?.remove(); warning = undefined; };
    const lost = () => {
      restored();
      lostTimer = window.setTimeout(() => {
        warning = document.createElement("div"); warning.className = "startup-error"; warning.setAttribute("role", "alert");
        const note = document.createElement("p"), retry = document.createElement("button");
        note.textContent = L("Nepavyko įkelti žaidimo"); retry.className = "btn"; retry.textContent = L("Bandyti dar kartą");
        retry.onclick = () => location.reload(); warning.append(note, retry); this.container.append(warning);
      }, 15000);
    };
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    if (this.renderer.getContext().isContextLost()) lost();
    const abandon = () => {
      clearTimeout(coverTimer); controller.abort(); this.cinematic = undefined; this.hop = originalHop;
      current?.dispose(); current = undefined; this.lookWaits = false; this.flightFilm?.dispose(); this.flightFilm = undefined;
      document.documentElement.classList.remove("real-look", "real-wait", "real-far");
      document.getElementById("real-veil-style")?.remove();
    };
    /** The simple town instead. Whoever plays is told why it looks like that (as soon as the first flight is over), or they'd take it for all there is. */
    const simple = (weak: boolean) => {
      abandon(); this.drawnCars = true; void this.awaitExterior().catch((e) => console.warn("cars of the town", e));
      const tell = () => {
        if (this.disposed) return;
        if (this.flight || this.transitioning || useStore.getState().conv.active) { setTimeout(tell, 1500); return; }
        useStore.getState().toast({ kind: "info", ms: 12000, title: weak ? L("Matai paprastesnį miestą") : L("Šį kartą matai paprastesnį miestą"),
          body: weak ? L("Šiam įrenginiui tikroviškas miestas per sunkus. Naujesniame kompiuteryje ar telefone pamatysi jį visą.") : L("Tikroviškas miestas nespėjo įsikelti. Atidaryk puslapį dar kartą, ir jis pasirodys.") });
      };
      setTimeout(tell, 2500);
    };
    let finish!: () => void;
    const started = new Promise<void>((ok) => { finish = ok; });
    const giveUp = () => { console.warn("cinematic startup timed out"); simple(false); finish(); }, limit = window.setTimeout(giveUp, 120000);
    let patience = () => clearTimeout(limit); // (what ends the watch)
    this.stopLook = () => {
      patience(); restored(); abandon(); finish();
      document.removeEventListener("focusin", focus);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
    };
    // A lost request can be repeated here. A broken module stays in this page's
    // module map, so let App's Retry open a fresh page for a syntax error.
    const loadVeil = () => import("./real/veil");
    const module = await Promise.race([loadVeil().catch((e) => {
      if (e instanceof SyntaxError) throw e;
      if (!signal.aborted) return loadVeil();
    }), started]).catch((e) => {
      if (e instanceof SyntaxError) throw e;
      console.warn("cinematic veil", e);
    });
    if (signal.aborted) return;
    patience(); if (!module) { simple(false); return; }
    patience = module.standstill(giveUp, 120000); // (two minutes in which nothing gets on, not two minutes in all: on a slow line the town takes its time)
    const files = `${import.meta.env.BASE_URL}real/`, begun = module.takeFilm(), film = this.flight ? begun ?? new module.FlightFilm(module.askFlight(files)) : undefined; if (!film) begun?.dispose(); this.flightFilm = film;
    const show = () => {
      clearTimeout(coverTimer); current?.dispose();
      this.lookWaits = true; this.keys.clear(); this.pointer.down = false;
      return current = new module.Veil(this.container, files, EDITION.town, !!this.flight, this.flightFilm);
    };
    const lift = (v: import("./real/veil").Veil) => {
      if (current !== v || !this.lookWaits) return;
      clearTimeout(coverTimer); this.lookWaits = false; v.lift();
    };
    this.coverLook = (until) => {
      if (signal.aborted) return;
      const v = show(); v.step(0.3);
      coverTimer = window.setTimeout(() => lift(v), 60000);
      void until.catch((e) => console.warn("cinematic recovery", e)).finally(() => lift(v));
    };
    const veil = show();
    // (the film begins once all is ready behind it. Nobody waits longer than half a minute for that: then it begins, and the rest is made meanwhile, as well as it goes)
    const enough = film ? window.setTimeout(() => { if (film.there) void film.begin(); }, 30000) : 0;
    const done = () => { clearTimeout(enough); patience(); lift(veil); };
    void import("./real/cinematic").then((m) => (veil.step(0.12), m.cinematic({
      boards: () => ({
        notice: this.town.noticeboard?.mesh.material.map, spots: AD_SPOTS,
        // TownAds attaches these named meshes directly to the game's scene once it loads.
        ad: (id) => this.ads && this.scene.children.find((o): o is AdBoard["mesh"] =>
          o instanceof THREE.Mesh && o.name === "ad:" + id),
        reducedMotion,
        reading: () => {
          const { panel, prompt, phoneCard, modeScreen } = useStore.getState().hud;
          if (this.rig.dragging || (this.rig.mode !== "follow" && this.rig.mode !== "interior") || this.modes.engaged || this.rides.riding ||
              phoneCard || modeScreen || this.transitioning || this.autoPath?.length || this.hop.air) return;
          if (panel === "noticeboard") return "noticeboard";
          if (panel === "ad") return this.ads?.prompt(this.player.root.position, this.heading, Infinity)?.id;
          if (!panel && prompt?.kind === "read") return prompt.adSpotId ?? "noticeboard";
        },
      }),
      signal, renderer: this.renderer, camera: () => this.rig.cam, player: () => this.player.root,
      old: () => [this.scene, ...[...this.zones.values()].map((z) => z.group)],
      truck: () => {
        const ads = this.ads, m = ads?.["truck"].mesh;
        return m?.visible ? { x: m.position.x, z: m.position.z, h: m.rotation.y, calling: !!ads?.["truckCall"] } : null;
      },
      outside: () => this.zone.id === "town" && !this.zone.interior && !this.flight && (!this.modes.active || this.modes.owns("surf") || this.modes.owns("taxi") || this.modes.owns("pool") || this.modes.owns("loteria") || this.modes.owns("photowalk") || this.modes.owns("cenote-tour") || this.modes.owns("friend-meeting") || (this.modes.owns("road") && !this.road?.["mode"]?.["run"])), pool: () => (this.modes.owns("pool") ? this.player.poolPose ?? null : null), drive: () => ({ rides: this.rides, ambient: this.ambient, taxi: this.taxi, road: this.road!, surfStart: this.surf?.marker, time: () => this.t }), bay: () => ({ rides: this.rides.list, ride: this.rides.riding, step: this.rides.step, swim: this.player.swim ?? 0, dive: this.diveK }), surf: () => (this.modes.owns("surf") ? this.surf?.scene ?? null : null), loteria: () => (this.modes.owns("loteria") ? (this.modes.get("loteria") as LoteriaMode).view : null),
      flight: () => this.flight ? this.flight.t : null,
      place: () => this.room && !this.flight && !this.rides.riding && (!this.modes.active || this.modes.owns("photowalk") || (this.modes.owns("barista") && !this.barista?.active) || (this.modes.owns("gym") && !this.gym.view()) || (this.modes.owns(READING_SEAT) && this.libraryChair === null)) ? this.zone.id : null,
      game: () => this.modes.owns("karaoke") ? { id: "karaoke", now: this.karaoke?.view() ?? null } : this.modes.owns("barista") ? { id: "barista", now: this.barista?.view() ?? null } : this.modes.owns("gym") || (!this.modes.active && this.room && this.zone.id === "gym") ? { id: "gym", now: this.gym.view() } : this.modes.owns(READING_SEAT) || (!this.modes.active && this.room && this.zone.id === "library") ? { id: "reading", now: this.libraryChair === null ? null : { chair: this.libraryChair } } : this.modes.owns("arcade") || (this.modes.owns("road") && useArcade.getState().playing === "road") ? { id: "arcade", now: this.arcade?.view() ?? null } : this.billiards.active || (!this.modes.active && this.room && this.zone.id === BILLIARDS_PLACE) ? { id: "billiards", now: this.billiards.view() } : null,
      tour: () => this.cenoteTour?.view ?? null, finder: () => this.quests.aim(), spots: () => this.quests.spots,
      cocos: () => {
        const show = this.cocosShow, order = this.session?.conv.s;
        return show?.root.parent ? { phase: show.phase, elapsed: show.elapsed, speechDuration: show["speechSeconds"],
          straw: order?.straw === true, large: order?.size === "large" } : null;
      },
      gift: () => { const g = this.keepsake.view(); return g ? { ...g, close: !!this.coconutCloseUntil } : null; },
      bench: () => EDITION.id === "es" && !!this.benchReturn,
      bound: () => this.autoPath?.length ? (this.autoTarget?.kind === "door" && this.autoTarget.id ? { id: this.autoTarget.id, sure: true } : null) : this.nextDoor ? { id: this.nextDoor, sure: false } : null,
      friend: () => this.zone.id === "town" ? this.meeting?.person() ?? null : null,
      strangers: (sight) => { this.streetWorld.sight = sight; return this.streetWorld.strangers; },
      call: () => { const s = this.session?.active ? this.session.sit : null; return !s || !isCall(s) ? null : { kind: s.mode === "video" ? "phone" as const : "call" as const, who: [s.npc, ...(s.npcs ?? [])].map((id) => ({ id, name: NPCS[id]?.name ?? "" })), voice: this.callVoice && this.t < this.callVoice.until ? this.callVoice.id : null }; },
      cave: () => this.zone.cave && this.wild && !this.flight ? { group: this.zone.group, heart: !!useStore.getState().progress.cave?.heart } : null,
      people: () => this.npcs, speaker: () => this.session?.active ? this.talkSpeaker?.id ?? null : null,
      block: (id, boxes, stands, plan) => { const z = this.getZone(id), it = z?.interior; if (!z || !it || blocked.has(it)) return; blocked.add(it); /* (what stands in the look's room is the look's own: its walls and its furniture instead of the game's, or one runs into tables nobody sees) */ if (plan) { const col = it.colliders; it.ledges = Ledges.restore([], []); /* (no old furniture, but keep moveInside for these walls) */ col.boxes = plan.boxes.map(([x0, z0, x1, z1, tag]) => ({ minX: +x0, minZ: +z0, maxX: +x1, maxZ: +z1, tag: tag as string | undefined })); col.circles = [...col.circles.filter((c) => "npc" in c || "extra" in c), ...plan.rounds.map(([x, z, r]) => ({ x, z, r }))]; } for (const n of it.npcs) if (stands?.[n.npc]) { [n.ax, n.az] = stands[n.npc]; const a = this.npcs.find((q) => q.id === n.npc && q.home.x === n.x && q.home.z === n.z); if (a) a.approach = new THREE.Vector3(n.ax, 0, n.az); } for (const [x0, z0, x1, z1] of boxes) it.colliders.addBox((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, "counter"); /* (finer than the game's own: more furniture, narrower ways between it) */ z.nav = new NavGrid(-it.w / 2 - 1, -it.d / 2 - 1, it.w / 2 + 1, it.d / 2 + 3, 0.2, it.colliders, 0.34); },
      follow: () => { if (this.rig.mode === "interior") { this.rig.mode = "follow"; this.rig.yaw = this.heading; this.rig.snap(); } },
      rigo: () => this.npcs.find((n) => n.id === "vinnie")?.ch, talking: () => !!this.session?.active && this.talkSpeaker?.id === "vinnie",
      woman: !!this.playerLook.female, gait: () => (this.gaitOn ? this.gait : null), rig: () => this.rig, still: () => this.pointer.down || !useStore.getState().settings.cameraFollow, free: () => this.talkLayout, guide: () => this.guidance.group,
      // (a lost graphics context, on phones whenever one has been in another app for a while: pictures of the town until it is all there again)
      away: (until) => {
        const c = this.cinematic;
        this.coverLook(until.then(async () => { if (!signal.aborted && c && this.zone.interior && c.room(this.zone.id)) await c.prepare(this.zone.id, true); }));
      },
    }))).then(async (c) => {
      if (signal.aborted) { c.dispose(); return; }
      this.cinematic = c; c.hop.land(this.hop.ground); this.hop = c.hop; c.roads(this.zones.get("town")!.nav, this.town.doors);
      veil.step(0.45);
      this.streetWorld.rehearse();
      await c.rehearse((k) => veil.step(0.45 + k * 0.25), film?.there);
      if (signal.aborted) return;
      const room = this.flight ? "airport" : this.zone.interior ? this.zone.id : null;
      const whole = room && c.room(room) && !this.disposed ? c.prepare(room, true) : null; if (!this.flight) await whole; // (the flight shows nothing of the airport: it is made meanwhile, and waited for where it ends)
      veil.step(1);
      if (signal.aborted) return;
      if (!film || !(await film.begin())) { this.flightFilm = undefined; return; }
      // The flight is a film: when it is over (or cut short) its last picture melts into the airport's hall.
      await whole; await film.over; if (signal.aborted) return;
      this.flightFilm = undefined; this.lookWaits = false; this.enterZone("airport", ARRIVAL, true);
      await new Promise<void>((ok) => { let n = 0; const next = () => (++n > 4 ? ok() : requestAnimationFrame(next)); requestAnimationFrame(next); }); if (!signal.aborted) veil.lift();
    }).catch((e) => { if (!signal.aborted) { console.warn("cinematic style", e); simple((e as { weak?: boolean } | undefined)?.weak === true); } }).finally(done);
    await Promise.race([veil.ready, started]);
  }

  private drawTown() {
    if (this.unseen) return;
    this.rides.water?.cameraFloor(this.rig.cam.position, this.t);
    const board = this.town.noticeboard;
    const follow = this.rig.mode === "follow" && !this.zone.interior;
    const eye = this.rig.cam.position, feet = this.player.root.position;
    if (board) board.mesh.visible = !follow || !boardBlocksView(board.bounds, eye, feet);
    this.town.boards.update(eye, feet, follow);
    // Keep the counter plaque out of Iván's wide conversation shot.
    const plaque = EDITION.id === "es" && this.zone.id === "museum" && this.rig.mode === "talk"
      && this.talkSpeaker?.id === "ben" && this.screenW > 900 && !this.sidewaysPhone
      ? this.zone.group.getObjectByName("museum-ticket-sign") : undefined;
    const hidePlaque = plaque?.visible;
    if (hidePlaque) plaque.visible = false;
    try { if (!this.lookWaits && ((this.quests.captureCamera && !this.cinematic?.eye()) || !this.cinematic?.draw())) this.renderer.render(this.scene, this.quests.captureCamera ?? this.rig.cam); }
    finally { if (hidePlaque) plaque.visible = true; }
    if (!this.wasHidden) this.rides.water?.presented();
    this.presentWorld("town");
    if (!this.zone.interior && this.firstExteriorAt === undefined) {
      this.firstExteriorAt = this.t;
      this.firstExteriorDraw?.();
      this.firstExteriorDraw = undefined;
    }
  }

  private warmRideMode() {
    if (this.rideModeWarmups >= 2 || this.rideModeWarmPending || !this.canWarmCrashShaders()) return;
    this.rideModeWarmPending = true;
    const load = this.rideModeWarmups++ === 0 ? loadSeaMode : loadRoadMode;
    // Leave the render and motion callbacks before evaluating the optional game module.
    const warm = () => {
      this.rideModeWarmPending = false;
      if (this.disposed) return;
      if (!this.canWarmCrashShaders()) { this.rideModeWarmups--; return; }
      void load().catch(() => { /* The entry retries when the learner boards. */ });
    };
    if (window.requestIdleCallback) window.requestIdleCallback(warm);
    else setTimeout(warm, 0);
  }

  private warmNearbyRoom(id: string, x: number, z: number) {
    if (typeof window === "undefined" || !window.requestIdleCallback) return;
    if (this.roomWarmup || this.zones.has(id) || id === CAVE_ZONE) return;
    this.roomWarmup = id;
    window.requestIdleCallback(() => {
      this.roomWarmup = undefined;
      if (this.disposed || this.transitioning || this.zone.id !== "town") return;
      const p = this.player.root.position;
      if (Math.hypot(p.x - x, p.z - z) > 10) return;
      const prefetch = () => prefetchSituations(SITUATIONS.filter((sit) => sit.location === id).map((sit) => sit.id));
      // (the realistic look has rooms of its own. The game's is built in the dark before them, not while one walks past its door: enterZone)
      if (this.cinematic?.room(id)) { if (INTERIOR_IDS.includes(id)) prefetch(); return; }
      const zone = this.getZone(id);
      if (!zone) return;
      prefetch();
      if (zone.interior?.wild) return;
      // The room has its own lights and no town fog. Warm that program variant before opening the door.
      const lighting = new THREE.Scene();
      lighting.add(this.hemi.clone(), this.sun.clone());
      const compile = () => {
        if (this.disposed || this.transitioning || this.zone.id !== "town") return;
        if (!this.cinematic?.room(id)) void this.renderer.compileAsync(zone.group, this.rig.cam, lighting).catch(() => {});
      };
      window.requestIdleCallback?.(compile);
    });
  }

  private canWarmCrashShaders() {
    return this.firstExteriorAt !== undefined && this.t - this.firstExteriorAt >= 1
      && this.zone.id === "town" && this.ledges?.ready && (this.carVisuals?.ready || !this.drawnCars)
      && !document.hidden && !this.transitioning && !this.session?.active && !this.modes.active
      && !this.keys.size && !this.joy.x && !this.joy.y && !this.pointer.down && !this.rides.riding
      && this.moveVel.lengthSq() < 0.01;
  }

  private stamped = 0;
  private loop = (time?: number) => {
    const look = this.cinematic; if (look && time && !look.due(time)) return; /* (evenly sixty a second, also on a screen that shows twice as many) */
    // On a computer the realistic look makes each picture one ahead: when its turn comes it only has to be shown, and one that took the page or the card a little longer is there all the same.
    const ahead = look?.ahead(!!time && AHEAD && !this.lookWaits && !this.unseen && !this.flight && !this.quests?.captureCamera) ?? false;
    if (!ahead || !look || !time) { this.picture(look, time); return; }
    look.show(); if (this.making) return; this.making = true; const asked = performance.now();
    if (!this.soon) { this.soon = new MessageChannel(); this.soon.port1.onmessage = () => this.make?.(); } this.make = () => { this.making = false; if (!this.disposed) this.picture(this.cinematic, time + look.beat(), performance.now() - asked); }; this.soon.port2.postMessage(0);
  };
  private making = false; private soon?: MessageChannel; private make?: () => void;
  /** One picture. `time`: when it is to be on the screen; `wait`: how long it took the page to come to it (ms). */
  private picture(look: typeof this.cinematic, time?: number, wait = time ? performance.now() - time : 0) {
    const began = performance.now(); PICTURE.t = look && time ? time : 0; PICTURE.wait = wait; try { this.runFrame(); } finally { PICTURE.t = 0; PICTURE.page = performance.now() - began; }
  }

  private runFrame() {
    if (this.disposed) return;
    this.rig?.restoreWalkingLens(); // (rig is absent in the frame-clock test double)
    this.syncSize();
    const w = this.screenW, h = this.screenH;
    if (!w || !h) return;
    this.adaptResolution(performance.now());
    // A clock that steps backward must not run the camera springs or frame timers in reverse.
    const ticked = this.clock.getDelta(), stamp = PICTURE.t, elapsed = Math.max(0, stamp && this.stamped ? (stamp - this.stamped) / 1000 : ticked); this.stamped = stamp;
    // Both sides of the water handoff present the same simulation instant.
    const dt = this.sea?.handingOff ? 0 : Math.min(0.05, elapsed);
    this.t += dt;
    this.pad?.tick(dt);
    if (this.seaReturnView) Object.assign(this.rig.cam, this.seaReturnView.live);
    if (this.frameFade.active) {
      this.frameFade.update(dt);
      this.transitioning = this.frameFade.active;
    }
    if (this.cinema?.active) {
      this.ads?.cancelReadingView();
      this.ads?.suspendTruck();
      this.cinema.project(this.renderer, w, h, this.wasHidden ? 0 : elapsed);
      if (this.cinema.active) {
        this.wasHidden = document.hidden;
        return;
      }
    }
    const st = useStore.getState();
    const talking = !!this.session?.active;
    const mode = this.modes.active;
    if (this.naturalView && !this.naturalView.update(st.conv, dt)) this.naturalView = undefined;
    this.reactions.observe(talking || st.conv.active);
    if (this.flight && this.rig.stage) {
      // the first visit's flight over the town: the camera along its path, and down to the airport at its end
      const seconds = this.cinematic?.arrival ?? FLIGHT_SECONDS;
      if (this.flightFilm?.on) this.flight.t = this.flightFilm.t;
      else if (!this.lookWaits) this.flight.t += dt;
      flightAt(THEME.flyover, this.flight.t / seconds, this.rig.stage.pos, this.rig.stage.look);
      if ((this.cinematic || this.flightFilm?.on) && this.flight.t > 10) document.documentElement.classList.add("real-far");
      if (this.flight.t >= seconds && !this.flightFilm?.on) this.endFlight();
    }
    const blocked = talking || !!this.coconutCloseUntil || !!st.hud.panel || !!this.cave?.readerBlocking || this.transitioning || !!this.caveLoading || !!this.flight
      || (this.modes.world ? radio.store.getState().open : this.modes.modal);
    this.greeting?.pause(blocked || document.hidden);
    const visibleDt = this.wasHidden || document.hidden || blocked || this.wasPlayerBlocked ? 0 : elapsed;
    this.wasPlayerBlocked = blocked;
    const support = this.updatePlayer(dt, blocked, this.transitioning && !this.frameFade.active && !talking && !st.hud.panel && !this.cave?.readerBlocking && !mode, visibleDt);
    this.rides.water?.learnerFace(this.player, this.t);
    if (!blocked) this.checkRoadEntry();

    const phoneState = this.phoneSnapshot();
    this.updatePhoneTasks(dt, phoneState);
    // Do not count the gap between animation frames across a tab visibility change.
    const visibleElapsed = this.wasHidden ? 0 : elapsed;
    this.phone.tick(visibleElapsed, this.phoneSnapshot());
    this.wasHidden = document.hidden;

    // (the open road and the open sea draw their own scenes, at the size syncSize has just applied)
    const roadDrawn = this.road?.render(this.renderer, w, h);
    if (roadDrawn || this.sea?.render(this.renderer, w, h)) {
      this.ads?.cancelReadingView();
      this.ads?.suspendTruck();
      this.streetLife.observe(this.streetSnapshot());
      this.presentWorld(roadDrawn ? "road" : "sea");
      this.sampleFps(true);
      return;
    }
    this.keepsake.tick();
    // (what one can drive: its people, the way back to its curb; at the wheel it is moved from updatePlayer)
    const riding = this.rides.riding;
    if (!riding) this.rides.update(dt, this.t, null);
    const motor = riding && this.rides.phase === "on" && !this.zone.interior && !this.modes.owns("road") ? riding.kind : null;
    const townCar = motor === "car" && this.zone.id === "town";
    const taxiDriver = townCar && this.modes.active?.townDrive === riding;
    const townDriver = townCar && (!this.modes.engaged || taxiDriver);
    const townFeedback = townDriver && !blocked && st.screen === "play" && st.settings.play === "town";
    if (townFeedback && this.speedFeel) this.speedFeel.sound();
    else {
      const released = this.speedFeel?.release();
      if (released || taxiDriver && !townFeedback) this.dust.clearRolling();
      if (!released && taxiDriver) audio.motor(null);
      else if (!townDriver && (!released || motor && mode?.id !== "taxi")) audio.motor(motor, this.rides.revs);
    }
    if (this.cocosShow?.root.parent && this.cocosShow.phase === "named" && this.talkNpc) {
      this.talkNpc.ch.watch = this.learnerAt;
      this.talkNpc.ch.steady = true;
    }
    this.cocosShow?.prepare(dt);
    this.updateNpcs(dt, talking, mode ?? undefined);
    const cocosPlayback = audio.getState() === "playing" ? audio.visualElapsed() : 0;
    this.cocosShow?.tick(dt, cocosPlayback > 0 ? cocosPlayback : undefined,
      audio.getState() === "loading" || audio.getState() === "blocked");
    this.updateCoconutCloseup();
    if (!this.zone.interior) {
      const driver = riding?.kind === "car" && this.rides.phase === "on" ? riding.m : undefined;
      const taxiHalfWidth = riding && riding === this.taxi?.car ? riding.m.spec.wide : undefined;
      this.ambient.update(dt, this.player.root.position, this.rig.cam.position, this.hop.y, this.hop.air, driver, !riding && !this.swimming && !this.aloft, taxiHalfWidth);
      if (this.trafficReplyAt !== undefined && this.t >= this.trafficReplyAt) {
        this.trafficReplyAt = undefined;
        if (driver && !blocked && this.ambient.nearbyTraffic(driver.x, driver.z, 20)) audio.sfx("hornReply");
      }
      this.rides.updateCrashes(dt);
      this.carVisuals?.update(dt);
    }
    this.town.update(this.t, dt, this.rig.cam.position);
    this.zone.interior?.update?.(this.t, dt);
    // (the grotto: its water, lights and sparks, and its stones calling)
    this.wild?.frame?.(this.t, dt, this.rig.cam, this.player.root.position, h * this.renderer.getPixelRatio());
    const caveAt = this.player.root.position;
    if (this.stoneFraming !== undefined && this.stoneFraming !== st.hud.glyph?.opening) this.releaseStoneFraming();
    if (this.caveWalkShotUntil && (this.t >= this.caveWalkShotUntil || blocked ||
      st.hud.caveStonePortrait && !st.hud.glyph || this.pointer.down && this.pointer.moved > 6)) this.releaseStoneFraming();
    this.cave?.update(dt, caveAt, this.rig.yaw, !this.ambienceAllowed() || this.transitioning);
    if (this.caveLure && !this.zone.interior) this.caveLure.userData.tick(this.t, this.player.root.position.x, this.player.root.position.z);
    this.modes.tick(dt, !this.zone.interior && !talking && !this.wild && !this.flight);
    this.guidance.visible = !talking && !mode && !this.flight && !this.cave?.readerBlocking
      && this.stoneFraming === undefined && !this.caveWalkShotUntil
      && (!this.quests.guiding || this.zone.id === CAVE_ZONE || this.autoTarget?.id === "photowalk" || !!this.autoTarget?.directions);
    this.guidance.group.visible = this.guidance.visible;
    this.guidance.update(dt, this.wild?.floor ?? (this.zone.interior ? undefined : floorY));
    // guidance path (throttled)
    this.pathT -= dt;
    if (this.pathT <= 0 && !talking && !mode) {
      this.pathT = 0.5;
      const route = this.routeVisualTarget();
      const tgt = route ?? (this.quests.guiding && this.zone.id !== CAVE_ZONE ? null : this.guidanceTarget());
      const p = this.player.root.position;
      if (tgt && Math.hypot(tgt.x - p.x, tgt.z - p.z) > 2.2) {
        this.guidance.setPath(route ? [[p.x, p.z], ...this.autoPath!] : this.zone.nav.path(p.x, p.z, tgt.x, tgt.z));
      }
      else this.guidance.setPath(null);
      this.showBeacon(tgt, !!route);
    }
    // camera: where the player is heading and how fast (it swings in behind them after a moment, camera.ts)
    const speed = Math.hypot(this.moveVel.x, this.moveVel.z);
    this.rig.libraryEntrance = this.libraryDoor && this.zone.id === "town" && !riding && !mode && !this.aloft
      ? this.libraryDoor : undefined;
    if (this.libraryChairGlow) {
      const index = st.hud.prompt?.librarySeat;
      const chair = index !== undefined && !blocked && !mode ? LIBRARY_CHAIRS[index] : undefined;
      this.rig.libraryChairFocus = chair;
      const glow = this.libraryChairGlow;
      this.libraryGlowFade = THREE.MathUtils.clamp(this.libraryGlowFade + (chair ? 1 : -1) * dt / 0.24, 0, 1);
      const pulse = this.libraryGlowMotion?.matches ? 1 : 1 + 0.14 * Math.sin(this.t * 2 * Math.PI / 2.4);
      glow.material.uniforms.strength.value = this.libraryGlowFade * pulse;
      glow.visible = this.libraryGlowFade > 0;
      if (chair) glow.position.set(
        THREE.MathUtils.lerp(chair.x, chair.approach.x, 0.34),
        0.025,
        THREE.MathUtils.lerp(chair.z, chair.approach.z, 0.34),
      );
    }
    // (at a wheel the camera stays behind the car, backing up too; on an upright phone heading out over the desert
    // road's crest it swings a little toward the bend beyond, so the crest frame has sand on both sides: road/entry.ts)
    const crestAim = riding && !mode && h > w * 1.15 ? this.road?.crestAim ?? 0 : 0;
    this.crestAim = riding ? this.crestAim + (crestAim - this.crestAim) * Math.min(1, dt * 6) : 0;
    this.rig.motion.dir = riding ? this.rideCourse + this.crestAim : mode ? this.heading : speed > 0.3 ? Math.atan2(this.moveVel.x, this.moveVel.z) : this.heading;
    this.rig.motion.speed = speed;
    // (where they will be in a moment, walking on as now, out of the walls: the camera makes room before it is needed)
    this.rig.motion.next.copy(this.player.root.position).addScaledVector(this.moveVel, 0.3).setY(0);
    if (speed > 0.3) this.zone.colliders.resolve(this.rig.motion.next, 0.38, !this.zone.interior, !!this.road?.inStrip);
    this.rig.dragging = this.pointer.down && this.pointer.moved > 6;
    this.rig.hold = this.hop.air && !this.zone.interior;
    // (up with a jump by half its height: the second jump's top stays in the picture)
    this.rig.target.lerp(this.tmpV.copy(this.player.root.position).setY(this.player.root.position.y + this.hop.lift * 0.5), Math.min(1, dt * 10));
    if (mode?.camera && this.modes.active === mode) this.rig.mode = mode.camera;
    const roadAtCrest = !blocked && !mode && riding?.kind === "car" && this.rides.phase === "on" && this.road?.shouldStart(riding);
    // The live camera still has the last draw if the lazy feedback controller missed that frame.
    if (roadAtCrest && !this.speedFeel?.hasTownPose(w, h)) this.roadTownView = this.rig.cam.clone();
    const actorTalk = talking && !!this.talkNpc && this.rig.mode === "talk";
    const readingCabinet = mode?.id === "arcade";
    const touchFollow = PHONE_DRIVE_CAMERA && !blocked && !this.modes.engaged && !!riding && this.rides.phase === "on"
      && this.phoneDriveTouch?.ride === riding && this.phoneDriveTouch.phase !== "pressed";
    const walker = this.player.root.position;
    this.rig.gateway = this.zone.id === "town" && !blocked && !mode && !riding && !this.swimming
      ? RUINS_GATEWAY : undefined;
    const ruinsGround = !blocked && !mode && !riding && this.ruinsUnderfoot(walker.x, walker.z);
    const ruins = THEME.ruins;
    const topZ = (ruins?.z ?? 0) + RUINS.stairs.top;
    const summit = ruins && (ruinsGround === "landing" || (ruinsGround === "stairs" && walker.z < topZ + 2.2))
      && st.settings.cameraFollow && !reducedMotion();
    if (summit) {
      this.rig.summit ??= { x: ruins.x, topZ, height: RUINS.stairs.rise, onLanding: false, wide: false };
      this.rig.summit.onLanding = ruinsGround === "landing" && walker.y >= RUINS.stairs.rise - 0.05;
      this.rig.summit.wide = richFx();
    } else this.rig.summit = undefined;
    if (actorTalk) this.talkCamera?.update(dt);
    else if (!readingCabinet) this.rig.update(dt, this.heading, speed > 0.7, true, (st.settings.cameraFollow || !!riding) && !this.pointer.down,
      w <= 600 && w < h && !blocked && !riding && !this.swimming && !this.zone.interior && !this.cave && !this.aloft && !this.modes.engaged, touchFollow);
    // The snorkel rig sees the same bay below its surface without putting the character in free-swim state.
    const tourSurface = this.cenoteTour?.surface;
    if (tourSurface != null) {
      this.undersea.update(dt, this.t, true, this.rig.cam.position, 0, tourSurface);
    } else {
      const cp = this.rig.cam.position, pp1 = this.player.root.position, sur = this.zone.interior ? null : waterY(pp1.x, pp1.z, this.t);
      const under = sur !== null && this.diveK > 0.2 && cp.y < sur - 0.1;
      if (this.swimming || this.undersea.on) this.undersea.update(dt, this.t, under, this.tmpV.set(pp1.x + Math.sin(this.heading) * 0.4, pp1.y + 1.2, pp1.z + Math.cos(this.heading) * 0.4), speed / SWIM.speed);
    }
    this.underWater(this.undersea.on);
    const sideways = this.sidewaysPhone;
    // Walking, tree and mode lenses ease through the rig. Actor talk owns its validated lens. At a car's wheel in town
    // the speed feel (rides/speedFeel.ts) presents the eased lens.
    let followFov = this.rig.cam.fov;
    if (!actorTalk && !readingCabinet) {
      const { cam } = this.rig, follow = this.rig.mode === "follow", car = riding?.kind === "car";
      const shotFov = this.rig.stoneFov;
      const fov = shotFov ?? (this.rig.fovFor(w, h, follow && !car && this.vel.lengthSq() > 30)
        + (follow && !car ? this.rideFov : 0));
      followFov = fov;
      const base = this.speedFeel?.baseFov ?? cam.fov, d = fov - base;
      const lens = shotFov !== undefined || this.rig.hasTaxiShot || Math.abs(d) < 0.05
        ? fov : base + d * Math.min(1, dt * (this.rig.mode === "talk" ? 4.5 : 3));
      const presented = (townFeedback && (taxiDriver
        ? this.speedFeel?.presentTaxi(lens, dt, follow && st.settings.quality === "high" && richFx())
        : this.speedFeel?.presentTown(lens, dt, this.t, follow))) || lens;
      if (presented !== cam.fov) {
        cam.fov = presented;
        cam.updateProjectionMatrix();
      }
    }
    // people and cars far down the street, a few pixels tall in the haze, are left out of the walking view (it is wider
    // than it was: this keeps its draw calls as they were)
    this.farCull();
    // Preserve the tree and mode offsets, and the lower walking composition on phones.
    const waitingForRack = mode === this.billiards && useArcade.getState().handoff === "waiting";
    let cabinetRackReady = false;
    if (!actorTalk && !readingCabinet) {
      if (talking && this.talkTree) {
        const wide = w > 900 && !sideways;
        // Match the conversation's visible picture area, including scenes-off 3D conversations.
        const pictureHeight = talkPictureHeight(h);
        this.rig.applyViewShift(w, h, sideways ? w * 0.375 : wide ? Math.min(w * 0.22, 380) : 0,
          wide || sideways ? 0 : (h - pictureHeight) / 2);
      } else if (mode === this.billiards) {
        const overlay = document.querySelector(".billiards");
        const pad = overlay?.querySelector(".bl-table-pad");
        const fitted = this.billiards.frameView(w, h, pad?.getBoundingClientRect());
        // React can mount the controls after the camera moves. Keep the cabinet up until the
        // question is visible and the rail box has been projected into the actual input area.
        cabinetRackReady = waitingForRack && fitted && !!overlay?.querySelector(".bl-panel > :is(.bl-speech, .bl-choices)");
      } else if (this.barista && mode === this.barista) {
        const bottom = document.querySelector(".barista-bottom, .barista-result .mode-score-card")?.getBoundingClientRect().top;
        this.barista.frameView(w, h, bottom ?? h, document.querySelector<HTMLElement>(".barista-cue"),
          document.querySelector<HTMLElement>(".barista-landing"), document.querySelector<HTMLElement>(".barista-drag"),
          document.querySelector(".barista-tray")?.getBoundingClientRect().top);
      } else if (mode === this.karaoke && this.karaoke?.performing) {
        this.karaoke.frameView(w, h, document.querySelector(".karaoke-stage-head")?.getBoundingClientRect().bottom,
          document.querySelector(".karaoke-reader")?.getBoundingClientRect().left);
      } else if (mode?.frameStage) {
        mode.frameStage(w, h);
      } else {
        // Place the wider greeting shot between the dialogue and the touch controls.
        this.applyWalkingViewShift(w, h, talking);
      }
    }
    this.rig.presentFollowHandoff(dt, walker, w, h, followFov);
    if (this.ads) {
      const stick = this.inputStick();
      const walkingLens = this.rig.mode === "follow" || this.rig.mode === "interior";
      const room = this.zone.interior;
      const shot = this.ads.readingView({ dt, zone: this.zone.id, width: w, height: h, phone: isPhoneDevice(),
        player: walker, heading: this.heading, scenery: this.zone.group, reduced: reducedMotion(),
        moving: speed > 0.10 || !!this.autoPath?.length || !!stick.x || !!stick.y || this.rig.dragging ||
          [...this.keys].some((key) => MOVE_KEY.test(key)),
        allowed: walkingLens && !riding && !talking && !st.conv.active && !this.modes.engaged && !st.hud.modeScreen &&
          !st.hud.phoneCard && (!st.hud.panel || st.hud.panel === "ad") && !this.swimming && !this.rides.water?.returning &&
          !this.hop.air && !this.aloft && !this.flight && !this.transitioning && !this.cave?.readerBlocking &&
          !this.cenoteTour?.active && !this.seaReturnView && !document.hidden && !radio.store.getState().open,
        inside: (eye) => room ? Math.abs(eye.x) >= room.w / 2 || Math.abs(eye.z) >= room.d / 2 : !!this.rig.space?.inside(eye) });
      if (shot) this.rig.presentReadingView(shot.camera, shot.weight, w, h);
    }
    if (this.pepeDiscovery?.waiting || this.pepeVoice) this.updatePepeDiscovery(dt, ruinsGround === "lawn");
    // Walking clears the player's sightline. The pool stage also clears the nearby selva from the edge of the frame.
    const pp0 = this.player.root.position;
    this.chest.set(pp0.x, (ruinsGround ? pp0.y : 0) + 1.35, pp0.z);
    const stageClearance = this.rig.mode === "stage" && this.modes.owns("pool") ? 5.5 : 0;
    this.fader.update(dt, this.rig.cam.position, this.chest, this.rig.mode === "follow" && !this.zone.interior, stageClearance);
    // and what is too thin for either (a lamp post right in the way) is see-through along the line to the player
    CUT.a.value.copy(this.rig.cam.position);
    CUT.b.value.copy(this.chest);
    CUT.r.value = this.rig.mode === "follow" && !this.zone.interior ? 0.55 : 0;
    this.applySeaReturnView(dt, w, h);
    this.quests.observe(this.eyeCam, w, h);
    // Street subjects use the camera and lens that will draw this frame.
    this.streetLife.tick(dt, this.streetSnapshot(), visibleElapsed);
    if (this.ads) {
      const observable = !blocked && !st.conv.active && !this.modes.engaged && !st.hud.modeScreen &&
        !st.hud.phoneCard && !this.cenoteTour?.active && !document.hidden && !radio.store.getState().open;
      this.ads.update({ dt, position: this.player.root.position, zone: this.zone.id, camera: this.eyeCam,
        observable, inSight: this.adSight, truckAllowed: observable && this.zone.id === "town" && !this.swimming &&
          this.rideTimer === undefined && (!this.rides.riding || this.rides.phase === "on") });
    }
    this.updateViewLights();
    // an illustrated scene covers the view during the conversation: save the phone's battery
    const covered = this.covered = talking && picturesOn(st.settings) && !!sceneDuringLine(st.conv.sitId, st.conv.hostId, st.conv.lineKey);
    this.rides.updateParkingKeys(this.t, !this.zone.interior && !talking && !this.flight && !this.modes.active && !this.transitioning, support);
    if (!covered || this.firstExteriorDraw) {
      this.road?.stage(this.renderer);
      if (roadAtCrest) {
        const started = this.modes.start("road");
        this.roadTownView = undefined;
        if (started) this.rides.transferWater();
        if (started && this.road?.render(this.renderer, w, h)) {
          this.presentWorld("road");
          this.sampleFps(true);
          return;
        }
      }
      if (!blocked && !mode && riding?.kind === "boat" && this.rides.phase === "on" && this.sea?.shouldStart(riding)) {
        if (import.meta.env.DEV) {
          this.rig.cam.updateMatrixWorld(true);
          this.seaDeparture = crossingPose(this.rig.cam, riding.mesh, this.player.root, this.t);
        }
        if (this.modes.start("sea")) {
          this.savePlace();
          this.sea.render(this.renderer, w, h);
          this.presentWorld("sea");
          this.sampleFps(true);
          return;
        }
      }
      const probes = this.crashShaderProbes && this.canWarmCrashShaders() ? this.crashShaderProbes : undefined;
      if (probes) {
        // Submit the shaders once with the town's actual framebuffer and lighting. The probes sit behind the near plane.
        const cam = this.rig.cam;
        probes.position.set(0, 0, 2).applyQuaternion(cam.quaternion).add(cam.position);
        this.scene.add(probes);
      }
      // Leave the last room frame on screen until the fitted rack can replace it.
      if (!waitingForRack || cabinetRackReady) this.drawTown();
      if (cabinetRackReady) useArcade.setState({ handoff: richFx() ? "fitted" : null });
      if (townFeedback) this.speedFeel?.rememberTownPose(w, h);
      this.quests.capture(this.renderer.domElement);
      if (probes) {
        probes.removeFromParent();
        this.rides.finishCrashShaderWarmup();
        this.crashShaderProbes = undefined;
        this.crashShadersReady = true;
      } else this.sampleFps(false);
      if (this.crashShadersReady || IS_CINEMATIC) this.warmRideMode();
      if (!IS_CINEMATIC && !this.crashShadersScheduled && this.canWarmCrashShaders()) {
        this.crashShadersScheduled = true;
        const warm = () => {
          if (this.disposed) return;
          if (!this.canWarmCrashShaders()) {
            this.crashShadersScheduled = false;
            return;
          }
          // Some parked vehicles have never been visible in the starting view.
          void this.renderer.compileAsync(this.rides.group, this.rig.cam, this.scene).then(() => {
            if (!this.disposed) return this.rides.compileCrashShaders(this.renderer, this.scene);
          }).then((group) => {
            if (!this.disposed && group) this.crashShaderProbes = group;
          }).catch((error) => { if (!this.disposed) console.warn("Crash shader warmup unavailable", error); });
        };
        if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 750 });
        else setTimeout(warm, 0);
      }
      this.updateTags();
    }
    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 0.12;
      this.updateHud();
      // The town's sounds where the player stands (audio.ambience), only while the town is visible and no
      // conversation or panel is open: gulls, birds and the surf by the sea, a murmur where people gather, a cup in a
      // café, the harbour's bell by the pier, a few far-off notes on the square.
      const px = this.player.root.position.x, pz = this.player.root.position.z, sea = THREE.MathUtils.clamp(1 - (pz - SEA_Z) / 70, 0, 1);
      const out = !this.zone.interior, { tropical, marketOutdoors } = TOWN_SOUNDS;
      const inPark = px > PARK.x1 - 6 && px < PARK.x2 + 6 && pz > PARK.z1 - 6 && pz < PARK.z2 + 6;
      const onSquare = px > SQUARE.x1 - 4 && px < SQUARE.x2 + 4 && pz > SQUARE.z1 - 4 && pz < SQUARE.z2 + 4;
      const cafe = this.zone.interior && ["sunny-cup", "trattoria", "the-pier"].includes(this.zone.id);
      const near = (loc: string, reach?: number) => { const d = this.town.doors.find((door) => door.loc === loc); return d ? nearLevel(Math.hypot(px - d.outX, pz - d.outZ), reach) : 0; };
      // people's murmur: in the market and the cafés; outdoors on the square, and around a market hall's door
      const market = !out ? (this.zone.id === "market" ? 0.75 : cafe ? 0.45 : 0) : Math.max(onSquare ? 0.3 : 0, marketOutdoors ? near("market") : 0);
      audio.ambience(this.ambienceAllowed(), {
        sea, surf: out ? surfLevel(pz - SHORE.top) : 0,
        surfLift: this.ruinsUnderfoot(px, pz) === "landing" && this.player.root.position.y >= RUINS.stairs.rise - 0.05 && richFx(),
        gulls: out && sea > 0.4, birds: out ? (inPark ? 1 : 0.35 * (1 - sea)) : 0, cafe,
        market, harbor: out ? near("the-pier", 34) * sea : 0, plaza: out && onSquare ? 1 : 0, tropical, cave: !!this.wild,
      });
      // the edition's own town sounds (theme.ts: Puerto Colibrí's church bell, street vendors and trucks; none in
      // Maple Harbor): how near the church, the square and the streets of houses are
      // near one of the grotto's ways in (cave/grounds.ts), its own quiet is heard: drips, a breath of air, two notes
      if (out) {
        let nearWay = 0;
        for (const w of caveWays()) nearWay = Math.max(nearWay, 1 - Math.hypot(w.x - px, w.z - pz) / 14);
        if (nearWay > 0.04) audio.cave(this.ambienceAllowed(), { level: nearWay * 0.85 }); else audio.stopCave();
      }
      const sn = THEME.sounds;
      if (sn) audio.townSounds(out && this.ambienceAllowed(), {
        bell: out ? THREE.MathUtils.clamp(1 - Math.hypot(px - sn.bell[0], pz - sn.bell[1]) / 150, 0, 1) : 0,
        vendors: out ? THREE.MathUtils.clamp(1 - Math.hypot(px - sn.vendors[0], pz - sn.vendors[1]) / 50, 0, 1) : 0,
        homes: out ? THREE.MathUtils.clamp((pz - sn.homesZ) / 12, 0, 1) : 0,
      });
    }
    // "walking" for the HUD (the task card folds away while you walk): after 0.4 s on the move, until
    // 1.2 s standing still
    if (this.vel.lengthSq() > 1) { this.moveT += dt; this.stillT = 0; } else { this.stillT += dt; this.moveT = 0; }
    const walking = st.hud.walking ? this.stillT < 1.2 : this.moveT > 0.4;
    if (walking !== st.hud.walking) st.setHud({ walking });
  }

  /** An illustrated scene covers the town (a conversation in pictures). */
  private covered = false;

  /** The keys or the stick, for a ride of the town's or a mini-game's (kit modes get them as they are). */
  private driveInput(blocked: boolean, stick = this.inputStick(true)) {
    let x = 0, y = 0;
    const brake = this.braking;
    if (!blocked) {
      if (this.keys.has("arrowup") || this.keys.has("w")) y += 1;
      if (this.keys.has("arrowdown") || this.keys.has("s")) y -= 1;
      if (this.keys.has("arrowleft") || this.keys.has("a")) x -= 1;
      if (this.keys.has("arrowright") || this.keys.has("d")) x += 1;
      if (stick !== this.joy) {
        x = stick.x;
        y = brake ? 0 : this.pad?.input?.throttle || stick.y;
      } else if (stick.x || stick.y) { x = stick.x; y = stick.y; }
    }
    return { x, y, brake };
  }

  private canPhoneDrive() {
    return this.zone.id === "town" && this.rides.phase === "on" && !this.modes.engaged && !this.transitioning;
  }

  private updatePhoneDriveTouch(ride: Ride, blocked: boolean): Controls["phoneTouch"] {
    const touch = this.phoneDriveTouch;
    if (!touch) return;
    const pad = this.pad?.input;
    if (touch.ride !== ride || blocked || !this.canPhoneDrive() || this.keys.size || this.rideGoal
        || (pad && (pad.x || pad.y || pad.throttle || pad.brake))) {
      this.phoneDriveTouch = null;
      return;
    }
    if (touch.phase === "pressed" && Math.hypot(this.joy.x, this.joy.y) >= DRIVE_STICK_DEADZONE) touch.phase = "held";
    return touch.phase === "pressed" ? undefined : touch.phase;
  }

  /** At a car's wheel or a boat's helm in the town: the keys or the stick drive it (rides/drive.ts); at the helm on a
   *  phone the stick points the way (point and go); a tap on the ground or the water drives there (`rideGoal`). */
  private townRideControls(dt: number, blocked: boolean): Controls | null {
    const r = this.rides.riding!, m = r.m;
    const source = this.inputStick(true), fromPad = source !== this.joy;
    const stick = !blocked && (fromPad || !!(source.x || source.y));
    const trigger = fromPad && !!this.pad?.input?.throttle;
    const { x, y, brake } = this.driveInput(blocked, source);
    const phoneTouch = this.updatePhoneDriveTouch(r, blocked);
    let hands = controlsFrom(x, y, brake);
    if (PHONE_DRIVE_STEER && phoneTouch === "held" && r.kind === "car" && hands.steer) hands.steer = phoneCarSteer(x);
    if (r.kind === "boat") {
      const point = stick && !trigger;
      const angle = PHONE_DRIVE_STEER && phoneTouch === "held" ? phoneHelmAngle(x, y) : undefined;
      const aim = this.helmSteer.update(point ? x : 0, point ? y : 0, true, this.rig.yaw, this.rig.manualTurn, dt, angle);
      if (aim.dir !== null && !brake) hands = pointAndGo(m.heading, aim.dir, aim.mag, m.speed);
    }
    if (fromPad && (r.kind === "car" || trigger)) hands.throttle = y;
    this.rig.manualTurn = 0;
    if (this.keys.size || stick || brake || this.rides.phase !== "on") this.rideGoal = null;
    const goal = blocked ? null : this.rideGoal;
    if (goal) {
      const dx = goal.x - m.x, dz = goal.z - m.z;
      const d = Math.hypot(dx, dz), want = Math.atan2(dx, dz), off = angleDiff(want, m.heading);
      const closing = d > 0 ? Math.max(0, (dx * m.vx + dz * m.vz) / d) : 0;
      goal.age += dt;
      goal.stopping ||= d <= 3;
      // a car whose goal lies behind it, standing (a tap behind a parked car), first backs up with the wheel the other
      // way, so its nose comes round, then goes forwards: a turn in three, not a pivot into the kerb
      if (r.kind === "car" && !goal.stopping && goal.back <= 0 && goal.tries === 0 && Math.abs(off) > 2.2 && Math.abs(m.speed) < 1.5) { goal.back = 1.6; goal.turn = true; goal.tries = 1; }
      const braking = goal.stopping || d <= 2 + closing * closing / (2 * m.spec.brake);
      if (goal.back > 0 && !braking) {
        // (the turn in three ends as soon as the nose is round; backing out of a tight spot goes on for its time)
        goal.back = goal.turn && Math.abs(off) < 1.2 ? 0 : goal.back - dt;
        hands = { throttle: -0.7, steer: off > 0 ? 1 : -1, brake: false };
      } else hands = braking ? controlsFrom(0, 0, true)
        : pointAndGo(m.heading, want, 0.55 + 0.45 * smoothstep(3, 20, d), m.speed, false);
    }
    if (phoneTouch) hands.phoneTouch = phoneTouch;
    return blocked ? null : hands;
  }

  /** After a frame of driving to a tapped spot: how it went (stuck, backing out, there). */
  private followRideGoal(goal: NonNullable<Game["rideGoal"]>, r: Ride, dt: number, x0: number, z0: number, heading0: number) {
    const m = r.m;
    const pace = Math.hypot(m.x - x0, m.z - z0) / Math.max(dt, 1e-4);
    const turning = Math.abs(angleDiff(m.heading, heading0)) > 0.18 * dt;
    goal.still = !goal.stopping && pace < 0.5 && !turning ? goal.still + dt : 0;
    // (wedged going forwards: back up a little with the wheel the other way and try again, three times at most)
    if (goal.still >= 0.8 && goal.back <= 0 && goal.tries < 3 && r.kind === "car") { goal.back = 1.2; goal.turn = false; goal.tries++; goal.still = 0; }
    // (someone standing in its way, the owners who have just handed it over: it waits a moment before giving up)
    if ((goal.stopping && m.pace < 0.05) || goal.still >= 2 || goal.age > 30) this.rideGoal = null;
  }

  /** At a car's wheel or a boat's helm (the town's, or a mini-game's through the kit's `drive`), the player sits in it. */
  private updateRide(dt: number, controls: Controls | null, townDriver = false) {
    const r = this.rides.riding!, m = r.m;
    this.rides.update(dt, this.t, controls);
    // (getting out ends the ride inside update: the player is on foot again, leftRide has set them down)
    if (this.rides.riding !== r) {
      if (this.rides.water?.returning) this.splashes.update(dt, this.t, null, 0);
      return;
    }
    const on = this.rides.phase === "on", v = on ? m.speed : 0, pace = on ? m.pace : 0, car = r.kind === "car";
    const wet = car && !!this.rides.water?.owns(r);
    // (in the water the speed feel winds down)
    if (car && on && townDriver && controls) {
      this.speedFeel?.stepTown(dt, wet ? 0 : pace, this.modes.owns("taxi") ? m.spec.max : CAR.max);
    }
    const portraitHelm = on && !car && useStore.getState().hud.showTouch && this.container.clientHeight > this.container.clientWidth * 1.15;
    this.rig.portraitHelm = portraitHelm;
    this.heading = on ? m.heading : this.player.root.rotation.y;
    this.vel.set(on ? m.vx : 0, 0, on ? m.vz : 0);
    this.moveVel.lerp(this.vel, Math.min(1, dt * 15));
    this.lastSpeed = pace;
    // the camera looks along the way it is going: in a slide that is not where it points, and the car is seen side on
    {
      const want = on && pace > 2.5 && v > 0 && Math.abs(m.slip) > 1 ? Math.atan2(m.vx, m.vz) : this.heading;
      const d = Math.atan2(Math.sin(want - this.rideCourse), Math.cos(want - this.rideCourse));
      const assisted = PHONE_DRIVE_CAMERA && controls?.phoneTouch && on && !this.pointer.down && this.rig.clearAutomaticFollow;
      const course = assisted ? 1 - Math.exp(-PHONE_CAMERA_COURSE_RATE * dt)
        : Math.min(1, dt * (portraitHelm ? 4 : Math.abs(d) > 2 ? 30 : 7));
      this.rideCourse += d * course;
    }
    // At the helm the camera drops back a little and the lens widens, more for the kick.
    if (!car) {
      const k = on ? Math.max(0, Math.min(1.2, (pace - m.spec.town * 0.8) / (m.spec.max - m.spec.town * 0.8))) : 0, kick = on && m.boost > 0 ? 1 : 0;
      const back = k * 0.1 + kick * 0.05;
      // (the wheel's own zoom stays the player's: only what was added is taken off again)
      const base = this.rig.dist / (1 + this.rideBack);
      this.rideBack += (back - this.rideBack) * Math.min(1, dt * 2.2);
      this.rig.dist = base * (1 + this.rideBack);
      this.rideFov += (k * 6 + kick * 5 - this.rideFov) * Math.min(1, dt * 3);
    }
    // the sounds of it: the tires in a slide (or the hull's rush), the air at speed, a rush at the kick
    {
      const slide = on ? Math.min(1, Math.max(0, (Math.abs(m.slip) - 1.2) / 4.5)) : 0;
      audio.rush("squeal", car && !wet && slide > 0 && pace > 2.5 && this.rides.asphalt.has(m.x, m.z) ? 0.35 + 0.65 * slide : 0, Math.min(1, pace / 14));
      if (!car || this.modes.engaged && !townDriver) audio.rush("wind", on ? Math.max(0, (pace - 6) / (m.spec.max - 3)) * (car ? 1 : 0.8) + (!car ? slide * 0.5 : 0) : 0, Math.min(1, pace / 16));
      if (on && m.boost > 0 && !this.kicked) { this.kicked = true; audio.kickRush(); }
      if (!on || m.boost <= 0) this.kicked = false;
    }
    {
      const fast = on && pace > (car ? CAR_DRIFT.from : BOAT_DRIFT.from);
      const hud = useStore.getState();
      if (hud.hud.fast !== fast) hud.setHud({ fast });
    }
    this.player.moveSpeed = 0;
    this.player.update(dt);
    if (on) steeringHands(this.player, r.mesh, r.kind, r.m.steer);
    this.bumpT -= dt;
    if (m.bump > 0.3 && this.bumpT <= 0) { audio.bump(m.bump); this.bumpT = 0.45; }
    // A boat's wake at the hull, and dust behind a car's wheels on loose ground or in a skid.
    if (r.kind === "boat" && on) this.splashes.boatRing(dt, this.t, m);
    else this.splashes.update(dt, this.t, null, 0);
    const reduced = car && !!this.speedFeelLoader?.reducedMotion;
    if (wet) this.braked = false;
    else if (car && on) {
      const braking = !!controls && !m.drift && (controls.brake || controls.throttle < -0.35) && v > 0;
      if (braking && !this.braked && pace > 8.5) audio.skid(Math.min(1, pace / 15));
      this.braked = braking;
      this.dustT -= dt;
      const sliding = m.sliding && pace > 3, rolling = !sliding && !(braking && pace > 5);
      const high = useStore.getState().settings.quality === "high";
      const rollingAllowed = !reduced && (townDriver || this.modes.engaged);
      if (this.dustT <= 0 && (sliding || high && (!rolling || rollingAllowed && pace > 3 && !this.rides.asphalt.has(m.x, m.z)))) {
        this.dustT = sliding ? 0.05 : 0.11;
        const s = Math.sign(v) || 1, cx = pace > 0.5 ? -m.vx / pace : -m.fx * s, cz = pace > 0.5 ? -m.vz / pace : -m.fz * s;
        const fx = m.fx, fz = m.fz;
        for (let wheel = 0; wheel < (high ? 2 : 1); wheel++) {
          const side = wheel === 0 && (high || Math.random() < 0.5) ? -0.8 : 0.8;
          this.dust.puff(m.x - fx * 1.4 * s + fz * side, m.z - fz * 1.4 * s - fx * side, cx, cz, (sliding ? 1.25 : 0.8) + pace / 15, rolling);
        }
      }
    }
    this.dust.update(dt, reduced);
    // (the pigeons on the square take off before a car as before anyone running)
    if (r.kind === "car" && !this.zone.interior) this.pigeons.update(dt, this.player.root.position, Math.abs(v));
    coach.stroll(dt, true);
  }

  private updateModePose(dt: number, heading: number) {
    this.heading = heading;
    this.vel.set(0, 0, 0); this.moveVel.set(0, 0, 0);
    this.lastSpeed = 0;
    this.player.update(dt);
    const { x, z } = this.player.root.position;
    const at = this.modes.active?.id === "pool" ? { x, y: HOTEL_POOL.water, z } : null;
    this.splashes.update(dt, this.t, at, at ? Math.min(1, (this.player.moveSpeed ?? 0) / WALK) : 0);
    this.dust.update(dt);
  }

  private prepareMode() {
    this.leaveBench();
    if (this.modes.owns("gym")) for (const key of this.keys) this.gymHeldKeys.add(key);
    this.pad?.cancel();
    this.ambient.cancelGreeting();
    this.greeting?.release(0);
    this.keepsake.clear();
    this.endRide();
    this.stopAutoWalk();
    this.steer.reset(); this.gaitOn = false; this.stepOut = 0; this.jogT = 0;
    this.vel.set(0, 0, 0); this.moveVel.set(0, 0, 0);
    this.hop.land(0); this.applyHop();
    this.surface(true);
    this.player.bank = 0;
    this.keys.clear();
    this.nearest = null;
    this.guidance.setPath(null);
  }

  private resetFootInput() {
    this.wet = this.brake = this.pointer.down = false;
    this.rideGoal = null;
    this.wading.depth = 0;
    this.setJoystick(0, 0);
  }

  private placeOnFoot(x: number, z: number, rot: number, stayInside = false) {
    this.cancelGuidedWalk();
    if (this.readingSeat?.active) this.readingSeat.exit(true);
    this.leaveBench();
    this.pad?.cancel();
    if (this.zone.interior && !stayInside) { this.enterZone("town", { x, z, rot }, true); return; }
    const p = this.player.root.position;
    p.set(x, this.zone.interior ? 0 : floorY(x, z), z);
    this.heading = rot;
    this.player.root.rotation.set(0, rot, 0);
    this.hop.land(p.y); this.applyHop();
    this.gait.sync(this.heading, 0); this.gaitOn = false; this.steer.reset();
    this.keys.clear();
    this.rig.mode = this.zone.interior ? "interior" : "follow";
    this.rig.target.copy(p);
    this.rig.yaw = rot; this.rig.snap();
    this.nearest = null;
  }

  /** The same debug spawn with or without the pool geometry. */
  poolTeleport() {
    if (!THEME.hotelPool || !this.player || this.session?.active) return false;
    this.enterZone("town", POOL_ENTRY, true);
    return true;
  }

  /** Projection, subject sightlines and foreground coverage for the browser test. */
  poolFraming() {
    const ball = this.scene.getObjectByName("hotel-pool-ball");
    if (this.modes.active?.id !== "pool" || !ball?.visible) return null;
    const camera = this.rig.cam;
    const actors = this.npcs.filter((n) => POOL_KIDS.some((kid) => kid === n.id));
    const players = [{ id: "learner", ch: this.player }, ...actors];
    const allowed = new Set<THREE.Object3D>([ball]);
    this.splashes.group.traverse((object) => allowed.add(object));
    for (const { ch } of players) ch.root.traverse((object) => allowed.add(object));
    const solids: THREE.Mesh[] = [];
    this.scene.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    this.scene.traverseVisible((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh && !allowed.has(mesh) && mesh.name !== "hotel-pool-water" && mesh.name !== "hotel-pool-rings") solids.push(mesh);
    });
    const points = players.map(({ id, ch }) => ({
      id, point: ch.headPosition?.(new THREE.Vector3()) ?? ch.root.position.clone().add(new THREE.Vector3(0, ch.height * 0.9, 0)),
    }));
    points.push({ id: "ball", point: ball.getWorldPosition(new THREE.Vector3()) });
    const ray = new THREE.Raycaster();
    ray.layers.mask = camera.layers.mask;
    const visibleHit = ({ object, instanceId }: THREE.Intersection) => instanceId === undefined
      || (object as THREE.InstancedMesh).geometry.getAttribute("aFadeOut")?.getX(instanceId) !== 1;
    const subjects = points.map(({ id, point }) => {
      const direction = point.clone().sub(camera.position);
      ray.far = direction.length();
      ray.set(camera.position, direction.normalize());
      const blockers = [...new Set(ray.intersectObjects(solids, false).filter(visibleHit).map(({ object }) => object.name || object.type))];
      return { id, point: point.project(camera).toArray(), blockers };
    });
    const foreground = [];
    const sample = new THREE.Vector2();
    // The broad selva crowns can still fill a corner at over 6 m. Check them beyond the immediate foreground.
    ray.near = camera.near;
    ray.far = 9.5;
    for (let row = 0; row <= 8; row++) {
      for (let col = 0; col <= 12; col++) {
        sample.set(-0.99 + col * 1.98 / 12, -0.99 + row * 1.98 / 8);
        ray.setFromCamera(sample, camera);
        const hit = ray.intersectObjects(solids, false).find(visibleHit);
        if (hit && (hit.distance < 4 || hit.object.userData.fadeNearStage)) {
          foreground.push({ row, col, mesh: hit.object.name || hit.object.type, distance: hit.distance });
        }
      }
    }
    return { subjects, foreground };
  }

  /** Change clothes in place, keeping both characters ready to use again. */
  dressPlayer(outfit: "surf" | null) {
    if (!this.player || this.outfit === outfit) return;
    // The block character has the poses used by the lesson in every world style.
    const next = outfit === "surf" ? (this.surfPlayer ??= new Character(surfLook(this.playerLook))) : this.normalPlayer;
    const before = this.player;
    next.fidgets = false;
    next.root.position.copy(before.root.position);
    next.root.rotation.copy(before.root.rotation);
    next.root.scale.copy(before.root.scale);
    next.root.visible = before.root.visible;
    if (before.seatY !== undefined) next.seatY = before.seatY;
    next.setAnim(before.anim);
    if (!outfit) next.setBackpack?.(true);
    const parent = before.root.parent;
    before.root.removeFromParent();
    this.player = next;
    parent?.add(next.root);
  }

  // (the surf lesson's buttons on the screen: src/ui/Surf.tsx)
  surfStart(level: "beginner" | "advanced") { if (!this.session?.active && !this.zone.interior) this.modeStart("surf", level); }
  surfStop() { if (this.modes.owns("surf")) this.modes.exit(); }
  surfChoose(cue: string) { if (!this.transitioning) this.surf?.choose(cue); }
  /** The move the instructor asked for, by a tap on its button; her line again; the microphone on or off, or done. */
  surfAct(what: Do) { if (!this.transitioning && !useStore.getState().hud.panel) this.surf?.act(what); }
  surfArrow(dir: SurfArrow, down: boolean, cancelled = false) {
    if (!down || (!this.transitioning && !useStore.getState().hud.panel)) this.surf?.arrow(dir, down, cancelled);
  }
  surfHelp() { if (!this.transitioning && !useStore.getState().hud.panel) this.surf?.revealDirectionHelp(); }
  surfRepeat() { this.surf?.repeat(); }
  surfMic(on: boolean | "finish") { if (on === "finish") this.surf?.finishListening(); else this.surf?.setMic(on); }
  surfAgain(level?: "beginner" | "advanced") { this.surf?.again(level); }

  private wasPlayerBlocked = false;

  /** `through`: a door's fade is under way: the player holds still, and a walk under way carries on on the other side. */
  private updatePlayer(dt: number, blocked: boolean, through = false, visibleDt = dt) {
    if (this.rides.water?.tick(dt, this.t, this.wasHidden)) {
      this.phoneDriveTouch = null;
      if (!this.rides.water.returning) this.waterNeutral = this.waterInputHeld();
      if (this.rides.riding && this.rides.water.returning) this.updateRide(dt, null);
      else {
        this.player.update(dt);
        this.splashes.update(dt, this.t, null, 0);
      }
      return;
    }
    if (this.waterNeutral) {
      this.releaseWaterInput();
      if (this.waterNeutral) { blocked = true; through = false; }
    }
    const mode = this.modes.active;
    if (mode) {
      this.phoneDriveTouch = null;
      this.rideGoal = null;
      this.modes.update({ dt, visibleDt: blocked ? 0 : visibleDt, time: this.t, blocked, ...this.driveInput(blocked) });
      if (mode.cleanScreen === "menu") {
        if (!this.allowsRideHints()) useStore.getState().dismissRideToasts();
        else if (!this.rides.waitingForTraffic) useStore.getState().dismissRideToasts("waiting");
      }
      return;
    }
    if (this.rides.riding) {
      const r = this.rides.riding, x0 = r.m.x, z0 = r.m.z, heading0 = r.m.heading;
      const controls = this.townRideControls(dt, blocked);
      const goal = blocked ? null : this.rideGoal;
      this.updateRide(dt, controls, !blocked && this.zone.id === "town");
      if (goal) this.followRideGoal(goal, r, dt, x0, z0, heading0);
      return;
    }
    const p = this.player.root.position;
    let ix = 0, iz = 0;
    if (!blocked || through) {
      if (this.keys.has("arrowup") || this.keys.has("w")) iz += 1;
      if (this.keys.has("arrowdown") || this.keys.has("s")) iz -= 1;
      if (this.keys.has("arrowleft") || this.keys.has("a")) ix -= 1;
      if (this.keys.has("arrowright") || this.keys.has("d")) ix += 1;
    }
    // the keys or the stick → a heading (movement.ts Steer: the direction as the camera shows it when pressed; the
    // camera's own swing behind the player doesn't turn it, the player's drag does); the stick pushed far: a run
    const source = this.inputStick();
    const stick = (!blocked || through) && (source.x !== 0 || source.y !== 0);
    if (!blocked && this.stoneFraming !== undefined && (ix || iz || stick || this.autoPath?.length)) this.releaseStoneFraming(true);
    if (this.benchReturn) {
      if (!blocked && (ix || iz || stick)) this.leaveBench();
      else { this.updateModePose(dt, this.heading); return; }
    }
    const jm = Math.hypot(this.joy.x, this.joy.y);
    this.joyRun = stick && source === this.joy && (jm > 0.9 || (this.joyRun && jm > 0.8));
    const stickRun = source === this.joy ? this.joyRun : stick && this.pad?.input?.running;
    const turned = this.rig.manualTurn;
    this.rig.manualTurn = 0;
    const camYaw = this.rig.mode === "follow" ? this.rig.yaw : Math.PI;
    const steer = this.steer.update(stick ? source.x : ix, stick ? source.y : iz, stick, camYaw, turned, dt);
    if (steer.dir !== null) this.stepOut = 0;
    let want = new THREE.Vector3();
    // the pace: a walk; outdoors a jog after a moment's steady walking one way (a turn, a stop or deep water starts the
    // count again), a run with Shift or the stick at its edge; indoors always a walk; slower the deeper one wades
    // (`indoor`: not the town: a room or a place like the grotto; `room`: a room, where one only walks)
    const interior = this.zone.interior;
    const indoor = !!interior, wild = interior?.wild, room = indoor && !wild;
    const ledges = interior ? interior.ledges : this.ledges;
    // (the realistic look's town has walls, steps and floors of its own; the traffic and the passers-by there are its own too)
    const look = indoor || this.swimming ? null : this.cinematic?.feet(p) ?? null;
    if (!room && steer.dir !== null && this.wading.depth < 0.3 && !this.swimming && !(this.jogT > 0.4 && this.lastSpeed < 2)) {
      if (this.jogDir === null || Math.abs(angleDiff(steer.dir, this.jogDir)) > 0.55) { this.jogDir = steer.dir; this.jogT = 0; }
      // (a long curve is still one way: the direction counted from follows slowly)
      this.jogDir += angleDiff(steer.dir, this.jogDir) * Math.min(1, dt * 0.8);
      this.jogT += dt;
    } else { this.jogT = 0; this.jogDir = null; }
    const pace = indoor ? 1 : Wading.pace(this.wading.depth);
    const stroll = room && this.cinematic?.room(this.zone.id) ? (this.keys.has("shift") ? WALK : stickRun ? BRISK : STROLL) : 0;
    let speed = stroll || (room ? WALK : this.keys.has("shift") || stickRun ? RUN : WALK + (JOG - WALK) * smoothstep(JOG_AFTER, JOG_AFTER + JOG_EASE, this.jogT)) * pace;
    // (in deep water: a calm stroke, quicker with Shift or the stick at its edge; slower under water)
    if (this.swimming) speed = this.diveK > 0.5 ? SWIM.speed * 0.85 : this.keys.has("shift") || stickRun ? SWIM.fast : SWIM.speed;
    const before = p.clone();
    if (through) {
      // (through a door: nothing moves until the other side)
    } else if (!blocked && (steer.dir !== null || ((this.stepOut > 0 || this.gaitOn) && !this.autoPath?.length))) {
      // the player's own walk: turn towards the direction (quickly, eased; a big turn slows them first), the speed eased
      // in and out (movement.ts Gait)
      if (!this.gaitOn) {
        this.gait.sync(this.heading, Math.max(0, this.vel.x * Math.sin(this.heading) + this.vel.z * Math.cos(this.heading)));
        this.gaitOn = true;
      }
      let dir = steer.dir, goal = speed * (stick && !stickRun ? Math.min(1, steer.mag / 0.9) : 1);
      if (dir === null && this.stepOut > 0) { dir = this.heading; goal = stroll ? STROLL : 2.6; }
      const v = this.gait.step(dt, dir, dir === null ? 0 : goal);
      this.vel.set(v.vx, 0, v.vz);
      if (dir === null && this.gait.speed === 0) this.gaitOn = false;
    } else {
      this.gaitOn = false;
      // walking to a clicked spot, a door or a person (G, a tap), and the stop when a conversation starts: as before
      if (this.autoPath && this.autoPath.length && !blocked) {
        const [tx, tz] = this.autoPath[0];
        const d = Math.hypot(tx - p.x, tz - p.z);
        if (d < 0.35) {
          this.autoPath.shift();
          if (!this.autoPath.length) {
            this.arrived();
            // A seat owns its pose and position from this frame, before walking collision or animation runs again.
            if (this.readingSeat?.active) return;
          }
        } else {
          want.set(tx - p.x, 0, tz - p.z).normalize();
          const ahead = { x: p.x + want.x * 0.75, z: p.z + want.z * 0.75 };
          if (this.walkLeg.to !== this.autoPath[0]) this.walkLeg = { to: this.autoPath[0], x: p.x, z: p.z };
          let remaining = d;
          for (let i = 1; i < this.autoPath.length; i++) {
            const [ax, az] = this.autoPath[i - 1], [bx, bz] = this.autoPath[i];
            remaining += Math.hypot(bx - ax, bz - az);
          }
          if (stroll) speed = this.keys.has("shift") ? WALK : remaining > 5 ? BRISK : STROLL;
          else if (!this.swimming) speed = (remaining > 12 && !room ? RUN : WALK) * pace;
          // arrive next to an NPC rather than on top of them (a spot of their own to talk from, across a counter or a
          // table, is walked onto); and, held up on the way (walking but getting nowhere: someone in the way), as soon
          // as they are close enough to talk to
          const npc = this.autoTarget?.kind === "npc" ? this.npcs.find((n) => n.id === this.autoTarget?.id) : undefined;
          const nearNpc = npc && talkDist(npc, p) < TALK_RANGE;
          const heldUp = this.vel.lengthSq() > (stroll ? 1.2 : 4) && this.lastSpeed < 0.5;
          const check = this.walkCheck;
          if (nearNpc && (heldUp || (this.autoPath.length === 1 && d < 1.6 && !npc.approach))) {
            this.arrived();
            want.set(0, 0, 0);
          } else if (!indoor && !this.swimming && check.wait < CAR_WAIT && (look?.carInWay(p.x, p.z, want.x, want.z) ?? this.ambient.carInWay(p.x, p.z, want.x, want.z, 0.38))) {
            // a car of the traffic in the way (standing on the crosswalk, or going by): wait for it, then walk on
            check.wait += dt;
            check.time = 0;
            want.set(0, 0, 0);
          } else {
            const blockers = this.swimming ? [] : this.peopleNearWalk(p.x, p.z, npc?.id, look);
            const canStep = look?.ground?.room
              ? (nx: number, nz: number) => {
                  const fy = look.ground!.floor?.(nx, nz);
                  return fy != null && look.ground!.room!(nx, nz, fy, 0.3) >= 0.38;
                }
              : (nx: number, nz: number) => !this.zone.colliders.blocked(nx, nz, 0.38);
            const dodge = blockers.length ? avoidPeopleInWay(p.x, p.z, want.x, want.z, blockers, canStep) : null;
            if (dodge?.blocked) want.set(dodge.x, 0, dodge.z);
            // (round somebody, and so off the planned way: straight on from here a table may stand in between)
            else if (check.again < 6 && !this.swimming && this.wading.depth < 0.08) {
              const { x: lx, z: lz } = this.walkLeg;
              if (Math.abs((p.x - lx) * (tz - lz) - (p.z - lz) * (tx - lx)) > 0.5 * Math.hypot(tx - lx, tz - lz)) {
                check.again++;
                this.walkLeg = { to: this.autoPath[0], x: p.x, z: p.z };
                if (this.replanWalk(p.x, p.z)) check.time = 0;
              }
            }
            if (check.time === 0) check.remaining = remaining;
            check.time += dt;
            if (check.time >= 0.8) {
              if (check.remaining - remaining < 0.2) {
                if (!nearNpc && dodge?.blocked && check.personWait < 5) {
                  check.personWait += check.time;
                  if (blockers.length) this.replanWalk(p.x, p.z, blockers);
                } else if (!nearNpc && check.again < 6 && !this.swimming && this.wading.depth < 0.08 && this.replanWalk(p.x, p.z, [ahead])) {
                  // (up against something the plan led past: another way, as if that took more room)
                  check.again++;
                } else {
                  const wasGuided = !nearNpc && !!(this.guidedWalk || this.autoTarget?.guided);
                  if (!nearNpc) this.autoTarget = null;
                  this.arrived();
                  want.set(0, 0, 0);
                  if (wasGuided) {
                    useStore.getState().toast({ kind: "info", title: L("Kelias užimtas"), body: L("Nepavyko ten prieiti – kažkas stovi skersai kelio.") });
                  }
                }
              } else {
                check.wait = 0;
                check.personWait = 0;
                check.again = Math.max(0, check.again - 0.25);
              }
              check.time = 0;
            }
          }
        }
      }
      const target = want.multiplyScalar(speed);
      this.vel.lerp(target, Math.min(1, dt * (target.lengthSq() ? 10 : 12)));
      if (this.vel.lengthSq() < 0.0004) this.vel.set(0, 0, 0);
    }
    const feet = this.hop.clearance(dt);
    if (!through) {
      // (past the wading limit one swims; a step out of the bay fades to nothing at its edge: no wall, no bounce)
      const sea = !indoor && p.z < SHORE.limit;
      p.x += sea ? bayHold(p.x, bayHold(p.x, this.vel.x * dt, BAY.x0, -1), BAY.x1, 1) : this.vel.x * dt;
      p.z += sea ? bayHold(p.z, this.vel.z * dt, BAY.z0, -1) : this.vel.z * dt;
      if (!indoor && !look && !blocked && !this.swimming && !this.hop.air && this.hop.y < 0.5) this.ambient.checkBump(before, p, dt);
      // The player uses the prebuilt heights for low props. Outdoors the sea is also open to wading.
      if (look) look.move(before, p, feet, dt);
      else if (room && ledges && this.cinematic?.room(this.zone.id)) ledges.moveInside(this.zone.colliders, before, p, 0.38, feet, this.hop.air);
      else { this.zone.colliders.resolve(p, 0.38, !wild); ledges?.resolve(p, 0.38, feet, this.hop.air); }
      if (!indoor) {
        if (!look) { this.ambient.resolvePlayer(p, 0.38); this.ambient.resolvePeople(p, 0.38, true); }
        // (the convertibles and their people standing about; swimming, the rocks and the boats at anchor)
        this.rides.resolvePlayer(p, 0.38, this.swimming, feet);
        if (!look) this.zone.colliders.resolveOrientedBoxes(p, 0.38);
        if (p.z < BAY.z0) p.z = BAY.z0;
      }
    }
    if (this.stepOut > 0) {
      // (stepping out of a door: done after its two steps, or at once if something stands in the way)
      const dd = p.distanceTo(before);
      this.stepOut = dd < 1e-3 && this.gait.speed > 1 ? 0 : Math.max(0, this.stepOut - dd);
    }
    // interior bounds / door push
    const exit = this.autoTarget?.kind === "exit" ? this.autoTarget : null;
    if (blocked || this.transitioning) this.pushDoorT = this.cavePushT = 0;
    else if (wild) {
      // Walking on into the water or out through the cleft leads back up to town.
      for (const ex of wild.exits) {
        if (Math.hypot(p.x - ex.x, p.z - ex.z) < ex.push && this.vel.x * ex.dir[0] + this.vel.z * ex.dir[1] > 0.5 && !this.hop.air) {
          this.exitWalk(exit, ex.id);
          break;
        }
      }
    } else if (interior) {
      if (p.z > interior.d / 2 - 0.2 && Math.abs(p.x) < 1.2 && this.vel.z > 0.5 && !this.aloft) this.exitWalk(exit);
    } else {
      this.checkDoorPush(dt);
      this.checkCavePush(dt);
    }
    const moved = p.distanceTo(before) / Math.max(dt, 1e-4);
    // how the player really moves (sliding along a wall, not into it), for the camera
    if (dt > 0) this.moveVel.lerp(this.tmpV.subVectors(p, before).divideScalar(dt).setY(0), Math.min(1, dt * 15));
    if (this.gaitOn) {
      this.heading = this.gait.facing;
      this.player.root.rotation.y = this.heading;
    } else if (this.vel.lengthSq() > 0.05) {
      const h = Math.atan2(this.vel.x, this.vel.z);
      let d = h - this.heading;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.heading += d * Math.min(1, dt * 12);
      this.player.root.rotation.y = this.heading;
    } else {
      // standing still: finish turning to the heading (towards someone a conversation has just started with)
      let d = this.heading - this.player.root.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) > 1e-3) this.player.root.rotation.y += d * Math.min(1, dt * 9);
    }
    const running = moved > 5.5 || (through && this.gaitOn && this.gait.speed > 5.5);
    const going = through && this.gaitOn ? this.gait.speed : moved;
    this.player.setAnim(this.swimK > 0.5 ? "idle" : running ? "run" : going > 0.4 ? "walk" : "idle");
    this.player.moveSpeed = going;
    // the guide's hints about walking and running tick themselves off; later, a long stretch at a walk brings the tip
    // about running, once
    if (this.gaitOn && !blocked) {
      coach.did("walk", moved * dt);
      if (moved > 5.5) coach.did("run", dt);
    }
    coach.stroll(dt, indoor || blocked || !this.gaitOn || moved < 2 || this.keys.has("shift") || !!stickRun);
    // a lean into turns, more the faster you go
    const dh = Math.atan2(Math.sin(this.heading - this.lastHeading), Math.cos(this.heading - this.lastHeading));
    const turn = this.vel.lengthSq() > 0.05 ? dh / Math.max(dt, 1e-4) : 0;
    this.lastHeading = this.heading;
    const bank = THREE.MathUtils.clamp(-turn * moved * 0.012, -0.14, 0.14);
    this.player.bank = (this.player.bank ?? 0) + (bank - (this.player.bank ?? 0)) * Math.min(1, dt * 8);
    // what is under their feet: a bench's seat or a planter's rim they jumped onto, else the ground, which by the sea
    // is the sand sloping down under the water (but for a pier's or a terrace's boards over it). A jump lands on it;
    // walking off an edge is a fall.
    const surfacePiece = look ? undefined : ledges?.supportPiece(p.x, p.z, feet, this.hop.air);
    const floor = look?.floor(p.x, p.z, feet) ?? (wild ? wild.floor(p.x, p.z) : indoor ? 0 : floorY(p.x, p.z));
    const on = surfacePiece?.top ?? -Infinity;
    const ground = Math.max(floor, on);
    // the water here (the sea with its swell, a pool's), and how much of it is over what is underfoot
    const sur = indoor ? null : waterY(p.x, p.z, this.t), surface = sur ?? -99;
    const over = sur === null || on >= floor ? 0 : sur - ground;
    // deep enough, and in it (someone who jumps off the pier swims once their feet are under): they float and swim
    const wasSwimming = this.swimming;
    const hotelWater = HOTEL_POOL_ENABLED && !indoor && inHotelPool(p.x, p.z);
    const swim = hotelWater ? HOTEL_POOL.swim : SWIM;
    this.swimming = !through && over > (wasSwimming ? swim.out : swim.depth) && this.hop.y < surface - 0.3;
    if (this.swimming || wasSwimming) this.reactions.swim(this.ambient, p, this.swimming);
    if (this.swimming && !wasSwimming) this.keepsake.clear();
    let landed = 0;
    if (this.swimming) {
      // the chest at the surface, the body along it (Character.swim); on a dive, under, but clear of the bed
      const tall = this.player.height / 1.75, float = surface - SWIM.float * tall;
      if (this.diveT > 0 && (this.diveT -= dt) <= 0) this.diveT = 0;
      if (over < SWIM.dive + 0.7) this.diveT = 0;
      this.diveK = Math.max(0, Math.min(1, this.diveK + (this.diveT > 0 ? dt * 1.6 : -dt * 2.2)));
      const k = this.diveK * this.diveK * (3 - 2 * this.diveK);
      const want = Math.max(ground - 0.75, float - k * SWIM.dive);
      if (!wasSwimming && this.hop.air) { audio.splash(1); this.splashes.burst(p.x, surface, p.z, 0, 0, 1); }
      this.hop.land(this.hop.y + (want - this.hop.y) * Math.min(1, dt * (wasSwimming ? 6 : 3)));
      if (!this.swimTip && !blocked) {
        this.swimTip = true;
        this.undersea.build();
        const touch = useStore.getState().hud.showTouch;
        useStore.getState().toast({ kind: "tip", caveApproach: true, title: L("Plauki!"), body: touch ? L("Mygtukas su rodykle žemyn – panerti.") : L("Tarpas – panerti, Shift – plaukti greičiau."), ms: 5000 });
      }
    } else {
      this.diveT = 0; this.diveK = Math.max(0, this.diveK - dt * 3);
      const continuous = !indoor && !this.hop.air && ground === floor
        && this.hop.ground - floor > Hop.WALK_DROP
        && followsTerrain(wild?.floor ?? floorY, before, p, this.hop.ground, floor);
      landed = this.hop.update(dt, ground, continuous);
      const car = !indoor && landed > 0 && surfacePiece && this.rides.carUnder(surfacePiece);
      if (car) this.reactions.landing(this.ambient, car);
    }
    this.swimK = Math.max(0, Math.min(1, this.swimK + (this.swimming ? dt / 0.4 : -dt / 0.3)));
    this.player.swim = this.swimK * this.swimK * (3 - 2 * this.swimK);
    this.player.dive = this.diveK;
    // (the camera goes under with a diver: level behind them, close; and back to where it was)
    if (this.diveK > 0 && !this.airCam) this.airCam = { pitch: this.rig.pitch, dist: this.rig.dist };
    if (this.airCam) {
      const k = this.diveK * this.diveK * (3 - 2 * this.diveK);
      // (a phone held upright sees less to the sides: from further back there, and lower, to stay under the surface)
      const upright = this.container.clientHeight > this.container.clientWidth * 1.15;
      this.rig.pitch = this.airCam.pitch + ((upright ? 0.15 : 0.24) - this.airCam.pitch) * k;
      this.rig.dist = this.airCam.dist + ((upright ? 7.4 : 4.6) - this.airCam.dist) * k;
      if (this.diveK <= 0) this.airCam = null;
    }
    this.applyHop();
    // the water at their feet: deep enough to wade in, it slows them, splashes at each step and rings their legs
    const depth = indoor ? 0 : Math.max(0, surface - this.hop.y);
    this.wading.depth = indoor || this.swimming ? 0 : Math.max(0, over);
    const wet = depth > 0.05 && this.diveK < 0.5;
    this.player.setBackpack?.(!(hotelWater && depth > 0.05));
    this.player.wading = hotelWater && wet;
    if (wet && !blocked) coach.cue("water");
    this.washT -= dt;
    if (wet && !this.wet && this.washT <= 0 && moved > 1) { audio.wash(); this.washT = 6; }
    this.wet = wet;
    this.splashes.update(dt, this.t, wet ? { x: p.x, y: surface, z: p.z } : null, Math.min(1, moved / WALK));
    // footsteps when a foot comes down (in time with the legs, Character.stepPhase; else a stride's distance apart) and,
    // outdoors at a run, dust at the heels; a puff when stopping short or landing
    const fancy = useStore.getState().settings.quality === "high" && !this.zone.interior && !wet && ground < 0.2;
    const phase = this.player.stepPhase;
    if (this.swimming) {
      // a stroke's small splash, in time with the arms
      this.stepN = null; this.stepDist = 0.6;
      this.strokeT -= moved > 0.3 ? dt : 0;
      if (this.strokeT <= 0 && moved > 0.3 && this.diveK < 0.3) {
        this.strokeT = 1.35;
        audio.splash(0.22);
        this.splashes.burst(p.x + Math.sin(this.heading) * 0.7, surface, p.z + Math.cos(this.heading) * 0.7, Math.sin(this.heading), Math.cos(this.heading), 0.2);
      }
    } else if (moved > 0.4 && !this.hop.air) {
      let step = false;
      if (phase !== undefined) {
        const n = Math.floor((phase - Math.PI / 2) / Math.PI);
        step = this.stepN !== null && n !== this.stepN;
        this.stepN = n;
      } else {
        this.stepDist += moved * dt;
        const stride = running ? 2.1 : 1.84;
        if (this.stepDist > stride) { this.stepDist -= stride; step = true; }
      }
      if (step && wet) {
        const k = Math.min(1, depth / 0.5) * Math.min(1, moved / WALK);
        audio.splash(k);
        this.splashes.burst(p.x, surface, p.z, this.vel.x / moved, this.vel.z / moved, k);
      } else if (step && wild && ground < -0.06) {
        // (a ford in the grotto: ankle-deep)
        audio.splash(0.22);
      } else if (step) {
        audio.step(this.underfoot(ground > 0.05), running);
        if (fancy && running) this.dust.puff(p.x, p.z, this.vel.x / moved, this.vel.z / moved);
      }
    } else { this.stepDist = 0.6; this.stepN = null; }
    if (landed > 0 && wet) {
      audio.splash(Math.min(1, 0.5 + landed));
      this.splashes.burst(p.x, surface, p.z, 0, 0, 1);
    } else if (landed > 0 && wild && ground < -0.06) {
      // (into the grotto's water: dropped in through the sinkhole, or a jump in a ford)
      audio.splash(Math.min(1, 0.4 + landed));
    } else if (landed > 0) {
      audio.land(this.underfoot(ground > 0.05), landed);
      if (fancy) this.dust.puff(p.x, p.z, Math.sin(this.heading), Math.cos(this.heading), 0.9);
      // (down from the high jump: dust all round)
      if (fancy && this.hop.doubled) for (let i = 0; i < 6; i++) this.dust.puff(p.x, p.z, Math.sin(i * 1.047), Math.cos(i * 1.047), 1.25);
    }
    if (fancy && this.lastSpeed > 6 && moved < 2.5) this.dust.puff(p.x, p.z, Math.sin(this.heading), Math.cos(this.heading), 1.3);
    this.lastSpeed = moved;
    this.dust.update(dt);
    if (!this.zone.interior) this.pigeons.update(dt, p, moved);
    // (the character stands on what is under them: the blob shadow and the camera with it; `lift` is the jump above it)
    p.y = this.hop.ground;
    this.player.update(dt);
    return surfacePiece;
  }

  /** The grotto's ways in from the town (cave/grounds.ts): swimming on into the cave's mouth goes in; stepping into
   *  the sinkhole drops one in; and a word, once, about each of them one comes near before ever having been down. */
  private checkCavePush(dt: number) {
    const W = caveWays(), p = this.player.root.position;
    if (!W.length) return;
    let pushing = false;
    const aim = this.autoTarget;
    const guidedEntry = aim?.kind === "cave-entry" ? aim.id : undefined;
    const enter = (id: string) => this.enterCave(id, guidedEntry === id ? this.resumeObjectiveWalk(aim) : undefined);
    for (const w of W) {
      const d = Math.hypot(w.x - p.x, w.z - p.z);
      if (d < (w.swim ? 9 : 7) && (w.swim ? this.swimming : !this.swimming) && !this.caveHinted.has(w.id)) {
        this.caveHinted.add(w.id);
        if (!useStore.getState().progress.cave?.seen) {
          const hint = w.id === "boca" ? { title: L("Olos angoje kažkas švyti…"), body: L("Nuplauk prie jos, kitame cenotės krašte.") }
            : w.id === "grieta" ? { title: L("Uolos plyšyje kažkas švyti…"), body: L("Prieik arčiau – pro jį galima įlįsti.") }
            : { title: L("Iš duobės tarp šaknų kyla šviesa…"), body: L("Tai El Ojo – „akis“. Įšok, jei drįsti: apačioje vanduo.") };
          useStore.getState().toast({ kind: "tip", caveApproach: true, ms: 8000, ...hint });
        }
      }
      if (guidedEntry && w.id !== guidedEntry) continue;
      if (w.swim && this.swimming && this.diveK < 0.3 && d < 1.1 && this.vel.x < -0.8) pushing = true;
      // (the sinkhole: over its edge and down)
      if (w.drop && d < 1.05 && !this.transitioning) { enter(w.id); return; }
    }
    if (pushing) {
      this.cavePushT += dt;
      if (this.cavePushT > 0.35) { this.cavePushT = 0; enter("boca"); }
    } else this.cavePushT = 0;
  }

  private checkDoorPush(dt: number) {
    const p = this.player.root.position;
    const d = this.town.doors.find((dd) => Math.hypot(dd.x - p.x, dd.z - p.z) < 1.3);
    const aim = this.autoTarget;
    const aimedDoor = aim?.kind === "door" && aim.id === d?.loc;
    if (d && (!aim?.guided || aimedDoor) && this.vel.lengthSq() > 1 && !this.aloft) {
      this.pushDoorT += dt;
      if (this.pushDoorT > 0.25) {
        this.pushDoorT = 0;
        this.enterDoor(d.loc, aimedDoor ? this.resumeObjectiveWalk(aim) : undefined);
      }
    } else this.pushDoorT = 0;
  }

  private peopleNearWalk(px: number, pz: number, skipNpcId: string | undefined, look: import("./real/feet").Feet | null): BlockingPerson[] {
    const out: BlockingPerson[] = [];
    const near = (x: number, z: number) => Math.abs(x - px) < 2.5 && Math.abs(z - pz) < 2.5;
    if (!this.zone.interior) {
      if (look) {
        for (const q of look.people()) if (near(q.x, q.z)) out.push(q);
      } else {
        for (const root of this.ambient.walkerRoots) {
          const q = root.position;
          if (near(q.x, q.z)) out.push({ x: q.x, z: q.z, r: 0.3 });
        }
      }
      for (const ride of this.rides.list) for (const o of ride.owners) {
        if (o.state !== "out" && o.state !== "walk") continue;
        const q = o.ch.root.position;
        if (near(q.x, q.z)) out.push({ x: q.x, z: q.z, r: 0.32 });
      }
    } else if (this.cinematic) {
      for (const q of this.cinematic.others(this.zone.id)) if (near(q.x, q.z)) out.push({ x: q.x, z: q.z, r: 0.32 });
      for (const q of this.cinematic.guests(this.zone.id) ?? []) if (near(q.x, q.z)) out.push({ x: q.x, z: q.z, r: 0.32 });
    }
    for (const n of this.npcs) if (n.id !== skipNpcId) {
      const q = n.ch.root.position;
      if (near(q.x, q.z)) out.push({ x: q.x, z: q.z, r: 0.32 });
    }
    for (const s of this.staff) {
      const q = s.ch.root.position;
      if (near(q.x, q.z)) out.push({ x: q.x, z: q.z, r: 0.32 });
    }
    for (const e of this.extras) {
      const q = e.root.position;
      if (near(q.x, q.z)) out.push({ x: q.x, z: q.z, r: 0.32 });
    }
    return out;
  }

  /** The way from where they are now, round whoever stands in it. */
  private replanWalk(px: number, pz: number, people: BlockingPerson[] = []) {
    if (!this.autoPath?.length) return false;
    const [gx, gz] = this.autoPath.at(-1)!;
    const nav = this.zone.nav;
    const prev = nav.dynamicObstacles;
    nav.dynamicObstacles = () => [
      ...(prev?.() ?? []),
      ...people.filter((q) => Math.hypot(q.x - gx, q.z - gz) > 0.75).map((q) => ({ x: q.x, z: q.z, heading: 0, hl: 0.42, hw: 0.42 })),
    ];
    try {
      const next = nav.path(px, pz, gx, gz, this.autoTarget?.kind === "point");
      if (!next || next.length < 2) return false;
      this.autoPath = next.slice(1);
      return true;
    } finally {
      nav.dynamicObstacles = prev;
    }
  }

  private arrived() {
    const t = this.autoTarget;
    this.autoTarget = null;
    this.autoPath = null;
    if (t?.kind === "cave-entry" && t.id) { this.enterCave(t.id, this.resumeObjectiveWalk(t)); return; }
    if (t?.kind === "exit") { this.exitWalk(t); return; }
    if (t?.kind === "door" && t.id) { this.enterDoor(t.id, this.resumeObjectiveWalk(t)); return; }
    this.guidedWalk = null;
    if (!t) return;
    if (t.photoHeading !== undefined) {
      this.heading = this.rig.yaw = this.player.root.rotation.y = t.photoHeading;
      this.rig.snap();
    }
    // The walk to Inés ends at her hut prompt so the learner opens the invitation.
    if (t.kind === "npc" && t.id && t.id !== cenoteGuide?.npc) this.talkTo(t.id);
    else if (t.kind === "library" && t.id) this.libraryAction(t.id, t.bookId);
    else if (t.kind === "library-seat") this.readingSeat?.arrive(Number(t.id));
    else if (t.kind === "glyph" && t.id) this.openGlyph(t.id);
    else if (t.kind === "tree") this.talkToTree();
  }

  private updateNpcs(dt: number, talking: boolean, mode?: GameMode) {
    const p = this.player.root.position;
    const taking = talking ? this.session?.sit.npcs ?? [] : [];
    // the people look at the learner's head; the player at the one they talk with
    this.learnerAt.set(p.x, p.y + (this.player.lift ?? 0) + 1.5, p.z);
    const partner = talking ? this.talkNpc : null;
    if (partner) { const q = partner.ch.root.position; this.talkAt.set(q.x, q.y + (partner.sit ? 1.3 : 1.5), q.z); }
    if (!this.karaoke?.performing) {
      this.player.watch = partner ? this.talkAt : null;
      this.player.steady = !!partner || !!this.readingSeat?.active;
    }
    for (const n of this.npcs) {
      if ((this.barista && mode === this.barista && n.id === BARISTA_CONVERSATION.npc) || mode?.controlsNpc?.(n.id)) continue;
      if (n.alux) {
        const d = Math.hypot(p.x - n.home.x, p.z - n.home.z);
        const near = d < 6;
        const participating = talking && (n === partner || taking.includes(n.id));
        n.ch.attentive = near || participating;
        n.ch.steady = near || participating;
        const turn = near || participating ? Math.atan2(p.x - n.home.x, p.z - n.home.z) : n.rot;
        n.ch.root.rotation.y += angleDiff(turn, n.ch.root.rotation.y) * Math.min(1, dt * (near ? 5 : 2));
        const hopTime = 0.42;
        if (talking) n.alux.hop = 0;
        else if (n.alux.hop > 0) n.alux.hop = Math.max(0, n.alux.hop - dt);
        else if ((n.alux.next -= dt) <= 0) {
          n.alux.next = 6 + Math.random() * 6 - hopTime;
          n.alux.hop = hopTime;
        }
        const phase = n.alux.hop / hopTime, arc = 4 * phase * (1 - phase);
        n.ch.lift = arc * (n.sit ? 0.16 : 0.24);
        n.ch.tuck = n.sit ? 0 : arc * 0.42;
        n.ch.update(dt);
        continue;
      }
      if (!this.zone.interior && this.pool?.poseKid(n.ch, n.id, dt, n === partner)) { n.ch.update(dt); continue; }
      if (n.id === "vale" && n === partner) n.ch.watch = this.learnerAt;
      const d = n.ch.root.position.distanceTo(p);
      // with the player close by, or in the conversation, they stop what they were doing and pay attention
      n.ch.attentive = d < 5.5 || (talking && (n === this.talkNpc || taking.includes(n.id)));
      n.ch.steady = talking && (n === this.talkNpc || taking.includes(n.id));
      if (talking && !n.sit && d < 7 && (n === this.talkNpc || taking.includes(n.id))) {
        // in a conversation the people taking part turn to the player
        const want = Math.atan2(p.x - n.home.x, p.z - n.home.z);
        let dd = want - n.ch.root.rotation.y;
        dd = Math.atan2(Math.sin(dd), Math.cos(dd));
        n.ch.root.rotation.y += dd * Math.min(1, dt * 7);
      } else if (!talking && !n.sit && d < 5.5) {
        const want = Math.atan2(p.x - n.home.x, p.z - n.home.z);
        let dd = want - n.ch.root.rotation.y;
        dd = Math.atan2(Math.sin(dd), Math.cos(dd));
        n.ch.root.rotation.y += dd * Math.min(1, dt * 4);
        if (!n.waved && d < 4.5) { n.waved = true; n.ch.setAnim("wave"); setTimeout(() => { if (n.ch.anim === "wave") n.ch.setAnim("idle"); }, 1400); }
      } else if (!talking && !n.sit && d > 9) {
        let dd = n.rot - n.ch.root.rotation.y;
        dd = Math.atan2(Math.sin(dd), Math.cos(dd));
        n.ch.root.rotation.y += dd * Math.min(1, dt * 2);
        if (d > 14) n.waved = false;
      }
      n.ch.update(dt);
    }
    if (!this.karaoke?.performing) for (const c of this.extraChats) c.update(dt);
    for (const ch of this.extras) ch.update(dt);
  }

  watchNametagLayout(create: (layer: HTMLElement) => NametagLayout) {
    this.clearNametagLayout();
    const layout = this.nametagLayout = create(this.tagLayer);
    return () => { if (this.nametagLayout === layout) this.clearNametagLayout(); };
  }

  private clearNametagLayout() {
    this.nametagLayout?.dispose();
    this.nametagLayout = null;
  }

  private updateTags() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    const v = new THREE.Vector3();
    const overlay = useStore.getState().hud;
    const anchor = overlay.prompt?.anchor;
    if (anchor && !overlay.modeScreen && !overlay.panel) {
      v.set(anchor.x, anchor.y, anchor.z).project(this.eyeCam);
      const x = Math.round((1 + v.x) * w / 2), y = Math.round((1 - v.y) * h / 2);
      if (x !== this.cabinetPin.x || y !== this.cabinetPin.y) {
        this.cabinetPin.set(x, y);
        const style = this.container.parentElement!.style;
        style.setProperty("--cabinet-x", x + "px");
        style.setProperty("--cabinet-y", y + "px");
      }
    }
    const obj = this.currentObjective();
    const walker = this.player.root.position;
    const gate = this.zone.id === "town" ? RUINS_GATEWAY : undefined;
    const inRuinsPassage = gate && walker.x > gate.x - 6 && walker.x < gate.x + 4
      && Math.abs(walker.z - gate.z) < gate.halfWidth + 0.5;
    const approachedResident = inRuinsPassage && (this.autoTarget?.kind === "npc" && this.autoTarget.id
      && RUINS_RESIDENTS.has(this.autoTarget.id) ? this.autoTarget.id : "custodio");
    // in a conversation the header names the person and every line its speaker: no tags over heads
    const talking = !!this.session?.active, modeMenu = useStore.getState().hud.modeScreen?.kind === "menu";
    const shown: { n: NpcActor; x: number; y: number; dist: number }[] = [];
    for (const n of this.npcs) {
      if (this.poolCompanion(n.id) || (approachedResident && n.id !== approachedResident && RUINS_RESIDENTS.has(n.id))) {
        n.tag.style.display = "none";
        continue;
      }
      const p = n.ch.root.position;
      const floor = HOTEL_POOL_ENABLED && n.id === "vale" ? p.y : 0;
      v.set(p.x, floor + n.ch.height + (n.sit ? -0.1 : 0.45) + (n.alux ? n.ch.lift ?? 0 : 0), p.z);
      const dist = v.distanceTo(this.eyeCam.position);
      v.project(this.eyeCam);
      // only for people in the picture (a tag kept inside it never points at someone out of sight)
      // (nor for someone who is away from their spot: the surf instructor during a lesson)
      const visible = !talking && !this.flight && !modeMenu && n.ch.root.visible && v.z < 1 && dist < 34 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02;
      if (!visible) { n.tag.style.display = "none"; continue; }
      n.tag.style.display = "";
      shown.push({ n, x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, dist });
      const isObj = !!obj && !isCall(obj) && (obj.npc === n.id || ((obj.npc === "sam" || obj.npc === "emma") && (n.id === "sam" || n.id === "emma")));
      n.tag.classList.toggle("objective", isObj && !talking);
      n.tag.classList.toggle("quest-available", this.quests.marker(n.id));
      n.tag.style.opacity = n.id === approachedResident ? "1" : String(Math.max(0.35, 1 - (dist - 12) / 22));
    }
    // Each tag takes the free spot nearest its person, the nearer people first: where it is; beside or above a tag
    // already placed (Kate and Paul at their table; below one only when nothing else is free); beside, below or above
    // the task card, the little map and the buttons, which would cover it. Always inside the picture.
    shown.sort((a, b) => a.dist - b.dist);
    const hud = this.hudBoxes(), m = 6, staticHudCount = hud.length;
    if (shown.length) this.ads?.tagObstacles(this.eyeCam, w, h, hud);
    const placed = this.placedNametags;
    placed.length = 0;
    const layout = this.nametagLayout;
    const chatter = shown.length ? layout?.blocker() : undefined;
    if (chatter) hud.push(chatter);
    for (const s of shown) {
      const { n } = s;
      const size = layout?.size(n.tag, n.tagSize) ?? n.tagSize ?? [n.tag.offsetWidth, n.tag.offsetHeight];
      const [tw, th] = size;
      if (layout && (!tw || !th)) continue;
      n.tagSize = size;
      const spots: [number, number, number][] = [[s.x, s.y, 0]];
      for (const p of placed) spots.push([p.x1 + tw / 2 + 4, s.y, 0], [p.x0 - tw / 2 - 4, s.y, 0], [s.x, p.y0 - 4, 0], [s.x, p.y1 + th + 4, 60]);
      for (const p of hud) spots.push([p.x1 + tw / 2 + 6, s.y, 0], [p.x0 - tw / 2 - 6, s.y, 0], [s.x, p.y1 + th + 6, 0], [s.x, p.y0 - 6, 0]);
      let best: [number, number] | null = null, bestD = Infinity;
      for (const [sx, sy, extra] of spots) {
        const x = Math.min(w - m - tw / 2, Math.max(m + tw / 2, sx)), y = Math.min(h - m, Math.max(m + th, sy));
        const hits = (p: TagBox) => x - tw / 2 < p.x1 && x + tw / 2 > p.x0 && y - th < p.y1 && y > p.y0;
        if (hud.some(hits) || placed.some(hits)) continue;
        const d = Math.hypot(x - s.x, y - s.y) + extra;
        if (d < bestD) { bestD = d; best = [x, y]; }
      }
      const [x, y] = best ?? [Math.min(w - m - tw / 2, Math.max(m + tw / 2, s.x)), Math.min(h - m, Math.max(m + th, s.y))];
      const bounds = s.n.tagBounds;
      bounds.x0 = x - tw / 2;
      bounds.x1 = x + tw / 2;
      bounds.y0 = y - th;
      bounds.y1 = y;
      placed.push(bounds);
      s.n.tag.style.transform = `translate(-50%, -100%) translate(${x}px, ${y}px)`;
    }
    hud.length = staticHudCount;
    layout?.position(placed);
  }

  /** Where the task card, the little map and the buttons are in the picture (the tags keep clear of them), read about
   *  six times a second. */
  private hudBoxes() {
    if (--this.hudCheck > 0) return this.hudBoxCache;
    this.hudCheck = 10;
    const c = this.container.getBoundingClientRect();
    this.hudBoxCache = [];
    const selectors = [
      ".objective-card", ".cave-card", ".phone-ring", ".directions-card", ".photo-chip",
      ".street-card", ".minimap", ".toolbar",
      ".toolbar.menu-open:not(.portrait-toolbar) .toolbar-tools",
      ".portrait-toolbar.menu-open .toolbar-drawer",
      ".portrait-toolbar.in-ride:not(.menu-open) .radio-tool",
    ];
    for (const el of document.querySelectorAll<HTMLElement>(selectors.join(", "))) {
      if (!el.offsetParent) continue;
      const r = el.getBoundingClientRect();
      if (r.width && r.height) this.hudBoxCache.push({ x0: r.left - c.left, x1: r.right - c.left, y0: r.top - c.top, y1: r.bottom - c.top });
    }
    return this.hudBoxCache;
  }

  private updateHud() {
    this.cenoteTour?.updateGuide();
    if (this.cenoteTour?.active) { this.saveAtHudTick(); return; }
    const st = useStore.getState();
    const p = this.player.root.position;
    const boardDistance = this.noticeboard && this.zone.id === "town" && !this.flight && !this.modes.active
      ? Math.hypot(p.x - BOARD.readX, p.z - BOARD.readZ) : Infinity;
    this.noticeboard?.setNearby(boardDistance < 16);
    if (this.barista?.offering) {
      this.nearest = null;
      if (st.hud.prompt) st.setHud({ prompt: null });
      return;
    }
    // nearest interactable
    let best: Game["nearest"] = null;
    let bd = Infinity;
    const riding = this.rides.riding;
    if (this.readingSeat?.active) {
      this.nearest = { kind: "mode", id: READING_SEAT, label: LIBRARY_COPY.stand.label };
      if (st.hud.prompt?.kind !== "library-stand") st.setHud({ prompt: { kind: "library-stand", ...LIBRARY_COPY.stand } });
      return;
    }
    if (this.modes.active) { this.nearest = null; return; }
    if (riding) {
      // at the wheel: only the way out (nobody is talked to, no door gone through)
      if (this.rides.phase === "on" && !this.session?.active) best = { kind: "out", id: riding.id, label: L("Išlipti") };
    } else if (!this.rides.water?.returning && !this.session?.active && !this.aloft) {
      for (const n of this.npcs) {
        if (this.poolCompanion(n.id)) continue;
        const d = talkDist(n, p);
        const range = this.zone.id === "town" && n.id === "st_polo" ? 5 : TALK_RANGE;
        if (d < range && d < bd) { bd = d; best = { kind: "npc", id: n.id, label: NPCS[n.id]?.name ?? n.id }; }
      }
      // staff with one line to say (across their counter, as a clerk's talk spot is)
      this.staff.forEach((x, i) => {
        const q = x.ch.root.position, d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < TALK_RANGE && d < bd) { bd = d; best = { kind: "staff", id: String(i), label: L("Pasisveikinti") }; }
      });
      // (whoever else the realistic look has in this room; not over the heads of those with a talk of their own)
      if (!best && this.zone.interior) for (const x of this.cinematic?.others(this.zone.id) ?? []) { const d = Math.hypot(x.x - p.x, x.z - p.z); if (d < 1.7 && d < bd && Math.abs(angleDiff(Math.atan2(x.x - p.x, x.z - p.z), this.player.root.rotation.y)) < 1.1) { bd = d; best = { kind: "staff", id: x.female ? "f" : "m", label: L("Pasisveikinti") }; } }
      // a convertible or the boat within a step (a boat from the water too), a pier's boards beside a swimmer
      if (!this.zone.interior && !this.hop.air && this.diveK < 0.3) {
        const r = this.rides.near(p.x, p.z);
        if (r && (r.kind === "boat" || !this.swimming) && 1 < bd) { bd = 1; best = { kind: "ride", id: r.id, label: r.parked ? "parked" : r.kind }; }
        else if (this.swimming && !best && this.rides.climbOut(p.x, p.z)) { bd = 1; best = { kind: "climb", id: "pier", label: L("Užlipti ant prieplaukos") }; }
      }
      if (!this.swimming && !this.hop.air && this.diveK < 0.3) {
        const ad = !st.hud.panel && !this.flight && this.ads?.prompt(p, this.heading, bd);
        if (ad) {
          bd = ad.distance;
          best = { kind: "ad", id: ad.id, label: L("Skaityti") };
        }
        if (boardDistance < 1.8 && boardDistance < bd
          && (p.x - BOARD.x) * BOARD.frontX + (p.z - BOARD.z) * BOARD.frontZ > 0) {
          bd = boardDistance;
          best = { kind: "noticeboard", id: "noticeboard", label: L("Skaityti dienos frazę") };
        }
        const m = this.modes.prompt(p.x, p.z, best?.kind === "ride" ? 0 : bd, !!this.zone.interior);
        if (m) {
          bd = m.distance;
          best = { kind: "mode", id: m.id, label: m.label, prompt: { label: m.label, lt: m.hint, kind: m.kind, anchor: m.anchor } };
        }
      }
      if (!this.zone.interior) {
        for (const dd of this.town.doors) {
          const d = Math.hypot(dd.outX - p.x, dd.outZ - p.z);
          if (d < 3 && d < bd && !this.swimming) { bd = d; best = { kind: "door", id: dd.loc, label: dd.name }; }
        }
        // a way into the grotto (cave/grounds.ts): the cave's mouth swum up to, the cleft walked up to, the sinkhole
        this.nearWay = null;
        for (const w of caveWays()) {
          if (Math.hypot(w.x - p.x, w.z - p.z) > w.reach || this.diveK > 0.3 || (w.swim ? !this.swimming && this.wading.depth < 0.2 : this.swimming)) continue;
          bd = 0.5; best = { kind: "door", id: CAVE_ZONE, label: LOCATIONS[CAVE_ZONE]?.name ?? CAVE_ZONE };
          this.nearWay = w.id;
          break;
        }
      } else {
        // a glyph stone that still waits, within reach
        const stone = this.cave?.near(p);
        if (stone && !best) { bd = 1; best = { kind: "glyph", id: stone.id, label: L("akmuo") }; }
        // the great tree, once the heart is found: it speaks to whoever stands on its island
        else if (!best && this.cave?.treeNear(p)) { bd = 1; best = { kind: "tree", id: "yaxche", label: NPCS.yaxche?.name ?? "Yaxché" }; }
        if (this.zone.id === "library") {
          for (const stop of LIBRARY_STOPS) {
            const d = Math.hypot(stop.approach.x - p.x, stop.approach.z - p.z);
            if (d < 1.15 && d < bd) {
              bd = d;
              best = { kind: "library", id: stop.id, label: stop.label, prompt: { kind: "library", label: stop.label, lt: stop.lt, librarySeat: stop.chairIndex } };
            }
          }
        }
        if (this.cinema && this.zone.id === "museum" && !this.hop.air) {
          const { x, z, reach, label, lt, situation } = CINEMA_TICKETS;
          const distance = Math.hypot(p.x - x, p.z - z);
          if (distance < reach && distance < bd) {
            bd = distance;
            best = { kind: "movie-tickets", id: situation, label, prompt: { kind: "movie-tickets", label, lt: L(lt) } };
          }
        }
        if (THEME.roomExtras.terminalMx && this.zone.id === "station" && !this.hop.air) {
          const reach = Math.hypot(p.x - STATION_PHONE.x, p.z - STATION_PHONE.markZ);
          if (reach < STATION_PHONE.reach && reach < bd) {
            bd = reach;
            best = { kind: "phonebooth", id: "phonebooth", label: L("Naudotis viešuoju telefonu") };
          }
        }
        if (this.zone.id === "town-hall" && !this.hop.air) {
          const distance = Math.hypot(p.x, p.z - 0.1);
          if (distance < 1.55 && distance < bd) {
            bd = distance;
            best = { kind: "passport", id: "passport", label: passportPrompt.label, prompt: passportPrompt };
          }
        }
        const ex = this.zone.interior.exit;
        const d = Math.hypot(ex.x - p.x, ex.z - p.z);
        if (!this.wild && d < 1.8 && d < bd && best?.prompt?.kind !== "arcade") {
          bd = d; best = { kind: "exit", id: "exit", label: L("Išeiti") };
        }
        // (the grotto's ways out: its water, its cleft)
        for (const e of this.wild?.exits ?? []) { const de = Math.hypot(e.x - p.x, e.z - p.z); if (de < e.reach && de < bd) { bd = de; best = { kind: "exit", id: e.id, label: L("Išeiti") }; } }
      }
    }
    if (this.zone.id === "town" && !riding && !this.session?.active &&
        (this.benchReturn || (!best && !this.hop.air && Math.hypot(p.x - VISITOR_BENCH.x, p.z - VISITOR_BENCH.z) <= 2))) {
      const label = this.benchReturn ? L("Atsistoti") : L("Prisėsti ant suolelio");
      best = { kind: "bench", id: label, label, prompt: { label, kind: "bench" } };
    }
    // Closing a menu restores the prompt under the learner. Only a new approach rings the cabinet.
    if (this.lastCabinetCue && (this.zone.id !== BILLIARDS_PLACE || !cabinetNear(p.x, p.z))) this.lastCabinetCue = undefined;
    // A museum reposition clears nearest immediately. The published prompt must end the old visit too.
    // (behind the soft picture of a room that is still being made nobody is to be seen: only the way out)
    if (best && best.kind !== "exit" && this.blurred) best = null;
    const changed = best?.kind !== this.nearest?.kind || best?.id !== this.nearest?.id
      || (this.cinema && this.zone.id === "museum" && !best && !!st.hud.prompt)
      || (best?.prompt?.kind === "arcade" && best.label !== this.nearest?.label);
    this.nearest = best;
    if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function" && this.zone.id === "town"
      && !riding && !this.session?.active && !this.transitioning) {
      let reach = 10;
      let nearby: Town["doors"][number] | undefined;
      for (const door of this.town.doors) {
        if (this.zones.has(door.loc) || door.loc === CAVE_ZONE) continue;
        const distance = Math.hypot(door.outX - p.x, door.outZ - p.z);
        // (The realistic look holds much more at once: a room is only begun for whoever stands before its door or walks up to it, not for everybody who comes past.)
        if (this.cinematic && distance < reach) {
          const v = this.moveVel, l = Math.hypot(v.x, v.z), a = door.outX - p.x, b = door.outZ - p.z;
          if (l < 0.5 ? distance > 5 : a * v.x + b * v.z <= 0 || Math.abs(a * v.z - b * v.x) / l > 1) continue;
        }
        if (distance < reach) { reach = distance; nearby = door; }
      }
      if (nearby) this.warmNearbyRoom(nearby.loc, nearby.outX, nearby.outZ);
    }
    const restoreAdPrompt = best?.kind === "ad" && !st.hud.panel && st.hud.prompt?.adSpotId !== best.id;
    if (changed || restoreAdPrompt) {
      if (changed && best && best.kind !== "noticeboard") {
        if (best.prompt?.kind !== "arcade") audio.sfx("tick");
        else if (this.lastCabinetCue !== best.label) {
          this.lastCabinetCue = best.label;
          audio.sfx("coin", 0.35);
        }
      }
      const names = RIDE_NAMES;
      st.setHud({ prompt: !best ? null
        : best.kind === "ride" ? (best.label === "parked" ? { label: L(ROAD_UI.drive), kind: "drive" }
          : best.label === "car" ? { label: L("Vairuoti: {name}", { name: names.car.en }), lt: names.car.lt || undefined, kind: "drive" }
          : { label: L("Plaukti: {name}", { name: names.boat.en }), lt: names.boat.lt || undefined, kind: "boat" })
        : best.kind === "out" ? { label: L("Išlipti"), kind: "out" }
        : best.kind === "climb" ? { label: best.label, kind: "climb" }
        : best.kind === "glyph" ? { label: L("Klausytis: kalbantis akmuo"), kind: "listen" }
        : best.kind === "tree" ? { label: L("Kalbėtis: {name}", { name: best.label }), lt: NPCS.yaxche?.role.lt, kind: "talk" }
        : EDITION.id === "es" && ((best.kind === "door" && best.id === "library") || (best.kind === "exit" && this.zone.id === "library"))
          ? { kind: best.kind === "door" ? "enter" : "exit", libraryDoor: true, label: LOCATIONS.library.name,
              lt: best.kind === "door" ? L("Įeiti į Kolibrių uosto biblioteką") : L("Išeiti iš Kolibrių uosto bibliotekos") }
        : best.kind === "exit" && this.wild ? { label: best.id === "grieta" ? L("Išlįsti pro plyšį") : L("Grįžti į cenotę"), kind: "exit" }
        : best.kind === "door" && this.nearWay === "ojo" ? { label: L("Šokti žemyn: {place}", { place: best.label }), lt: placeLt(best.id), kind: "enter" }
        : best.kind === "ad" ? { label: best.label, kind: "read", adSpotId: best.id }
        : best.kind === "noticeboard" ? { label: best.label, kind: "read" }
        : best.kind === "phonebooth" ? { label: best.label, kind: "phonebooth" }
        : best.prompt ? best.prompt
        : best.kind === "staff" ? { label: best.label, kind: "talk" }
        : best.kind === "npc" ? { label: L("Kalbėtis: {name}", { name: best.label }), kind: "talk", npc: best.id }
        : { label: best.kind === "door" ? L("Įeiti: {place}", { place: best.label }) : L("Išeiti į lauką"), lt: best.kind === "door" ? placeLt(best.id) : undefined, kind: best.kind === "door" ? "enter" : "exit" } });
    }
    // what the player does instead of walking, for the buttons and the hints
    const ride = riding ? riding.kind : this.swimming ? (this.diveK > 0.5 ? "dive" : "swim") : null;
    const wading = !ride && !this.zone.interior && this.wet;
    if (st.hud.ride !== ride || st.hud.wading !== wading) st.setHud({ ride, wading });
    // Objective and cave quest arrows use the same destinations as the walk buttons.
    const o = st.hud.objective;
    const tgt = this.cave || o?.followUp ? this.objectiveTarget() : this.guidanceTarget();
    if (o) {
      // The indoor exit still guides the walk, but its metres would be labelled with the outdoor destination.
      const measured = EDITION.id === "es" && this.room && tgt?.kind === "exit" ? null : tgt;
      const dist = measured ? Math.round(Math.hypot(measured.x - p.x, measured.z - p.z)) : null;
      const angle = measured ? Math.atan2(measured.x - p.x, measured.z - p.z) : null;
      if (o.dist !== dist || (angle !== null && Math.abs((o.angle ?? 0) - angle) > 0.05)) st.setHud({ objective: { ...o, dist, angle } });
    }
    const mm = st.hud.minimap, zone = this.zone.id;
    const quest = this.cave ? this.objectiveTarget("cave") : null;
    const objectiveMarker = this.quests.guiding && zone !== CAVE_ZONE ? null
      : (this.cave || o?.followUp ? this.guidanceTarget() : tgt);
    const marker = this.routeVisualTarget() ?? objectiveMarker;
    const gates = this.cave ? this.caveGates : undefined;
    if (Math.abs(mm.px - p.x) > 0.3 || Math.abs(mm.pz - p.z) > 0.3 || Math.abs(mm.heading - this.heading) > 0.05 ||
      mm.zone !== zone || mm.targetX !== marker?.x || mm.targetZ !== marker?.z ||
      mm.questX !== quest?.x || mm.questZ !== quest?.z || mm.gates !== gates) {
      st.setHud({ minimap: { px: p.x, pz: p.z, heading: this.heading, targetX: marker?.x, targetZ: marker?.z, zone, gates, questX: quest?.x, questZ: quest?.z } });
    }
    this.saveAtHudTick();
  }

  private saveAtHudTick() {
    this.saveT -= 0.12;
    if (this.saveT <= 0) { this.saveT = 5; this.savePlace(); }
  }
  private saveT = 5;

  savePlace() {
    // A failed cinematic start can be retried. Saving the flyover as a visit to town
    // would skip the new flight and leave its button on top of the game.
    if (IS_CINEMATIC && this.flight) return;
    if (!this.initialDrawn || this.enteringFirstExterior || !this.player || !this.zone || this.karaoke?.performing) return;
    const safe = this.readingSeat?.standingPoint ?? (this.zone.id === "town" ? this.rides.water?.safeSave() : undefined);
    const p = safe ?? this.benchReturn ?? this.player.root.position;
    const spot = { x: +p.x.toFixed(2), z: +p.z.toFixed(2), rot: +(safe?.rot ?? this.heading).toFixed(2) };
    useStore.getState().updateProgress((pr) => {
      pr.place = this.cenoteTour?.savedPlace() ?? { zone: this.zone.id, ...(this.zone.id === "town" ? backInTown(spot) : spot) };
      if (this.zone.id === CAVE_ZONE && this.caveVia) pr.place.caveVia = this.caveVia;
      const boat = this.rides.riding;
      const atSea = this.modes.owns("sea");
      if (this.zone.id === "town" && boat?.kind === "boat" && this.rides.phase !== "out") {
        const position = atSea ? seaReturn(boat) : boat.beach?.launch ?? { x: boat.m.x, z: boat.m.z, rot: boat.m.heading };
        pr.place.boat = { id: boat.id, ...position, mooring: this.seaMooring };
        if (atSea || boat.beach) Object.assign(pr.place, position);
      }
      for (const ride of this.rides.list) {
        if (!ride.townBoat?.beached || ride.beach) continue;
        const position = ride === boat && atSea ? seaReturn(ride) : { x: ride.m.x, z: ride.m.z, rot: ride.m.heading };
        (pr.launchedLanchas ??= {})[ride.id] = position;
      }
      this.phone.saveClock(pr);
    });
  }

  get groundCanvas() { return this.town?.groundCanvas; }
  /** For the round map: the boats and the convertibles, where they are now. */
  rideMarks() { return this.rides?.marksForMap() ?? []; }
  get doors(): Door[] { return this.town?.doors ?? []; }
  get zoneId() { return this.zone?.id; }
  /** The conversations of the people within `r` m of the player (indoors: everyone in the room), for prefetch.ts. */
  nearSituations(r = 25): string[] {
    const p = this.player?.root.position, out: string[] = [];
    if (!p) return out;
    for (const n of this.npcs) {
      if (this.zone?.id === "town" && n.ch.root.position.distanceTo(p) > r) continue;
      for (const s of this.sitsForNpc(n.id)) out.push(s.id);
      const main = this.secondary.get(n.id);
      if (main) out.push(main.id);
    }
    return out;
  }

  refreshNameTags() {
    for (const n of this.npcs) {
      const def = NPCS[n.id];
      if (!def) continue;
      const html = nameTagHtml(def);
      if (n.tag.innerHTML !== html) { n.tag.innerHTML = html; n.tagSize = undefined; }
    }
  }

  setQuality(q: "high" | "low") {
    this.renderer.shadowMap.enabled = q === "high";
    setBlobShadows(q !== "high");
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, q === "high" ? 1.75 : 1));
    this.fx?.quality(q);
    this.rides?.crashQuality(q);
    this.onResize();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.pepeVoice?.abort();
    this.ads?.dispose();
    this.ads = undefined;
    if (import.meta.env.DEV && EDITION.id === "es") Reflect.deleteProperty(window, "__ads");
    this.releaseRoomArt?.();
    this.releaseRoomArt = undefined;
    this.ambient?.cancelGreeting();
    this.greeting?.release(0);
    this.pad?.dispose();
    this.clearNametagLayout();
    this.placedNametags.length = 0;
    this.stopTalkCamera();
    this.onReady = undefined;
    this.onExteriorError = undefined;
    this.replyToExteriorError?.(false);
    this.firstExteriorDraw?.();
    this.firstExteriorDraw = undefined;
    this.exteriorModels = undefined;
    clearTimeout(this.rideTimer);
    this.collisionPreparation?.cancel();
    this.collisionPreparation = undefined;
    clearTimeout(this.ledgeTimer);
    this.ledgeTimer = undefined;
    for (const unsubscribe of this.phoneWatch) unsubscribe();
    document.removeEventListener("visibilitychange", this.phoneVisibility);
    window.removeEventListener("pagehide", this.phonePageHide);
    if (this.initialDrawn) this.phonePageHide();
    for (const timer of this.zoneTimers) clearTimeout(timer);
    this.zoneTimers.clear();
    for (const timer of this.sceneDelays) clearTimeout(timer);
    this.sceneDelays.clear();
    this.cocosShow?.dispose();
    this.keepsake.dispose();
    this.streetLife?.dispose();
    this.speedFeelLoader?.dispose();
    this.modes.dispose();
    this.cenoteTour?.removeInspection();
    this.undersea?.dispose();
    this.player?.root.removeFromParent();
    this.normalPlayer?.dispose?.();
    this.surfPlayer?.dispose?.();
    audio.bed(null);
    this.frameFade.clear();
    this.rides?.disposeWater();
    this.rides?.disposeCrashes();
    this.carVisuals?.dispose();
    this.noticeboard?.setNearby(false);
    this.town?.noticeboard?.dispose();
    this.town?.parkedCars.fleet.dispose();
    this.rides?.disposeParkingKeys();
    useStore.getState().setHud({ coach: null });
    this.renderer.setAnimationLoop(null);
    this.stopLook?.();
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("pointerdown", this.onWalkPointer, true);
    window.removeEventListener("pointerdown", this.onInputPointer, true);
    window.removeEventListener("keydown", this.onInputKey, true);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("orientationchange", this.onResize);
    window.removeEventListener("pageshow", this.onResize);
    this.visualViewport?.removeEventListener("resize", this.onResize);
    this.resizeObserver?.disconnect();
    window.removeEventListener("blur", this.onBlur);
    this.unbindAmbience?.();
    this.unbindAmbience = null;
    audio.stopAmbience();
    audio.motor(null);
    audio.stop();
    radio.shutdown();
    this.clearActorColliders();
    this.clearNpcs();
    this.clearRoomPeople();
    this.cave?.dispose();
    this.cave = null;
    this.renderer.domElement.remove();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

export { game, setGame } from "./gameRef";
void textTexture;
