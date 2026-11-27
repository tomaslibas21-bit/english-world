import { CanvasTexture, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace,
  type BufferGeometry, type Group } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LIBRARY_PROFILE } from "../../content/library";
import { DISPLAY_JACKETS, poseDisplayJacket } from "./bookPiles";

const ATLAS_SIZE = 512;
const CELL_SIZE = ATLAS_SIZE / 2;

async function featuredJackets(signal: AbortSignal) {
  const review = import.meta.env.VITE_BOOK_REVIEW === "1" ? import.meta.env.VITE_BOOK_PROFILE : undefined;
  const profile = review === "sm-lt" || review === "sme-en"
    ? import("../../content/bookReviewSource").then(({ spanishReviewProfile }) => spanishReviewProfile(review))
    : import("../../content/book-covers/books.json").then(({ default: covers }) => ({ covers, id: LIBRARY_PROFILE } as const));
  // Use the same public index as Book FM, without also loading the story catalog on entry.
  const [response, { covers, id: profileId }, { coverUrls }, { TalkProgress }] = await Promise.all([
    fetch("/knygos/index.json", { signal, redirect: "error" }), profile,
    import("../../radio/books"), import("../../radio/talkProgress"),
  ]);
  if (!response.ok) return [];
  const index = await response.json();
  if (!Array.isArray(index.books) || signal.aborted) return [];
  const choices = new Map<string, string>();
  for (const book of index.books) {
    if (typeof book?.id !== "string" || !Object.hasOwn(covers, book.id)) continue;
    const cover = coverUrls(covers, "books", book.id);
    const url = cover[160] ?? cover[320];
    if (url) choices.set(book.id, url);
  }
  const progress = new TalkProgress(profileId, { events: null });
  const [kind, current] = progress.continueListening()?.itemKey.split("/") ?? [];
  const ordered = [...choices.keys()];
  if (kind === "book" && choices.has(current)) {
    ordered.splice(ordered.indexOf(current), 1);
    ordered.unshift(current);
  }
  return ordered.slice(0, DISPLAY_JACKETS.length).map((id) => ({ id, url: choices.get(id)! }));
}

/** Atlas and planes belong to this visit. The furniture already contains the cloth books and pages. */
export function mountLibraryJackets(group: Group, display: { x: number; z: number }) {
  const controller = new AbortController(), { signal } = controller;
  let jackets: Mesh<BufferGeometry, MeshBasicMaterial> | undefined;
  let canvas: HTMLCanvasElement | undefined;
  async function load() {
    const featured = await featuredJackets(signal);
    if (signal.aborted || !featured.length) return;
    canvas = document.createElement("canvas");
    canvas.width = canvas.height = ATLAS_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const planes: BufferGeometry[] = [], bookIds: string[] = [];
    // Decode one thumbnail at a time and close it as soon as it is painted.
    for (const [i, { id, url }] of featured.entries()) {
      if (signal.aborted) break;
      try {
        const res = await fetch(url, { signal, redirect: "error" });
        if (!res.ok) continue;
        const bitmap = await createImageBitmap(await res.blob());
        try {
          if (signal.aborted) break;
          const scale = (CELL_SIZE - 6) / Math.max(bitmap.width, bitmap.height);
          const w = bitmap.width * scale, h = bitmap.height * scale;
          const px = i * CELL_SIZE + (CELL_SIZE - w) / 2, py = (CELL_SIZE - h) / 2;
          ctx.drawImage(bitmap, px, py, w, h);
          const book = DISPLAY_JACKETS[i];
          const fit = Math.min((book.width - 0.004) / w, (book.height - 0.004) / h);
          const plane = poseDisplayJacket(new PlaneGeometry(w * fit, h * fit)
            .translate(0, book.height / 2, 0.0015), book).translate(display.x, 0, display.z);
          const uv = plane.attributes.uv;
          for (let k = 0; k < uv.count; k++) {
            uv.setXY(k, (px + 0.5 + uv.getX(k) * (w - 1)) / ATLAS_SIZE,
              1 - (py + 0.5 + (1 - uv.getY(k)) * (h - 1)) / ATLAS_SIZE);
          }
          planes.push(plane);
          bookIds.push(id);
        } finally { bitmap.close(); }
      } catch { /* A missing jacket leaves the cloth binding visible. */ }
    }
    if (planes.length && !signal.aborted) {
      const map = new CanvasTexture(canvas);
      map.name = "library-cover-atlas";
      map.colorSpace = SRGBColorSpace;
      map.generateMipmaps = false;
      map.minFilter = LinearFilter;
      jackets = new Mesh(mergeGeometries(planes, false)!, new MeshBasicMaterial({ map, toneMapped: false }));
      jackets.geometry.name = jackets.material.name = jackets.name = "library-jackets";
      jackets.userData.bookIds = bookIds; // Raycaster face indices are consecutive pairs.
      group.add(jackets);
    }
    for (const plane of planes) plane.dispose();
  }
  void load().catch(() => { /* The catalog can be offline when entering the room. */ });
  return () => {
    controller.abort();
    if (jackets) {
      group.remove(jackets);
      jackets.material.map!.dispose();
      jackets.material.dispose();
      jackets.geometry.dispose();
      jackets = undefined;
    }
    if (canvas) { canvas.width = canvas.height = 0; canvas = undefined; }
  };
}
