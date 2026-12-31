import { useEffect, useRef, useState } from "react";
import { repairSavedNames } from "../state/repairSavedNames";
import { useStore, type PlayMode } from "../state/store";
import type { Game } from "../game/Game";
import { prepareExteriorCars } from "../game/exteriorAssets";
import { IS_CINEMATIC } from "../game/style";
import { loadStartupModule } from "../game/startupTask";
import { selectedStyle } from "../game/worldStyles";
import { setGame, game } from "../game/gameRef";
import { coach } from "../game/coach";
import { Title } from "./Title";
import { Hud } from "./Hud";
import { NpcCaptionLayer } from "./kit/NpcCaptionLayer";
import { Conversation } from "./Conversation";
import { SceneBackdrop } from "./SceneBackdrop";
import { ViewSwitch } from "./ViewSwitch";
import { Panels } from "./Panels";
import { Toasts } from "./Toasts";
import { LightPlay } from "./LightHome";
import { BackKey, dropBackStep } from "./BackKey";
import { debugBaristaLink, debugGoFishLink, debugBilliardsLink, takeAutoStart, linkedSituation, switchPlayMode, takeLinkedSituation, takeReviewGoLink } from "./playMode";
import { refreshLocalState } from "../convo/speech";
import { audio } from "../game/audio";
import { radio } from "../radio";
import { bindLibraryBookFM } from "./libraryBookFM";
import { AUDIO_CHECK_KEY } from "../convo/audioCheck";
import { Loading } from "./Loading";
import { startPlayStats } from "../state/playStats";
import { useSurf } from "../game/surf/store";
import { useTownQuests } from "../game/photowalk/store";
import type { PlayWay } from "../game/road/save";


// The phone sound check („Garso patikra“) is retired: clear an opt-in still saved on a device.
try { localStorage.removeItem(AUDIO_CHECK_KEY); } catch { /* storage blocked */ }
export function App() {
  const screen = useStore((s) => s.screen);
  const textSize = useStore((s) => s.settings.textSize);
  // the mode is fixed once playing: switching modes reloads the page (playMode.ts)
  const [mode, setMode] = useState<PlayMode | null>(() => takeAutoStart());
  useEffect(() => { document.documentElement.style.setProperty("--scale", String(textSize)); }, [textSize]);
  useEffect(() => audio.bindGestures(), []);
  useEffect(() => { void repairSavedNames(); }, []);
  useEffect(() => startPlayStats({ playing: () => {
    const { playing, spot } = radio.store.getState();
    return playing && !spot;
  }, subscribe: (fn) => radio.store.subscribe(fn) }), []);
  useEffect(() => {
    const state = useStore.getState();
    if (mode !== "town") dropBackStep();
    if (!mode) state.setScreen("title");
    if (state.settings.onDevice) void refreshLocalState();
  }, []);
  if (!mode) return <><Title onPlay={() => {
    const { volume, play } = useStore.getState().settings;
    audio.warmFirstMicrophone(volume);
    setMode(play);
  }} /><Toasts /></>;
  return <>{mode === "light" ? <LightPlay /> : <Play onBack={() => { useStore.getState().setScreen("title"); setMode(null); }} />}<NpcCaptionLayer /></>;
  void screen;
}

function Play({ onBack }: { onBack: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const fresh = useRef(false);
  useEffect(() => {
    // three.js and the town are a separate download, fetched only in town mode
    let g: Game | null = null, gone = false;
    let stopLibrary: (() => void) | undefined;
    const dispose = () => {
      stopLibrary?.(); stopLibrary = undefined;
      if (g && game === g) setGame(null);
      if (g && (window as any).__ew?.game === g) delete (window as any).__ew;
      g?.dispose();
      g = null;
    };
    useStore.getState().setScreen("loading");
    const gameModule = loadStartupModule(import("../game/Game"));
    const models = IS_CINEMATIC ? undefined : prepareExteriorCars(); /* (that look has cars of its own) */
    void models?.catch(() => {});
    const debug = debugBaristaLink ? "barista" : debugGoFishLink ? "gofish" : debugBilliardsLink ? "billiards" : undefined;
    void gameModule.then(({ Game }) => {
      if (gone) return;
      const current = g = new Game(stage.current!, tags.current!, models);
      current.onReady = () => {
        if (gone) return;
        setGame(current);
        stopLibrary?.();
        stopLibrary = bindLibraryBookFM(current, radio, {
          zone: () => current.zoneId ?? "",
          subscribe: (update) => useStore.subscribe(update),
          defer: (action) => requestAnimationFrame(() => requestAnimationFrame(action)),
          canFocus: () => {
            const state = useStore.getState();
            return !state.conv.active && !state.hud.panel && !state.hud.fade;
          },
          focusStand: () => document.querySelector<HTMLElement>("[data-library-stand]")?.focus({ preventScroll: true }),
          focusWorld: () => stage.current?.querySelector("canvas")?.focus({ preventScroll: true }),
        });
        (window as any).__ew = {
          game: current, store: useStore, radio, voice: audio.getState, audio, coach, surf: useSurf,
          barista: current.debugBarista(), gofish: current.debugGoFish(), billiards: current.debugBilliards(), carStats: () => current.carStats(),
          ...(import.meta.env.DEV ? {
            townQuests: useTownQuests,
            sea: () => current.seaDebug(), seaSteer: (lane: number) => current.seaSteer(lane),
            seaTimer: (seconds?: number) => current.seaTimer(seconds),
            seaPlaceBoat: (x: number, z: number, heading?: number) => current.seaPlaceBoat(x, z, heading),
            seaWay: (way?: PlayWay) => current.wordGameWay("sea", way),
            seaStart: (way?: PlayWay) => current.wordGameStart("sea", way),
            seaForceGate: (correct: boolean) => current.wordGameForceGate("sea", correct),
          } : {}),
          road: { state: () => current.roadDebug(), steer: (lane: number) => current.roadSteer(lane), jumpTimer: (seconds?: number) => current.roadJumpTimer(seconds),
            ...(import.meta.env.DEV ? {
              previewOptions: (options?: readonly string[]) => current.roadPreviewOptions(options),
              way: (way?: PlayWay) => current.wordGameWay("road", way),
              start: (way?: PlayWay) => current.wordGameStart("road", way),
              forceGate: (correct: boolean) => current.wordGameForceGate("road", correct),
            } : {}) },
        };
        // (the 3D game opens with the town itself: from the air on a first visit, Game.beginFlight; where the learner
        // left off on later ones. The list of situations opens from its button; owner, 18 Nov 2026. The pictures-only
        // mode's home is the list, LightHome.tsx.)
        setReady(true); useStore.getState().setScreen("play");
        const sit = takeLinkedSituation(), go = takeReviewGoLink();
        if (debugBaristaLink) current.debugBarista()?.start();
        else if (debugGoFishLink) current.debugGoFish()?.start();
        else if (debugBilliardsLink) current.debugBilliards()?.start();
        else if (go) current.reviewGo(go);
        else if (sit) current.startScenario(sit, true);
      };
      return current.init(linkedSituation(), debug);
    }).catch((error) => {
      if (gone) return;
      console.warn("Game startup failed", error);
      dispose();
      setReady(false);
      // (a truncated module stays broken in this page's module map: the cinematic start is tried again in a fresh page, straight back into the 3D game)
      fresh.current = error instanceof SyntaxError && selectedStyle(useStore.getState().settings.worldStyle) === "cinematic";
      useStore.getState().setScreen("loading");
      setFailed(true);
    });
    return () => {
      gone = true;
      dispose();
    };
  }, [attempt]);
  return (
    <>
      <div className="stage" ref={stage} />
      <div className="tag-layer" ref={tags} />
      {ready && game && <><Hud /><SceneBackdrop /><ViewSwitch /><Conversation /><Panels /><BackKey /></>}
      <Toasts />
      {!ready && <Loading />}
      {failed && <div className="startup-error" role="alert">
        <p>Nepavyko įkelti žaidimo. Patikrink interneto ryšį ir pabandyk dar kartą.</p>
        <button className="btn" onClick={() => { if (fresh.current) { switchPlayMode("town"); return; } setFailed(false); setAttempt(attempt + 1); }}>Bandyti dar kartą</button>
        <button className="btn ghost" onClick={onBack}>Grįžti į pradžią</button>
      </div>}
    </>
  );
}
