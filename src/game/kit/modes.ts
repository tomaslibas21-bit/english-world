import type { PadScope } from "../gamepad";

export type CleanScreen = "menu" | "overlay" | "world";
export interface ModeScreen { kind: Exclude<CleanScreen, "world">; id: string; exitLabel?: string }

export type ModeInput =
  | { kind: "key"; key: string; repeat: boolean; keys: Set<string>; held?: ReadonlySet<string>; shift?: boolean }
  | { kind: "interact" | "tap" | "jump" };

export interface ModeFrame {
  dt: number;
  /** Visible, unpaused seconds since the previous frame, before the physics step is capped. */
  visibleDt?: number;
  time: number;
  x: number;
  y: number;
  brake: boolean;
  blocked: boolean;
}

export interface ModePrompt {
  distance: number;
  label: string;
  touchLabel?: string;
  hint?: string;
  foldTask?: boolean;
  anchor?: { x: number; y: number; z: number };
  kind: "surf" | "taxi" | "barista" | "gofish" | "billiards" | "arcade" | "gym" | "cinema" | "karaoke";
}

export interface GameMode extends PadScope {
  id: string;
  readonly active: boolean;
  readonly modal?: boolean;
  readonly indoorPrompt?: boolean;
  readonly cleanScreen: CleanScreen;
  /** The radio plays on while this mode runs (the arcade menu, karaoke, the library's reading seat). Every other mode
   *  talks, so the radio waits for the whole scene and comes back after it, as after a conversation, not between
   *  each line (ModeRegistry's scene hold; owner, 27 Nov 2026). */
  readonly keepsRadio?: boolean;
  readonly exitLabel?: string;
  readonly camera?: "stage" | "talk" | "follow";
  readonly conversation?: { situation: string; label: string; labelEn?: string; option?: string };
  available?(): boolean;
  ownsNpc?(id: string): boolean;
  allowsRideHints?(): boolean;
  start(option?: string): boolean;
  update(frame: ModeFrame): void;
  tick?(dt: number, outdoors: boolean): void;
  input(input: ModeInput): boolean;
  prompt?(x: number, z: number): ModePrompt | null;
  event?(name: string, data: unknown): string | undefined;
  action?(name: string, value?: string | boolean): void;
  exit(immediate: boolean): void;
  dispose(): void;
}

export class ModeRegistry {
  private modes = new Map<string, GameMode>();
  private selected: GameMode | null = null;
  private screenBefore: ModeScreen | null | undefined;
  private queued: { id: string; option?: string } | null = null;

  private sceneHeld = false;

  /** `scene(true)` when a mode that talks is engaged, `scene(false)` when it is over (GameMode.keepsRadio). */
  constructor(private screen: { read(): ModeScreen | null; set(value: ModeScreen | null): void },
    private scene?: (holding: boolean) => void) {}

  private syncScene() {
    const holding = !!this.selected && !this.selected.keepsRadio;
    if (holding === this.sceneHeld) return;
    this.sceneHeld = holding;
    this.scene?.(holding);
  }

  register(mode: GameMode | null) {
    if (mode) this.modes.set(mode.id, mode);
  }

  get(id: string) { return this.modes.get(id); }
  get active() { return this.selected?.active ? this.selected : null; }
  get modal() { return !!this.selected?.modal; }
  get engaged() { return this.selected !== null; }
  get world() { return this.selected?.cleanScreen === "world"; }

  start(id: string, option?: string) {
    const mode = this.get(id);
    if (!mode || (this.selected && this.selected !== mode)) return false;
    this.selected = mode;
    const started = mode.start(option);
    if (!started && !mode.active && !mode.modal) this.left(id);
    else this.syncScene();
    return started;
  }

  owns(id: string) { return this.selected?.id === id; }

  entered(id: string) {
    if (this.selected?.id !== id || this.screenBefore !== undefined) return;
    this.screenBefore = this.screen.read();
    const { cleanScreen, exitLabel } = this.selected;
    if (cleanScreen !== "world") this.screen.set({ kind: cleanScreen, id, exitLabel });
  }

  left(id: string) {
    if (this.selected?.id !== id) return;
    this.selected = null;
    if (this.screenBefore !== undefined) {
      this.screen.set(this.screenBefore);
      this.screenBefore = undefined;
    }
    this.syncScene();
  }

  input(input: ModeInput) { return this.selected?.input(input) ?? false; }
  update(frame: ModeFrame) { this.active?.update(frame); }
  tick(dt: number, outdoors: boolean) {
    for (const mode of this.modes.values()) mode.tick?.(dt, outdoors && !this.active);
  }

  prompt(x: number, z: number, nearerThan: number, indoors = false) {
    let result: (ModePrompt & { id: string }) | null = null;
    for (const mode of this.modes.values()) {
      if (!!mode.indoorPrompt !== indoors) continue;
      const prompt = mode.prompt?.(x, z);
      if (prompt && prompt.distance < (result?.distance ?? nearerThan)) result = { ...prompt, id: mode.id };
    }
    return result;
  }

  offer(situation: string) {
    for (const mode of this.modes.values()) {
      const offer = mode.conversation;
      if (offer?.situation !== situation || !(mode.available?.() ?? true)) continue;
      return { id: mode.id, label: offer.label, ...(offer.labelEn && { labelEn: offer.labelEn }) };
    }
    return null;
  }

  event(name: string, data: unknown) {
    for (const mode of this.modes.values()) {
      const option = mode.event?.(name, data);
      if (option !== undefined) this.queued = { id: mode.id, option };
    }
  }

  queue(id: string) {
    const mode = this.get(id);
    if (!mode || !(mode.available?.() ?? true)) return false;
    if (this.queued?.id !== id) this.queued = { id, option: mode.conversation?.option };
    return true;
  }

  launchQueued() {
    const queued = this.queued;
    this.queued = null;
    if (queued) this.start(queued.id, queued.option);
  }

  cancelQueued() { this.queued = null; }

  exit(immediate = false) {
    const mode = this.selected;
    if (!mode) return;
    mode.exit(immediate);
    if (immediate || !mode.active) this.left(mode.id);
  }

  dispose() {
    this.exit(true);
    for (const mode of this.modes.values()) mode.dispose();
    this.modes.clear();
    this.cancelQueued();
  }
}
