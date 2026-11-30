export const SEAT_TOLERANCE = 2;
export const GLIDE_MS = 220;

export function shelfIndex(index: number, count: number) {
  return Math.max(0, Math.min(count - 1, index));
}

export function nearestCover(left: number, step: number, count: number) {
  return shelfIndex(Math.round(left / step), count);
}

export function coverSettled(left: number, step: number, index: number) {
  return Math.abs(left - step * index) <= SEAT_TOLERANCE;
}

export function jacketWindow(index: number, count: number, budget: number) {
  const first = Math.max(0, Math.min(count - budget, index - Math.floor((budget - 1) / 2)));
  return { first, end: Math.min(count, first + budget) };
}

export function coverScale(offset: number) {
  return 1 - 0.06 * Math.min(1, Math.abs(offset));
}

export function glideProgress(elapsed: number) {
  const remaining = 1 - Math.min(1, Math.max(0, elapsed / GLIDE_MS));
  return 1 - remaining ** 3;
}

export function wheelStep(dx: number, dy: number, mode: number, legacyY = 0) {
  // Horizontal and small fractional pixel deltas are native trackpad input.
  if (Math.abs(dx) >= 1 || !dy) return 0;
  const detent = mode !== 0 || Number.isInteger(dy) &&
    (Math.abs(dy) >= 80 || Math.abs(legacyY) >= 120 && legacyY % 120 === 0);
  return detent ? Math.sign(dy) : 0;
}
