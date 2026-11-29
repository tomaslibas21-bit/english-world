import { ScrollCue } from "./ScrollCue";
// The scene card's story (src/ui/sceneStoryCore.ts): the intro in Spanish with the learner's language under each chunk
// (the conversation's gloss / IPA toggles), and „Klausyti“ in Spanish, in the learner's language or in both, at the
// conversation's pace.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useStore } from "../state/store";
import { audio } from "../game/audio";
import { Interlinear } from "./Interlinear";
import { Icon } from "./icons";
import { StoryPlayer, loadStories, storiesLoaded, storyAudible, storySentence, storySteps, type StoryLine, type StoryMode } from "./sceneStoryCore";
import { L, HL, TL } from "./i18n";
import "./sceneStory.css";

const modes = (): { mode: StoryMode; label: string; title: string }[] => [
  { mode: "target", label: TL.toUpperCase(), title: L("Klausyti ispaniškai") },
  { mode: "native", label: HL.toUpperCase(), title: L("Klausyti lietuviškai") },
  { mode: "both", label: `${TL.toUpperCase()} + ${HL.toUpperCase()}`, title: L("Klausyti abiem kalbomis: kiekvienas sakinys ispaniškai, tada lietuviškai") },
];
const MODE_KEY = "ew-scene-story-mode";
const savedMode = (): StoryMode => {
  try { const m = localStorage.getItem(MODE_KEY); if (m === "target" || m === "native" || m === "both") return m; } catch { /* private mode */ }
  return "target";
};

/** The story lines of a situation, once loaded (undefined: none or not yet). */
export function useStory(sitId: string): StoryLine[] | undefined {
  const [lines, setLines] = useState(() => storiesLoaded()?.[sitId]);
  useEffect(() => {
    let live = true;
    loadStories().then((t) => { if (live) setLines(t[sitId]); }, () => {});
    return () => { live = false; };
  }, [sitId]);
  return lines;
}

/** The manifest arrives after the first frame: re-check the clips when the audio system's state changes. */
const subscribe = (cb: () => void) => audio.subscribe(cb);

export function SceneStory({ lines, onPlayer }: { lines: StoryLine[]; onPlayer?: (p: StoryPlayer) => void }) {
  const lt = useStore((s) => s.settings.lt);
  const ipa = useStore((s) => s.settings.ipa);
  const nat = useStore((s) => s.settings.ltNatural);
  const slow = useStore((s) => s.conv.slowMode || s.settings.slowVoice);
  const gender = useStore((s) => s.progress.profile?.gender) ?? "m";
  const [mode, setMode] = useState<StoryMode>(savedMode);
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  useSyncExternalStore(subscribe, audio.getState);
  const sentences = useMemo(() => lines.map((l) => storySentence(l, gender)), [lines, gender]);
  const player = useMemo(() => new StoryPlayer(audio, (step) => { setCurrent(step ? step.line : null); setPlaying(!!step); }), []);
  useEffect(() => { onPlayer?.(player); }, [player, onPlayer]);
  useEffect(() => () => player.stop(), [player]); // leaving the card ends the story at once
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { // keep the sentence being read in view
    if (current == null) return;
    box.current?.querySelector<HTMLElement>(`[data-line="${current}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [current]);
  const MODES = useMemo(modes, []);
  // a few manifest lookups: cheap enough to redo on every render (the manifest can arrive after the card)
  const audible = MODES.filter((m) => storyAudible(audio, lines, m.mode, gender)).map((m) => m.mode);
  const choose = (m: StoryMode) => {
    setMode(m);
    try { localStorage.setItem(MODE_KEY, m); } catch { /* private mode */ }
    if (player.playing) void player.play(storySteps(lines, m, gender, current ?? 0), slow);
  };
  const shown = audible.includes(mode) ? mode : audible[0];
  const toggle = () => {
    if (player.playing) { player.stop(); return; }
    audio.unlock();
    if (shown) void player.play(storySteps(lines, shown, gender), slow);
  };
  return <div className="scene-story">
    <ScrollCue className="scene-story-reading"><div className="scene-story-lines" data-scroll-content ref={box} tabIndex={0}>
      {sentences.map((s, i) => <div key={i} data-line={i} className={"scene-story-line" + (current === i ? " on" : "")} aria-current={current === i || undefined}>
        <Interlinear s={s} lt={lt} ipa={ipa} nat={nat} natTip highlight={current === i} />
      </div>)}
    </div></ScrollCue>
    {shown && <div className="scene-story-play" role="group" aria-label={L("Klausyti scenos")}>
      <button className={"btn small scene-story-toggle" + (playing ? " on" : "")} onClick={toggle} aria-pressed={playing}>
        <Icon name={playing ? "stop" : "headphones"} size={18} />{playing ? L("Sustabdyti") : L("Klausyti")}
      </button>
      {audible.length > 1 && <div className="scene-story-modes">
        {MODES.filter((m) => audible.includes(m.mode)).map((m) => <button key={m.mode} className={"toggle" + (shown === m.mode ? " on" : "")}
          onClick={() => choose(m.mode)} aria-pressed={shown === m.mode} title={m.title} aria-label={m.title}>{m.label}</button>)}
      </div>}
    </div>}
  </div>;
}
