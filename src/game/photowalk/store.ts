import { create } from "zustand";
import type { ASK_WAY_PLACES } from "../../content/ask-way-lines";
import type { PhotoThingId } from "../../content/townQuests";
import type { KitLine, KitMic } from "../kit/dialogue";

import { photoFrame, type PhotoCardBounds, type PhotoFrame, type PhotoHint } from "./finder";
import type { PhotoComposition } from "./subjects";

export type Destination = typeof ASK_WAY_PLACES[number];
export type Quiz = {
  id: PhotoThingId;
  jpeg: string | null;
  crop?: PhotoFrame;
  choices: PhotoThingId[];
  misses: PhotoThingId[];
  wrong: boolean;
  got: boolean;
  practice: boolean;
};
export type FiledPhoto = { id: PhotoThingId; jpeg: string | null; crop: PhotoFrame | null; at: number };
export type FinderFeedback = { kind: "exposure" | "empty"; crop: PhotoFrame; at: number };

export type QuestUI = {
  near: PhotoThingId | null;
  pinned: PhotoThingId | null;
  frame: PhotoFrame | null;
  cardBounds: PhotoCardBounds | null;
  controlsTop: number | null;
  composition: PhotoComposition | null;
  camera: boolean;
  hint: PhotoHint | null;
  bearing: { dist: number; angle: number } | null;
  canGuide: boolean;
  help: boolean;
  filed: FiledPhoto | null;
  feedback: FinderFeedback | null;
  screen: "book" | "quiz" | "finale" | null;
  quiz: Quiz | null;
  line: KitLine | null;
  choices: KitLine[];
  mic: KitMic;
  visit: boolean;
  directions: Destination | null;
  replaying: boolean;
  arrival: number;
};

export const MIC_OFF: KitMic = { status: "off", heard: "" };
export const EMPTY_QUEST_UI: QuestUI = {
  near: null, pinned: null, frame: null, cardBounds: null, controlsTop: null, composition: null,
  camera: false, hint: null, bearing: null, canGuide: false, help: false,
  filed: null, feedback: null, screen: null, quiz: null, line: null, choices: [],
  mic: MIC_OFF, visit: false, directions: null, replaying: false, arrival: 0,
};
export const useTownQuests = create<QuestUI>(() => EMPTY_QUEST_UI);

/** Keep the visible crop in the same layout commit as the card and control row. */
export function reservePhotoLayout(
  width: number, height: number, layout: Partial<Pick<QuestUI, "cardBounds" | "controlsTop">>,
) {
  const before = useTownQuests.getState();
  const cardBounds = layout.cardBounds === undefined ? before.cardBounds : layout.cardBounds;
  const controlsTop = layout.controlsTop === undefined ? before.controlsTop : layout.controlsTop;
  let frame = before.frame;
  if (frame && width > 0 && height > 0) {
    const next = photoFrame(width, height, cardBounds, controlsTop ?? height);
    if (frame.x !== next.x || frame.y !== next.y || frame.width !== next.width || frame.height !== next.height) frame = next;
  }
  const sameCard = before.cardBounds === cardBounds || (!!before.cardBounds && !!cardBounds
    && before.cardBounds.left === cardBounds.left && before.cardBounds.top === cardBounds.top
    && before.cardBounds.right === cardBounds.right && before.cardBounds.bottom === cardBounds.bottom);
  if (!sameCard || before.controlsTop !== controlsTop || frame !== before.frame) {
    useTownQuests.setState({ cardBounds, controlsTop, frame,
      composition: frame === before.frame ? before.composition : null });
  }
}
