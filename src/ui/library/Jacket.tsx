import { useEffect, useState } from "react";
import type { BookSource } from "../../radio/bookChannel";
import type { CoverUrls } from "../../radio/books";
import type { ShelfEntry } from "../bookShelf";

export function Jacket({ urls, size, story = false }: { urls: CoverUrls; size: 160 | 320; story?: boolean }) {
  const src = urls[size] ?? urls[160];
  const [failed, setFailed] = useState<string>();
  const height = story ? 214 : 241;
  if (!src || src === failed) return <span className="jacket cloth-spine" aria-hidden style={{ aspectRatio: `160 / ${height}` }} />;
  return <img className="jacket" src={src} alt="" draggable={false} width={size} height={height * size / 160}
    onError={() => setFailed(src)} />;
}

export function Cover({ entry, source, size }: { entry: ShelfEntry; source: BookSource; size: 160 | 320 }) {
  const [story, setStory] = useState<{ id: string; urls: CoverUrls }>();
  useEffect(() => {
    if (entry.kind !== "stories") return;
    let mounted = true;
    void source.storyCover(entry.id).then((urls) => { if (mounted) setStory({ id: entry.id, urls }); }, () => {});
    return () => { mounted = false; };
  }, [entry.id, entry.kind, source]);
  const urls = entry.kind === "books" ? entry.cover : story?.id === entry.id ? story.urls : {};
  return <Jacket urls={urls} size={size} story={entry.kind === "stories"} />;
}

