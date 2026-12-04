export function estimatedSpeech(text: string) {
  return 1.1 + 0.045 * Array.from(text).length;
}

export function readingHold(text: string, translation = "") {
  return Math.max(5, 2.5 + 0.06 * (Array.from(text).length + Array.from(translation).length));
}

/**
 * Lifetime and tap policy for incidental speech, subtitles and future animal sounds.
 * Times use seconds from the caller's clock. Track actual playback when available,
 * otherwise the speech estimate applies. The first tap reveals and pins, the next
 * dismisses. Saving a phrase is a separate action.
 */
export class PassingLine {
  private voiceEnd: number;
  private shownAt: number;
  private version = 0;
  private listeners = new Set<() => void>();
  pinned = false;
  dismissed = false;

  constructor(readonly text: string, readonly translation: string, readonly start: number,
    public translated = false, private minimumHold = 0) {
    this.voiceEnd = start + estimatedSpeech(text);
    this.shownAt = start;
  }

  get hold() { return Math.max(this.minimumHold, readingHold(this.text, this.translated ? this.translation : "")); }
  get end() { return this.dismissed ? -Infinity : this.pinned ? Infinity : Math.max(this.voiceEnd, this.shownAt) + this.hold; }
  remaining(at: number) { return Math.max(0, this.end - at); }
  expired(at: number) { return at >= this.end; }

  // Toast queues call this when a line becomes visible, including after a hidden panel.
  show(at: number) { this.shownAt = at; }
  waitForVoice() { this.voiceEnd = Infinity; }
  finishVoice(completed: boolean, at: number) {
    if (this.dismissed) return;
    this.voiceEnd = completed ? at : this.start + estimatedSpeech(this.text);
    this.changed();
  }
  trackVoice(playback: Promise<boolean> | undefined, clock: () => number) {
    if (!playback) return;
    this.waitForVoice();
    void playback.then((completed) => this.finishVoice(completed, clock()), () => this.finishVoice(false, clock()));
  }

  tap(): "pin" | "dismiss" {
    if (this.pinned || this.dismissed) { this.dismiss(); return "dismiss"; }
    this.pinned = this.translated = true;
    this.changed();
    return "pin";
  }
  hideTranslation() {
    if (!this.translated) return;
    this.translated = false;
    this.changed();
  }
  dismiss() { this.dismissed = true; this.changed(); }
  private changed() { this.version++; for (const listener of this.listeners) listener(); }
  snapshot = () => this.version;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
}
