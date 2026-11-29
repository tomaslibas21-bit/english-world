export type WordRideAction = (action: string, value?: string) => void;

export class WordRideSwipe {
  private origin?: { x: number; y: number };

  constructor(private act: WordRideAction) {}

  start(x: number, y: number) { this.origin = { x, y }; }
  cancel() { this.origin = undefined; }

  move(x: number, y: number) {
    if (!this.origin) return;
    const dx = x - this.origin.x, dy = y - this.origin.y;
    const across = Math.abs(dx), vertical = Math.abs(dy);
    if (Math.max(across, vertical) < 32) return;
    if (across >= 1.15 * vertical) this.act("step-lane", dx < 0 ? "-1" : "1");
    else if (vertical >= 1.15 * across) {
      if (dy < 0) this.act("hurry");
    } else return;
    this.cancel();
  }
}
