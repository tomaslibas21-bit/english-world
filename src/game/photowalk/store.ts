import { create } from "zustand";
import type { ASK_WAY_PLACES } from "../../content/ask-way-lines";
import type { PhotoThingId } from "../../content/townQuests";
import type { KitLine, KitMic } from "../kit/dialogue";

import type { PhotoFrame } from "./finder";

export type Destination = typeof ASK_WAY_PLACES[number];
export type Quiz = {
  id: PhotoThingId;
  jpeg: string | null;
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
  camera: boolean;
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
  near: null, pinned: null, frame: null, camera: false, filed: null, feedback: null, screen: null, quiz: null, line: null, choices: [],
  mic: MIC_OFF, visit: false, directions: null, replaying: false, arrival: 0,
};
export const useTownQuests = create<QuestUI>(() => EMPTY_QUEST_UI);
