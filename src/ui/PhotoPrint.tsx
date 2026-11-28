import { useLayoutEffect, useRef } from "react";
import { photoPixels, PHOTO_FILE_MS } from "../game/photowalk/finder";
import type { Quiz } from "../game/photowalk/store";

export function PhotoPrint({ quiz, className }: { quiz: Quiz; className: string }) {
  const ref = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const image = ref.current;
    if (!image || !quiz.filing) return;
    const target = image.getBoundingClientRect();
    const source = quiz.crop && photoPixels(quiz.crop, window.innerWidth, window.innerHeight);
    const x = source ? source.x + source.width / 2 - (target.left + target.width / 2) : 0;
    const y = source ? source.y + source.height / 2 - (target.top + target.height / 2) : -12;
    const scale = source ? source.width / target.width : 1.08;
    const slide = image.animate([
      { transform: `translate(${x}px, ${y}px) scale(${scale})` },
      { transform: "translate(0, 0) scale(1)" },
    ], { duration: PHOTO_FILE_MS, easing: "cubic-bezier(.33333, 0, .66667, 1)" });
    return () => slide.cancel();
  }, [quiz.crop, quiz.filing]);
  return quiz.jpeg ? <img ref={ref} className={className} src={quiz.jpeg} alt="" width={160} height={120} /> : null;
}

/** Keep expansion local to the album scroller, including when its footer is fixed in view. */
export function revealPhotoClue(row: HTMLElement) {
  const pages = row.closest(".photo-pages");
  if (!pages) return;
  const bounds = pages.getBoundingClientRect();
  const phrase = row.getBoundingClientRect();
  const top = bounds.top + 6, bottom = bounds.bottom - 6;
  if (phrase.bottom > bottom) pages.scrollTop += phrase.bottom - bottom;
  else if (phrase.top < top) pages.scrollTop += phrase.top - top;
}
