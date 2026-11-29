import { PadButton } from "../padButtons";
import type { ModeInput } from "./modes";
import type { GatePacer } from "../road/pacer";
import { create } from "zustand";

export const useHurryHelp = create(() => ({ used: false }));

const left = (keys: Set<string>) => keys.has("arrowleft") || keys.has("a");
const right = (keys: Set<string>) => keys.has("arrowright") || keys.has("d");
const forward = (keys?: Set<string>) => keys?.has("arrowup") || keys?.has("w");

export class WordRideControls {
  private keyLane = 0;
  private keys?: Set<string>;
  private touchLane = 0;
  private padLane = 0;
  // A stick held while entering the ride needs to return to neutral before it can hurry.
  private forwardHeld = true;

  constructor(private nudge: (direction: number) => void, private currentGate: () => GatePacer | undefined) {}

  private hurry() {
    const gate = this.currentGate();
    if (!gate?.hurryAvailable) return;
    gate.hurry();
    useHurryHelp.setState({ used: true });
  }

  key({ key, repeat, keys }: Extract<ModeInput, { kind: "key" }>) {
    const lane = key === "arrowleft" || key === "a" ? -1 : key === "arrowright" || key === "d" ? 1 : 0;
    const up = key === "arrowup" || key === "w";
    if (!lane && !up && key !== "arrowdown" && key !== "s") return false;
    this.keys = keys;
    if (!repeat && !keys.has(key)) {
      if (lane) {
        this.keyLane = lane;
        this.nudge(lane);
      } else if (up) this.hurry();
    }
    keys.add(key);
    return true;
  }

  action(name: string, value?: string | boolean) {
    if (name === "hurry") this.hurry();
    if (name !== "hold-lane" && name !== "step-lane") return;
    const lane = value === "-1" ? -1 : value === "1" ? 1 : 0;
    if (name === "hold-lane") {
      if (lane === this.touchLane) return;
      this.touchLane = lane;
    }
    if (lane) this.nudge(lane);
  }

  pad(pressed: number, held: number) {
    const lane = pressed & PadButton.Left ? -1 : pressed & PadButton.Right ? 1 : 0;
    if (lane) {
      this.padLane = lane;
      this.nudge(lane);
    } else if (!(held & (this.padLane < 0 ? PadButton.Left : PadButton.Right))) this.padLane = 0;
    if (pressed & PadButton.Up) this.hurry();
  }

  releaseTouch() { this.touchLane = 0; }

  step(x: number, y: number) {
    const held = y >= (this.forwardHeld ? 0.25 : 0.48);
    if (held && !this.forwardHeld && !forward(this.keys)) this.hurry();
    this.forwardHeld = held;
    if (this.touchLane || this.padLane) return this.touchLane || this.padLane;
    const keys = this.keys;
    if (keys && this.keyLane) {
      const l = left(keys), r = right(keys);
      if (l && r) return this.keyLane;
      if (!l && !r) this.keyLane = 0;
      // Releasing the newer key does not steer back to an older one still held.
      else return l === (this.keyLane < 0) ? this.keyLane : 0;
    }
    return x;
  }
}
