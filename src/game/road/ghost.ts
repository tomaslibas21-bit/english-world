import type { PlayWay } from "./save";
import { DRIVE_SECONDS } from "./pacer";

export type Pose = [distance: number, lateral: number, height: number, heading: number];
export type BestRun = { points: number; frames: Pose[] };
type StoragePort = Pick<Storage, "getItem" | "setItem">;

const storageKey = (edition: string, mode: "road" | "sea", way: PlayWay) =>
  `english-world-${mode}-v1:${edition}${way === "phrases" ? ":phrases" : ""}`;
const SAMPLE = 0.1;
const MAX_FRAMES = Math.floor((DRIVE_SECONDS + 30) / SAMPLE) + 1;

export function readBest(edition: string, storage?: StoragePort, mode: "road" | "sea" = "road", way: PlayWay = "words"): BestRun | undefined {
  try {
    const best: BestRun = JSON.parse((storage ?? localStorage).getItem(storageKey(edition, mode, way)) ?? "null");
    if (best && Number.isFinite(best.points) && best.points > 0 && Array.isArray(best.frames)
        && best.frames.length <= MAX_FRAMES && best.frames.every((frame) => Array.isArray(frame) && frame.length === 4 && frame.every(Number.isFinite))) return best;
  } catch { /* Storage can be unavailable. */ }
}

export function saveBest(edition: string, run: BestRun, previous?: BestRun, storage?: StoragePort, mode: "road" | "sea" = "road", way: PlayWay = "words") {
  if (run.points <= Math.max(previous?.points ?? 0, readBest(edition, storage, mode, way)?.points ?? 0)) return false;
  try { (storage ?? localStorage).setItem(storageKey(edition, mode, way), JSON.stringify(run)); }
  catch { /* The current mode still keeps its best run in memory. */ }
  return true;
}

export class GhostRecorder {
  readonly frames: Pose[] = [];
  private previous: Pose = [0, 0, 0, 0];
  private time = 0;

  sample(time: number, pose: Pose) {
    while (this.frames.length < MAX_FRAMES && this.frames.length * SAMPLE <= time + 1e-8) {
      const at = this.frames.length * SAMPLE;
      const alpha = time > this.time ? Math.max(0, Math.min(1, (at - this.time) / (time - this.time))) : 1;
      this.frames.push(blend(this.previous, pose, alpha));
    }
    for (let i = 0; i < 4; i++) this.previous[i] = pose[i];
    this.time = time;
  }
}

function blend(a: Pose, b: Pose, t: number, out: Pose = [0, 0, 0, 0]): Pose {
  for (let i = 0; i < 4; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  return out;
}

export function ghostAt(frames: Pose[], time: number, out?: Pose) {
  const sample = time / SAMPLE, i = Math.floor(sample);
  const a = frames[i];
  return a && blend(a, frames[i + 1] ?? a, sample - i, out);
}
