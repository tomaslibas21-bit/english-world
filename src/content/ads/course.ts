import { COURSE_KEY, readCourse } from "../../passport/course";
import { passportCourse } from "../../passport/profile";
import type { AdCourseTarget } from "./types";

export function adCourseHref(target: AdCourseTarget | null, profile = passportCourse) {
  if (!profile || !target || target.course === "em") return undefined;
  // The supplied Spanish catalog IDs are shared by both courses.
  const lt = profile.id === "sm-lt";
  const id = encodeURIComponent(target.id);
  const books = lt ? "/knygos" : "/books";
  switch (target.kind) {
    case "song": return "/songs/" + id;
    case "story": return "/stories/" + id;
    case "book": return books + (/^BK\d+$/.test(target.id) ? "/book/" : "/") + id;
    case "atlas": return (lt ? "/atlasas/zodynas#" : "/atlas/vocabulary#") + id;
    case "cards": return lt ? "/korteles" : "/flashcards";
    case "radio":
      if (/^BK\d+-\d+$/.test(target.id)) return books + "/audio/" + id;
      if (/^HIS-/.test(target.id)) return "/stories/audio/" + id;
      return target.id === "book-fm" ? books : target.id === "conversation-fm" ? "/stories/audio" : "/songs";
    case "kelias": return lt ? "/kelias" : "/path";
  }
}

export function courseAdOpened(target: AdCourseTarget) {
  if (!adCourseHref(target) || (target.kind !== "song" && target.kind !== "story" && target.kind !== "book")) return true;
  try {
    const items = readCourse(localStorage.getItem(COURSE_KEY));
    const key = { song: "songs", story: "stories", book: "books" }[target.kind] + ":" + target.id;
    return Object.hasOwn(items, key) || (target.kind === "book" && Object.keys(items).some((item) => item.startsWith(key + "-")));
  } catch { return true; }
}
