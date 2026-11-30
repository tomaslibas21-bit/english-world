import { useLayoutEffect, useRef } from "react";
import { photoPixels, PHOTO_FILE_MS } from "../game/photowalk/finder";
import { richFx } from "../game/quality";
import type { FiledPhoto } from "../game/photowalk/store";

export function PhotoPrint({ photo }: { photo: FiledPhoto }) {
  const ref = useRef<HTMLImageElement>(null);
  const { crop, at } = photo;
  useLayoutEffect(() => {
    const image = ref.current;
    if (!image || !crop) return;
    const target = image.getBoundingClientRect();
    const source = photoPixels(crop, window.innerWidth, window.innerHeight);
    const x = source.x + (source.width - target.width) / 2 - target.left;
    const y = source.y + (source.height - target.height) / 2 - target.top;
    const scale = source.width / target.width;
    const slide = image.animate([
      { transform: `translate(${x}px, ${y}px) scale(${scale})` },
      ...(richFx() ? [{ offset: 0.6, transform: `translate(${x * 0.3}px, ${y * 0.3}px) scale(${1 + (scale - 1) * 0.24}) rotate(-4deg)` }] : []),
      { transform: "none" },
    ], { duration: PHOTO_FILE_MS, delay: Math.min(0, at - performance.now()), easing: "linear" });
    return () => slide.cancel();
  }, [crop, at]);
  return photo.jpeg ? <img ref={ref} className="photo-album-print" data-photo-id={photo.id} src={photo.jpeg} alt="" width={160} height={120} /> : null;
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
