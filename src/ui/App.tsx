import { useEffect, useRef, useState } from "react";
import { repairSavedNames } from "../state/repairSavedNames";
import { useStore, type PlayMode } from "../state/store";
import type { Game } from "../game/Game";
import { setGame, game } from "../game/gameRef";
import { coach } from "../game/coach";
import { prepareExteriorCars } from "../game/exteriorAssets";
import { IS_CINEMATIC } from "../game/style";
import { loadStartupModule } from "../game/startupTask";
import { selectedStyle } from "../game/worldStyles";
import { Title } from "./Title";
import { GlyphCard } from "./Cave";
import { Hud } from "./Hud";
import { NpcCaptionLayer } from "./kit/NpcCaptionLayer";
import { Conversation } from "./Conversation";
import { SceneBackdrop } from "./SceneBackdrop";
import { ViewSwitch } from "./ViewSwitch";
import { Panels } from "./Panels";
import { Toasts } from "./Toasts";
import { LightPlay } from "./LightHome";
import { BackKey, dropBackStep } from "./BackKey";
import { debugBilliardsLink, debugBaristaLink, linkedSituation, switchPlayMode, takeAutoStart, takeLinkedSituation, takeReviewGoLink } from "./playMode";
import { refreshLocalState } from "../convo/speech";
import { L } from "./i18n";
import { audio } from "../game/audio";
import { radio } from "../radio";
import { bindLibraryBookFM } from "./libraryBookFM";
import { AUDIO_CHECK_KEY } from "../convo/audioCheck";
import { Loading } from "./Loading";
import { startPlayStats } from "../state/playStats";
import type { PlayWay } from "../game/road/save";
import { useSurf } from "../game/surf/store";
import { useTownQuests } from "../game/photowalk/store";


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
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState<{ retry(): void; back(): void } | null>(null);
  const panelsMounted = ready && !!game;
  useEffect(() => {
    // Start all three requests in this effect, before either module is available.
    useStore.getState().setScreen("loading");
    const models = IS_CINEMATIC ? undefined : prepareExteriorCars(); /* (that look has cars of its own) */
    const module = loadStartupModule(import("../game/Game"));
    const debugStart = debugBilliardsLink ? "billiards" : debugBaristaLink ? "barista" : undefined;
    const linked = linkedSituation();
    let g: Game | null = null, gone = false;
    let stopLibrary: (() => void) | undefined;
    const debugWindow = window as Window & { __ew?: { game: Game } };
    const release = () => {
      stopLibrary?.(); stopLibrary = undefined;
      if (g && game === g) setGame(null);
      if (debugWindow.__ew?.game === g) delete debugWindow.__ew;
      g?.dispose();
      g = null;
    };
    void module.then(({ Game }) => {
      if (gone || !stage.current || !tags.current) return;
      const instance = g = new Game(stage.current, tags.current, models);
      instance.onExteriorError = (retry, back) => {
        if (!gone && g === instance) setFailure({ retry, back });
      };
      instance.onReady = () => {
        if (gone || g !== instance) return;
        setGame(instance);
        stopLibrary?.();
        stopLibrary = bindLibraryBookFM(instance, radio, {
          zone: () => instance.zoneId ?? "",
          subscribe: useStore.subscribe,
          defer: (action) => requestAnimationFrame(() => requestAnimationFrame(action)),
          canFocus: () => {
            const { conv, hud } = useStore.getState();
            return !conv.active && !hud.panel && !hud.fade;
          },
          focusStand: () => document.querySelector<HTMLElement>("[data-library-stand]")?.focus({ preventScroll: true }),
          focusWorld: () => {
            const canvas = stage.current?.querySelector("canvas");
            if (!canvas) return;
            canvas.tabIndex = -1;
            canvas.focus({ preventScroll: true });
          },
        });
        const debug = {
          game: instance, store: useStore, radio, voice: audio.getState, audio, coach, surf: useSurf, carStats: () => instance.carStats(),
          ...(import.meta.env.DEV ? {
            townQuests: useTownQuests,
            sea: () => instance.seaDebug(), seaSteer: (lane: number) => instance.seaSteer(lane),
            seaTimer: (seconds?: number) => instance.seaTimer(seconds),
            seaPlaceBoat: (x: number, z: number, heading?: number) => instance.seaPlaceBoat(x, z, heading),
            seaWay: (way?: PlayWay) => instance.wordGameWay("sea", way),
            seaStart: (way?: PlayWay) => instance.wordGameStart("sea", way),
            seaForceGate: (correct: boolean) => instance.wordGameForceGate("sea", correct),
          } : {}),
          road: { state: () => instance.roadDebug(), steer: (lane: number) => instance.roadSteer(lane), jumpTimer: (seconds?: number) => instance.roadJumpTimer(seconds),
            ...(import.meta.env.DEV ? {
              previewOptions: (options?: readonly string[]) => instance.roadPreviewOptions(options),
              way: (way?: PlayWay) => instance.wordGameWay("road", way),
              start: (way?: PlayWay) => instance.wordGameStart("road", way),
              forceGate: (correct: boolean) => instance.wordGameForceGate("road", correct),
            } : {}) },
          billiards: instance.debugBilliards(), barista: instance.debugBarista(), loteria: instance.debugLoteria(),
        };
        debugWindow.__ew = debug;
        // The initialized game and HUD become visible together after the first draw.
        useStore.getState().setScreen("play");
        setReady(true);
        const sit = takeLinkedSituation();
        const go = takeReviewGoLink();
        if (debugBilliardsLink) instance.debugBilliards()?.start();
        else if (debugBaristaLink) instance.debugBarista()?.start();
        else if (go) instance.reviewGo(go);
        else if (sit) instance.startScenario(sit, sit === linked);
      };
      return instance.init(linked, debugStart);
    }).catch((error) => {
      if (gone) return;
      release();
      setReady(false);
      console.error("Town startup failed", error);
      // A truncated module stays broken in this page's module map. Retry the
      // cinematic start in a fresh page, straight back into the 3D game.
      const reload = error instanceof SyntaxError && selectedStyle(useStore.getState().settings.worldStyle) === "cinematic";
      setFailure({ retry: reload ? () => switchPlayMode("town") : () => setAttempt((previous) => previous + 1), back: onBack });
    });
    return () => { gone = true; release(); };
  }, [attempt]);
  return (
    <>
      <div className="stage" ref={stage} />
      <div className="tag-layer" ref={tags} />
      {panelsMounted && <><Hud /><SceneBackdrop /><ViewSwitch /><Conversation /><Panels /><GlyphCard /><BackKey /></>}
      <Toasts panelsMounted={panelsMounted} />
      {!ready && <Loading />}
      {failure && <div className="startup-error" role="alert">
        <p>{L("Nepavyko įkelti žaidimo")}.</p>
        <button className="btn" onClick={() => { setFailure(null); failure.retry(); }}>{L("Bandyti dar kartą")}</button>
        <button className="btn ghost" onClick={() => { setFailure(null); failure.back(); }}>{L("Grįžti")}</button>
      </div>}
    </>
  );
}
