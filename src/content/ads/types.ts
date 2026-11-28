export const AD_KINDS = ["bus-stop", "billboard", "bus-back", "poster", "window", "radio", "truck", "wall"] as const;
export type AdKind = typeof AD_KINDS[number];

export const COURSE_KINDS = ["song", "story", "book", "atlas", "cards", "radio", "kelias"] as const;
export interface AdCourseTarget {
  course: "em" | "sm" | "sme";
  kind: typeof COURSE_KINDS[number];
  id: string;
}

export interface AdText { es: string; en: string; lt: string; natEn?: string; natLt?: string }
export interface AdLine extends AdText { natEn: string; natLt: string }
export type AdPicture =
  | { kind: "cover" | "render"; ref: string }
  | { kind: "new"; prompt: string };

export interface Ad {
  id: string;
  subject: "place" | "content" | "game" | "fact" | "tomas";
  tone: "fun" | "curiosity" | "fact";
  level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  sponsor: string;
  spots: AdKind[];
  courses: ("sm" | "sme")[];
  headline: AdText;
  lines: AdLine[];
  signature: AdText;
  find: string | null;
  open: AdCourseTarget | null;
  picture: AdPicture;
  factSource: { card: number; source: string } | null;
  notes?: string;
}
