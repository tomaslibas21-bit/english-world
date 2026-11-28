export function fitAdHeadline(ctx: Pick<CanvasRenderingContext2D, "font" | "measureText">, phrase: string,
  { width, height, top, max, slanted = false }: { width: number; height: number; top: number; max: number; slanted?: boolean }) {
  const words = phrase.trim().split(/\s+/);
  const font = (size: number) => `${slanted ? "italic " : ""}900 ${size}px "Arial Black", "DejaVu Sans", Arial, sans-serif`;
  const splits = words.slice(0, -1).map((_, index) => index + 1);
  for (let size = max; size >= 10; size -= 2) {
    ctx.font = font(size);
    const metrics = ctx.measureText(phrase);
    const ascent = metrics.actualBoundingBoxAscent;
    const descent = metrics.actualBoundingBoxDescent;
    const leading = Math.max(size * 0.87, ascent + descent + 2);
    const inkHeight = ascent + descent;
    if (metrics.width <= width && inkHeight <= height) {
      return { lines: [phrase], size, leading, baseline: top + (height - inkHeight) / 2 + ascent };
    }
    if (inkHeight + leading > height) continue;
    // Prefer the break with the narrowest longest line.
    let lines: string[] | undefined;
    let bestWidth = width;
    for (const i of splits) {
      const first = words.slice(0, i).join(" "), second = words.slice(i).join(" ");
      const widest = Math.max(ctx.measureText(first).width, ctx.measureText(second).width);
      if (widest > bestWidth) continue;
      bestWidth = widest;
      lines = [first, second];
    }
    if (lines) return { lines, size, leading, baseline: top + (height - inkHeight - leading) / 2 + ascent };
  }
}

