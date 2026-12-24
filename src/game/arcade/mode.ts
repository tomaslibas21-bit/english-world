import { L } from "../../ui/i18n";
import { useStore } from "../../state/store";
import { create } from "zustand";
import { audio } from "../audio";
import type { GameMode, ModeInput } from "../kit/modes";
import type { ModeHost } from "../kit/host";
import { CABINETS, cabinetNear, cabinetPoint, cabinetPose, TOWN_GAMES, type TownGame, type Cabinet } from "./cabinets";
import { arcadeRecord, compareArcadeRecord, type ArcadeRecordChange } from "./records";

type Menu = {
  cabinet: Cabinet | null;
  playing: Cabinet | null;
  page: "featured" | "list" | "detail";
  selected: TownGame | null;
  selection: number;
  handoff: "waiting" | "fitted" | null;
  launchValue: string | number | null;
  change: ArcadeRecordChange | null;
};
export const useArcade = create<Menu>(() => ({
  cabinet: null, playing: null, page: "featured", selected: null, selection: 0, handoff: null, launchValue: null, change: null,
}));
/** What a picture of the arcade has to know (src/game/real/games/arcade.ts); `starting`: its drive is being fetched. */
export interface ArcadeView { cabinet: Cabinet; page: Menu["page"]; selected: TownGame | null; count: number; record: string | number; change: ArcadeRecordChange | null; starting: boolean }
/** Another look may have the learner step up to the machine as its menu opens. */
export const CABINET_LOOK: { stepUp?: boolean } = {};
export const RETURN_TO_ARCADE = L("Grįžti prie automatų");

export class ArcadeMode implements GameMode {
  readonly id = "arcade";
  // (the menu keeps the radio; a cabinet game holds it with "arcade")
  readonly keepsRadio = true;
  readonly indoorPrompt = true;
  readonly cleanScreen = "menu";
  private cabinet: Cabinet | null = null;
  private returnTo: { id: Cabinet; value: string | number } | null = null;
  private returning = false;
  private launchLocked = false;

  constructor(private host: ModeHost, private room: {
    here(): boolean;
    place(pose: ReturnType<typeof cabinetPose>): void;
    start(id: string, option?: string): boolean;
    holdRadio(playing: boolean): void;
    refocus(): void;
    visit(id: TownGame): void;
  }) {}

  get active() { return this.cabinet !== null; }
  view(): ArcadeView | null {
    const id = this.cabinet ?? this.returnTo?.id, { page, selected, selection, change } = useArcade.getState();
    return id ? { cabinet: id, page, selected, count: selection, record: arcadeRecord(id, useStore.getState().progress).value, change, starting: !this.cabinet } : null;
  }

  prompt(x: number, z: number) {
    const near = this.room.here() && cabinetNear(x, z);
    if (!near) return null;
    const cabinet = CABINETS[near.id];
    return { distance: near.distance, kind: "arcade" as const, label: cabinet.title, hint: L("Pasirinkti žaidimą"),
      anchor: { ...cabinetPoint(near.id, 0, 0.43), y: 1.05 } };
  }

  start() {
    if (this.active || !this.room.here() || !this.host.canStart(true)) return false;
    const { x, z } = this.host.player().root.position;
    const near = cabinetNear(x, z);
    if (!near) return false;
    this.cabinet = near.id;
    this.host.prepare();
    useArcade.setState({ cabinet: near.id, page: "featured", selected: null, selection: 0, change: null });
    this.host.entered(this.id);
    if (CABINET_LOOK.stepUp && !this.returning) this.room.place(cabinetPose(near.id));
    if (!this.returning) audio.sfx("pop", 0.45);
    return true;
  }

  update() {}
  input(input: ModeInput) {
    if (input.kind === "key" && input.key === "escape") {
      if (!input.repeat) this.exit();
      return true;
    }
    if (input.kind === "key" && (input.key === "arrowup" || input.key === "arrowdown")) {
      if (!input.repeat && this.cabinet) {
        const games = TOWN_GAMES[this.cabinet];
        const { page, selected } = useArcade.getState();
        const step = input.key === "arrowdown" ? 1 : -1;
        const current = selected && page !== "featured" ? games.indexOf(selected) : step === 1 ? -1 : games.length;
        this.action("select", games[current + step]);
      }
      return true;
    }
    if (input.kind === "key" && input.repeat && ["enter", " "].includes(input.key)) return true;
    return input.kind !== "key";
  }

  private back() {
    const { page } = useArcade.getState();
    if (page === "featured") this.exit();
    else useArcade.setState({ page: page === "detail" ? "list" : "featured" });
  }

  action(name: string, value?: string | boolean) {
    const id = this.cabinet;
    if (!id) return;
    const { selected, page, selection } = useArcade.getState();
    const games = TOWN_GAMES[id];
    if (name === "exit") return this.exit();
    if (name === "back") return this.back();
    if (name === "collapse" && page === "detail") {
      useArcade.setState({ page: "list" });
      return;
    }
    if (name === "list") {
      useArcade.setState({ page: "list", selected: selected ?? games[0] });
      return;
    }
    if (name === "confirm") {
      this.action(page === "detail" && selected === value ? "visit" : "select", value);
      return;
    }
    if (name === "select") {
      const next = games.find((item) => item === value);
      if (!next || (next === selected && page === "detail")) return;
      if (!audio.sample("arcadeSelect", 0.30)) audio.sfx("tick", 0.30);
      useArcade.setState({ page: "detail", selected: next, selection: selection + 1 });
      return;
    }
    if (name === "visit" && selected && page === "detail" && (value === undefined || value === selected)) {
      this.close();
      this.room.visit(selected);
      return;
    }
    if (name !== "play" || this.launchLocked) return;
    const valueBefore = arcadeRecord(id, useStore.getState().progress).value;
    this.returnTo = { id, value: valueBefore };
    this.room.holdRadio(true);
    useArcade.setState({ playing: id, handoff: id === "billiards" ? "waiting" : null,
      launchValue: id === "billiards" ? valueBefore : null });
    this.close();
    if (this.room.start(id, "cabinet")) {
      if (!audio.sample("arcadeLaunch", 0.45)) audio.sfx("coin", 0.45);
    } else {
      this.launchLocked = true;
      queueMicrotask(() => { this.launchLocked = false; });
      this.returnedFrom(id);
    }
  }

  returnedFrom(id: string) {
    const before = this.returnTo;
    if (!before || before.id !== id) return;
    this.forgetReturn();
    if (!this.room.here() || !this.host.canStart(true)) return;
    const change = compareArcadeRecord(before.id, before.value, arcadeRecord(before.id, useStore.getState().progress).value);
    this.room.place(cabinetPose(before.id));
    this.returning = true;
    try {
      if (this.room.start(this.id)) useArcade.setState({ change });
    } finally {
      this.returning = false;
    }
  }

  forgetReturn() {
    if (!this.returnTo) return;
    this.returnTo = null;
    this.room.holdRadio(false);
    useArcade.setState({ playing: null, handoff: null, launchValue: null });
  }

  private close() {
    this.cabinet = null;
    useArcade.setState({ cabinet: null, change: null });
    this.host.left(this.id);
  }

  exit() {
    if (!this.active) return;
    this.close();
    this.room.refocus();
  }

  dispose() { this.forgetReturn(); this.exit(); }
}
