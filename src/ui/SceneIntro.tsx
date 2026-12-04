import { ScrollCue } from "./ScrollCue";
// The scene card shown before the first line.
import { useEffect, useRef } from "react";
import { audio } from "../game/audio";
import { useStore } from "../state/store";
import type { SituationDef } from "../content/types";
import { NPCS } from "../content/npcs";
import { Icon } from "./icons";
import { genderChoice } from "../convo/lt-morph";
import { SceneStory, useStory } from "./SceneStory";

export function SceneIntro({ sit }: { sit: SituationDef }) {
  const open = useStore((s) => s.conv.introOpen);
  const run = useStore((s) => s.conv.run);
  const npc = useStore((s) => NPCS[s.conv.hostId]);
  const gender = useStore((s) => s.progress.profile?.gender) ?? "m";
  const introOverride = useStore((s) => s.conv.introOverride);
  const start = useRef<HTMLButtonElement>(null);
  // the intro in English, read aloud on request (src/ui/sceneStoryCore.ts); an intro written for one case (introOverride) stays as it is
  const story = useStory(sit.id);
  useEffect(() => { if (open) start.current?.focus({ preventScroll: true }); }, [open, run]);
  if (!open) return null;
  const authoredIntro = introOverride ?? sit.intro;
  const intro = authoredIntro?.trim() ? authoredIntro : undefined;
  const close = () => {
    const state = useStore.getState();
    audio.warmFirstMicrophone(state.settings.volume);
    state.setConv({ introOpen: false });
  };
  return <div className="scene-intro" data-pad-scope="intro" role="region" aria-label="Scena">
    <div className="scene-intro-head"><b>{intro ? "Scena" : sit.title.lt || sit.title.en}</b>
      <button className="close-x" data-pad-back onClick={close} aria-label="Uždaryti sceną"><Icon name="close" size={18} /></button>
    </div>
    {intro && story && !introOverride ? <SceneStory lines={story} /> : <ScrollCue className="scene-intro-reading"><div className="scene-intro-description" data-scroll-content tabIndex={0}>
      {intro ? <p>{sceneText(intro, gender)}</p> : <>
        {npc && <p>{npc.name}</p>}
        {sit.goal && <p>{sceneText(sit.goal, gender)}</p>}
      </>}
    </div></ScrollCue>}
    <button ref={start} className="btn small scene-start" data-pad-default onClick={close}>Pradėti</button>
  </div>;
}

/** The intro as this learner reads it: a role written for both ("{m:virėjas|f:virėja}") in the learner's gender. */
export const sceneText = (intro: string, gender: "m" | "f") => genderChoice(intro, gender);
