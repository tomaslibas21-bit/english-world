import { COURSE_KEY, inEnglishMaster, readCourse } from "../../passport/course";
import type { AdCourseTarget } from "./types";

export function adCourseHref(target: AdCourseTarget | null) {
  if (!inEnglishMaster || target?.course !== "em") return undefined;
  const id = encodeURIComponent(target.id);
  switch (target.kind) {
    case "song": return "/songs/" + id;
    case "story": return "/stories/" + id;
    case "book": return /^BOOK-[A-Z0-9]+$/.test(target.id) ? "/knygos/book/" + id : "/knygos/" + id;
    case "atlas": return "/atlasas/zodynas#" + id;
    case "cards": return "/korteles";
    case "radio":
      if (/^BOOK-[A-Z0-9]+-\d+$/.test(target.id)) return "/knygos/audio/" + id;
      if (/^TOM-\d+$/.test(target.id)) return "/stories/audio/" + id;
      return target.id === "book-fm" ? "/knygos" : target.id === "conversation-fm" ? "/stories/audio" : "/songs";
    case "kelias": return "/kelias";
  }
}

export function courseAdOpened(target: AdCourseTarget) {
  if (!inEnglishMaster || target.course !== "em") return true;
  const keys = { song: "songs", story: "stories", book: "books" } as const;
  if (target.kind !== "song" && target.kind !== "story" && target.kind !== "book") return true;
  try {
    const items = readCourse(localStorage.getItem(COURSE_KEY));
    const key = keys[target.kind] + ":" + target.id;
    return Object.hasOwn(items, key) || (target.kind === "book" && Object.keys(items).some((item) => item.startsWith(key + "-")));
  } catch { return true; }
}
