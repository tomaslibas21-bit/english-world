import { ROUTE } from "../content/route";
// The game's one radio (radio.ts) stays quiet during conversations, talking scenes, voices and microphone use.
// It follows the volume setting and hears which place the learner walks into.
import { useStore as useZustand } from "zustand";
import { audio, clipUrl, filesToken, usesBufferRecordings } from "../game/audio";
import { audioKey } from "../audio-key";
import { RADIO_SPOT_VOICE, type RadioSpot } from "../content/radioSpots";
import { holdPlaybackRoute, microphoneHandoffState, playbackRoute, watchMicrophone } from "../convo/audioFocus";
import { useStore } from "../state/store";
import { SITUATION_BY_ID } from "../content/situations/catalog";
import { bookSource } from "../content/bookSource";
import { createTalkChannel } from "./bookChannel";
import { createBookOutput } from "./bookOutput";
import type { BookItem } from "./books";
import { playableScenes } from "./scenes";
import { SceneOutput } from "./sceneOutput";
import type { SceneItem } from "./sceneProgram";
import { bookLocale } from "../content/bookCopy";
import { VOICES_V2 } from "../content/voices";
import { BOOK_STATION, SCENE_STATION, STATIONS, songOfSituation } from "../content/radio";
import { courseFavorites, FAVORITES_KEY } from "./favorites";
import { BufferOutput, HtmlOutput } from "./output";
import { Radio, type RadioState } from "./radio";
import { radioConfig } from "./songs";
import { holdForScenes } from "./scene";
import { useSurf } from "../game/surf/store";

/** A note of this device's, not progress: like "ew-help-closed", outside the save's "english-world-" names, which the
 *  course backs up (fluent-steps src/lib/backup.ts). "v2": the stations are the course's kinds of song; the note of
 *  the radio before that ("v1": other stations, a shuffle that started on) is read once, for on/off and the strip. */
export const RADIO_STORAGE = "ew-radio-v2";
const RADIO_STORAGE_BEFORE = "ew-radio-v1";

async function fetchJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const r = await fetch(url, { cache: "no-cache", signal });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}

/** The sound of a dial turned between two stations: half a second of quiet static swept upwards, with a faint
 *  whistle. It plays in the game's own audio context beside the music, never holds anything up, and is silent with
 *  the volume at 0 or before the first tap has woken the context. */
let stopTune: (() => void) | undefined;
function tune() {
  stopTune?.();
  const volume = useStore.getState().settings.volume;
  const ctx = audio.context();
  if (!ctx || volume <= 0 || document.hidden || microphoneHandoffState().captures) return;
  if (ctx.state !== "running") { try { void ctx.resume().catch(() => {}); } catch { /* the next tap */ } return; }
  if (!playbackRoute(true)) return;
  try {
    const now = ctx.currentTime, length = 0.55;
    const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = noise;
    band.type = "bandpass"; band.Q.value = 5;
    band.frequency.setValueAtTime(500, now);
    band.frequency.exponentialRampToValueAtTime(2800, now + length);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.07 * volume, now + 0.12);
    gain.gain.linearRampToValueAtTime(0, now + length);
    source.connect(band); band.connect(gain); gain.connect(ctx.destination);
    const whistle = ctx.createOscillator(), soft = ctx.createGain();
    whistle.type = "sine";
    whistle.frequency.setValueAtTime(1900, now);
    whistle.frequency.exponentialRampToValueAtTime(700, now + length * 0.8);
    soft.gain.setValueAtTime(0, now);
    soft.gain.linearRampToValueAtTime(0.006 * volume, now + 0.1);
    soft.gain.linearRampToValueAtTime(0, now + length * 0.8);
    whistle.connect(soft); soft.connect(ctx.destination);
    const release = holdPlaybackRoute();
    const stop = stopTune = () => {
      stopTune = undefined;
      source.onended = null;
      gain.disconnect(); soft.disconnect();
      try { source.stop(); whistle.stop(); } catch { /* The sweep has already ended. */ }
      release();
    };
    source.onended = stop;
    source.start(now); source.stop(now + length);
    whistle.start(now); whistle.stop(now + length);
  } catch { stopTune?.(); }
}

const shelf = typeof window === "undefined" ? null : bookSource();
const bufferRecordings = usesBufferRecordings();
const clips = bufferRecordings ? new BufferOutput(() => audio.context()) : new HtmlOutput();
const hasScenes = typeof window !== "undefined" && VOICES_V2 && playableScenes.length > 0 && (!shelf || shelf.profile === "em-lt");
const talk = shelf || hasScenes ? createTalkChannel(shelf, createBookOutput(bufferRecordings), hasScenes ? new SceneOutput(clips) : undefined) : null;
let extraSpots: RadioSpot[] = [];
let adRadio: typeof import("../content/ads/radio") | undefined;
let preparingAds = false;

export const radio = new Radio({
  books: shelf && talk ? { station: BOOK_STATION, channel: { ...talk, source: shelf } } : undefined,
  scenes: hasScenes && talk ? { station: SCENE_STATION, channel: talk } : undefined,
  config: typeof window === "undefined" ? null : radioConfig(),
  stations: STATIONS,
  output: clips,
  token: filesToken,
  fetchJson,
  volume: () => useStore.getState().settings.volume,
  storageKey: RADIO_STORAGE,
  storageBefore: RADIO_STORAGE_BEFORE,
  favorites: typeof window === "undefined" ? undefined : courseFavorites(),
  tune,
  extraSpots: () => extraSpots,
  spotRecording: (spot) => {
    if (spot.recording && !adRadio?.radioAdAvailable(spot.id)) return null;
    const { voice, text } = spot.recording ?? { voice: RADIO_SPOT_VOICE, text: spot.id };
    const duration = audio.clipDuration(voice, 1, text);
    if (!duration) return null;
    const key = audioKey(voice, 1, text);
    return { spot, url: clipUrl(audio.base, key, audio.repairVersions[key], filesToken()), duration };
  },
});

radio.store.subscribe((state, previous) => {
  if (!state.available) return;
  if (state.on && state.ready && useStore.getState().screen === "play" && !adRadio && !preparingAds) {
    preparingAds = true;
    void import("../content/ads/radio").then(async (module) => {
      extraSpots = await module.loadRadioAds();
      adRadio = module;
    }).catch(() => {}).finally(() => { preparingAds = false; });
  }
  if (state.spot !== previous.spot && (state.spot?.spot.recording || previous.spot?.spot.recording)) {
    adRadio?.broadcastAd(state.spot?.spot.recording ? state.spot.spot.id : undefined);
  }
});

export function useRadio<T>(pick: (s: RadioState) => T): T { return useZustand(radio.store, pick); }

/** The songs of the conversations at a place, the current task's first. */
function songsAt(zone: string): (string | null)[] {
  const here = ROUTE.filter((s) => s.location === zone);
  const task = useStore.getState().hud.objective?.sitId;
  const first = task && SITUATION_BY_ID[task]?.location === zone ? [SITUATION_BY_ID[task]] : [];
  return [...first, ...here].map(songOfSituation);
}

let bound = false;
/** Tie the radio to the game (once; the town's HUD calls it when it first shows). */
export function bindRadio() {
  if (bound || !radio.store.getState().available) return;
  bound = true;
  let conversation = false, volume = useStore.getState().settings.volume, zone = "";
  const game = () => {
    const st = useStore.getState();
    if (st.conv.active !== conversation) {
      conversation = st.conv.active;
      if (conversation) { radio.hold("conversation"); radio.setOpen(false); } else radio.release("conversation");
    }
    if (st.settings.volume !== volume) {
      volume = st.settings.volume;
      if (volume <= 0) stopTune?.();
      radio.volumeChanged();
    }
    if (st.hud.minimap.zone !== zone) { zone = st.hud.minimap.zone; radio.suggest(songsAt(zone)); }
  };
  useStore.subscribe(game);
  // the surf lesson (and its level's choice just before it): the music waits for the whole lesson, not each line
  holdForScenes(radio, () => { const s = useSurf.getState(); return s.active || s.picking; }, [useSurf.subscribe]);
  // a voice that is loading or speaking; one that failed or waits for a tap makes no sound (and may stay so for long)
  const voice = () => { const state = audio.getState(); if (state === "loading" || state === "playing") radio.hold("voice"); else radio.release("voice"); };
  audio.subscribe(voice);
  watchMicrophone((listening) => { if (listening) radio.hold("microphone", true); else radio.release("microphone"); });
  if (microphoneHandoffState().captures) radio.hold("microphone", true);
  // a mini-game's own music (audio.bed): the radio waits until it stops
  audio.subscribeBed((music) => { if (music) radio.hold("bed"); else radio.release("bed"); });
  // the town's quiet loops (the surf, a market's murmur) play lower under the radio's music, and its own far-off
  // notes not at all (audio.ts underRadio)
  const music = () => {
    const { on, held, playing, karaoke } = radio.store.getState();
    if (held || !on || karaoke) stopTune?.();
    audio.underRadio(playing || karaoke?.store.getState().status === "playing");
  };
  let unwatchMusic: (() => void) | undefined;
  radio.store.subscribe((state, previous) => {
    if (state.karaoke !== previous.karaoke) {
      unwatchMusic?.();
      unwatchMusic = state.karaoke?.store.subscribe(music);
    }
    music();
  });
  music();
  // the holds that stand already, before the list arrives and anything could play
  if (useStore.getState().conv.active) { conversation = true; radio.hold("conversation"); }
  voice();
  const visibility = () => {
    if (document.hidden) {
      radio.store.getState().karaoke?.interrupt();
      radio.hold("hidden", true);
    } else radio.release("hidden");
    radio.talk?.player.tick();
  };
  document.addEventListener("visibilitychange", visibility);
  visibility();
  const gesture = () => radio.gesture();
  document.addEventListener("click", gesture, true);
  document.addEventListener("keydown", gesture, true);
  window.addEventListener("pagehide", () => { stopTune?.(); radio.shutdown(); });
  // a heart given or taken back on the course's own Songs page, open in another tab
  window.addEventListener("storage", (e) => { if (!e.key || e.key === FAVORITES_KEY) radio.favoritesChanged(); });
  // the system's media keys and lock-screen buttons go through the radio, so they obey its holds too
  const session = typeof navigator !== "undefined" && "mediaSession" in navigator ? navigator.mediaSession : null;
  if (session) {
    const handle = (action: MediaSessionAction, run: (() => void) | null) => { try { session.setActionHandler(action, run); } catch { /* not offered by this browser */ } };
    const actions = (state: RadioState) => {
      const booth = state.karaoke;
      handle("play", booth ? () => { void booth.resume(); } : () => radio.play());
      handle("pause", booth ? () => booth.pause() : () => radio.pause());
      handle("nexttrack", booth ? null : () => radio.next());
      handle("previoustrack", booth ? null : () => radio.previous());
    };
    let lastTitle = "", lastStation = "";
    const metadata = () => {
      const state = radio.store.getState();
      const booth = state.karaoke?.store.getState();
      const playing = booth ? booth.status === "playing" : state.playing;
      const active = booth ? !!booth.song : state.on;
      const playbackState = playing ? "playing" : active ? "paused" : "none";
      try { if (session.playbackState !== playbackState) session.playbackState = playbackState; } catch { /* Browser-managed state. */ }
      const item = !booth && radio.onBooks ? radio.books?.player.getSnapshot().item as BookItem | null : null;
      const scene = !booth && radio.onScenes ? radio.talk?.player.getSnapshot().item as SceneItem | null : null;
      const title = (booth ? booth.song?.t : scene?.title[bookLocale] ?? item?.chapter.title ?? state.song?.t) ?? "";
      const station = booth ? "" : state.station;
      if (title === lastTitle && station === lastStation) return;
      lastTitle = title;
      lastStation = station;
      try {
        const artist = booth ? "" : radio.onScenes ? SCENE_STATION.name : radio.onBooks ? BOOK_STATION.name : STATIONS.find((x) => x.id === station)?.name;
        session.metadata = title && typeof MediaMetadata !== "undefined"
          ? new MediaMetadata({ title, artist, album: item?.book?.title }) : null;
      } catch { /* no lock-screen card */ }
    };
    let unwatchBooth: (() => void) | undefined;
    actions(radio.store.getState());
    radio.store.subscribe((state, previous) => {
      if (state.karaoke !== previous.karaoke) {
        unwatchBooth?.();
        unwatchBooth = state.karaoke?.store.subscribe(metadata);
        actions(state);
      }
      metadata();
    });
    radio.talk?.player.subscribe(metadata);
    metadata();
  }
  // the power button has no room for words: a radio that can't play says so in a toast, once
  radio.store.subscribe((s, before) => {
    if (s.failed && !before.failed) useStore.getState().toast({ kind: "info", title: "Radijas dabar nepasiekiamas. Pabandyk vėliau." });
  });
  void radio.init().then(() => radio.suggest(songsAt(useStore.getState().hud.minimap.zone)));
}
