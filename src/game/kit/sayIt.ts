import { createSpeechAttempt, hasNegation, speechSupported, type Verdict } from "../../convo/speech";
import { useStore } from "../../state/store";
import { audio } from "../audio";

import type { SayItTarget, SayItBonus } from "./sayItWords";
export { sayItWords, type SayItBonus, type SayItTarget } from "./sayItWords";

type SayItFeedback = "hit" | "miss" | "nothing" | "error" | "denied";
type SayItStatus = "idle" | "listening" | SayItFeedback;

export class SayItCue {
  private status: SayItStatus = "idle";
  private listeners = new Set<() => void>();
  private attempt?: ReturnType<typeof createSpeechAttempt>;
  private feedback?: ReturnType<typeof setTimeout>;
  private closed = false;
  private credited = new Set<SayItBonus>();

  constructor(private targets: SayItBonus[], private award: () => void) {}

  getSnapshot = () => this.status;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private set(status: SayItStatus) {
    this.status = status;
    this.listeners.forEach((listener) => listener());
  }

  cancel = () => {
    this.attempt?.dispose();
    this.attempt = undefined;
    if (this.status === "listening") this.set("idle");
  };

  close() {
    this.closed = true;
    this.cancel();
    clearTimeout(this.feedback);
  }

  toggle = () => {
    if (this.closed || !speechSupported()) return;
    if (this.attempt) { this.cancel(); return; }
    const targets = this.availableTargets();
    if (!targets.length) return;
    clearTimeout(this.feedback);
    const show = (status: SayItFeedback) => {
      this.attempt?.dispose();
      this.attempt = undefined;
      this.set(status);
      this.feedback = setTimeout(() => this.set("idle"), 1550);
    };
    const attempt = createSpeechAttempt({
      phrases: targets.flatMap((target) => target.phrases), lang: targets[0].lang,
      preferLocal: useStore.getState().settings.onDevice,
      evaluate: (text) => {
        const verdicts = targets.map((target) => target.evaluate(text));
        return verdicts.includes("complete") ? "complete" : verdicts.includes("prefix") ? "prefix" : "none";
      },
      timing: { finishedAnswer: 300, unclear: 650, interimStable: 550 },
      onUpdate: ({ status }) => {
        if (this.attempt !== attempt) return;
        if (status === "nothing" || status === "error" || status === "denied") show(status);
      },
      onCommit: (text, alternatives) => {
        if (this.attempt !== attempt) return;
        const negated = hasNegation(text);
        const accepted = [text, ...alternatives].filter((heard) => !negated || hasNegation(heard));
        const hit = targets.find((target) => target.available?.() !== false
          && accepted.some((heard) => target.evaluate(heard) === "complete"));
        if (hit) {
          this.credited.add(hit);
          audio.sfx("sparkle"); // the bonus: a bright little chime (recorded; silent until loaded)
          this.award();
          hit.onAward?.();
        }
        show(hit ? "hit" : "miss");
      },
    });
    this.attempt = attempt;
    this.set("listening");
    attempt.start();
  };

  private availableTargets() {
    return this.targets.filter((target) => !this.credited.has(target) && target.available?.() !== false);
  }

  get awarded() { return this.availableTargets().length === 0; }
}

/** One count per round, with at most one live cue and one credit for each cue. */
export class SayItRound {
  private cue?: SayItCue;
  private total = 0;

  get count() { return this.total; }
  get result(): { said?: number } { return this.total ? { said: this.total } : {}; }

  open(target: SayItBonus, ...alternatives: SayItBonus[]) {
    this.close();
    return this.cue = new SayItCue([target, ...alternatives], () => { this.total++; });
  }

  close() {
    this.cue?.close();
    this.cue = undefined;
  }
}
