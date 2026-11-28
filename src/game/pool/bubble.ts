type Point = { x: number; y: number };
type Size = { width: number; height: number };
export type BubbleRect = Point & Size;
type Side = "above" | "right" | "left" | "below";

const margin = 10;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));
const overlaps = (first: BubbleRect, second: BubbleRect) =>
  first.x < second.x + second.width && first.x + first.width > second.x
  && first.y < second.y + second.height && first.y + first.height > second.y;

export function placePoolBubble(head: Point, size: Size, viewport: Size, obstacles: readonly BubbleRect[], preferSide = false) {
  const { width, height } = size;
  const x = clamp(head.x - width / 2, margin, viewport.width - width - margin);
  const y = clamp(head.y - height / 2, margin, viewport.height - height - margin);
  const above = { x, y: head.y - height - 8, side: "above" } as const;
  const right = { x: head.x + 23, y, side: "right" } as const;
  const left = { x: head.x - width - 23, y, side: "left" } as const;
  const below = { x, y: head.y + 34, side: "below" } as const;
  const sides = head.x < viewport.width / 2 ? [left, right] : [right, left];
  const candidates = preferSide ? [...sides, above, below] : [above, ...sides, below];
  const fits = (point: Point) => point.x >= margin && point.y >= margin
    && point.x + width <= viewport.width - margin && point.y + height <= viewport.height - margin
    && !obstacles.some((obstacle) => overlaps({ ...point, width, height }, obstacle));

  const closest = candidates.find(fits);
  if (closest) return closest;

  // If several HUD elements meet the head, slide along the nearest free side.
  const alternatives: (Point & { side: Side })[] = [];
  for (const obstacle of obstacles) {
    for (const side of sides) {
      alternatives.push({ ...side, y: obstacle.y - height - 1 }, { ...side, y: obstacle.y + obstacle.height + 1 });
    }
    for (const side of [above, below]) {
      alternatives.push({ ...side, x: obstacle.x - width - 1 }, { ...side, x: obstacle.x + obstacle.width + 1 });
    }
  }
  const distance = (point: Point) => Math.hypot(head.x - point.x - width / 2, head.y - point.y - height / 2);
  return alternatives.filter(fits).sort((a, b) => distance(a) - distance(b))[0]
    ?? { ...above, y: clamp(above.y, margin, viewport.height - height - margin) };
}

export function poolBubbleTail(bubble: ReturnType<typeof placePoolBubble>, head: Point, size: Size) {
  const { side } = bubble;
  const dx = head.x - bubble.x, dy = head.y - bubble.y;
  const x = side === "left" ? size.width : side === "right" ? 0 : clamp(dx, 14, size.width - 14);
  const y = side === "above" ? size.height : side === "below" ? 0 : clamp(dy, 14, size.height - 14);
  return { x, y, angle: Math.atan2(dy - y, dx - x) - Math.PI / 2 };
}
