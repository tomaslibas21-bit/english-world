import { ScrollCue } from "./ScrollCue";
// The scene card the learner dismisses before the first line.
import { useEffect, useLayoutEffect, useRef } from "react";
import { audio } from "../game/audio";
import { useStore } from "../state/store";
import type { SituationDef } from "../content/types";
import { NPCS } from "../content/npcs";
import { Icon } from "./icons";
import { L } from "./i18n";
import { EDITION } from "../edition";
import { SceneStory, useStory } from "./SceneStory";
import { genderChoice } from "../convo/lt-morph";

export function SceneIntro({ sit }: { sit: SituationDef }) {
  const open = useStore((s) => s.conv.introOpen);
  const run = useStore((s) => s.conv.run);
  const npc = useStore((s) => NPCS[s.conv.hostId]);
  const gender = useStore((s) => s.progress.profile?.gender) ?? "m";
  const intro = useStore((s) => s.conv.introOverride) ?? sit.intro;
  const start = useRef<HTMLButtonElement>(null);
  const description = useRef<HTMLDivElement>(null);
  // the intro in Spanish, read aloud on request (src/ui/sceneStoryCore.ts); an intro written for one case (introOverride) stays as it is
  const story = useStory(sit.id);
  const introOverride = useStore((s) => s.conv.introOverride);
  useEffect(() => { if (open) start.current?.focus({ preventScroll: true }); }, [open, run]);
  useLayoutEffect(() => {
    const prose = description.current;
    if (!open || !prose?.parentElement) return;
    const reading = prose.parentElement;
    const lastParagraph = prose.lastElementChild;
    const updateLowerEdge = () => {
      const visibleBottom = prose.getBoundingClientRect().top + prose.clientTop + prose.clientHeight;
      reading.toggleAttribute("data-more-below",
        lastParagraph !== null && lastParagraph.getBoundingClientRect().bottom > visibleBottom + 1);
    };
    const measure = () => {
      // Compare against the grid row so rounding down the scrollport does not keep overflow enabled after a resize.
      const borders = prose.offsetHeight - prose.clientHeight;
      reading.toggleAttribute("data-overflow", prose.scrollHeight + borders > reading.clientHeight);
      updateLowerEdge();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(reading);
    observer.observe(prose);
    for (const paragraph of prose.children) observer.observe(paragraph);
    prose.addEventListener("scroll", updateLowerEdge, { passive: true });
    return () => {
      observer.disconnect();
      prose.removeEventListener("scroll", updateLowerEdge);
    };
  }, [open, run, intro, npc, gender, sit.goal, story]);
  if (!open) return null;
  const close = () => {
    const state = useStore.getState();
    audio.warmFirstMicrophone(state.settings.volume);
    state.setConv({ introOpen: false });
  };
  return <div className="scene-intro" data-pad-scope="intro" role="region" aria-label={L("Scena")}>
    <div className="scene-intro-head"><b>{intro ? L("Scena") : sit.title.lt || sit.title.en}</b>
      <button className="close-x" data-pad-back onClick={close} aria-label={L("Uždaryti sceną")}><Icon name="close" size={18} /></button>
    </div>
    {intro && story && !introOverride ? <SceneStory lines={story} /> : <ScrollCue className="scene-intro-reading">
      <div ref={description} className="scene-intro-description" data-scroll-content tabIndex={0}>
        {intro ? <p lang={EDITION.helper}>{sceneText(intro, gender)}</p> : <>
          {npc && <p>{npc.name}</p>}
          {sit.goal && <p lang={EDITION.helper}>{sceneText(sit.goal, gender)}</p>}
        </>}
      </div>
    </ScrollCue>}
    <button ref={start} className="btn scene-start" data-pad-default onClick={close}>{L("Pradėti")}</button>
  </div>;
}

/** The intro as this learner reads it: a role written for both ("{m:virėjas|f:virėja}") in the learner's gender. */
export const sceneText = (intro: string, gender: "m" | "f") => genderChoice(intro, gender);
