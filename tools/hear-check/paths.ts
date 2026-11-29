import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

export const root = path.resolve(import.meta.dirname, "../..");
export const output = path.resolve(root, "../hear");
export const lan = path.resolve(root, "../../lan");
export const town = path.basename(root) === "wt-pc" || process.env.VITE_EDITION === "es" ? "pc" : "mh";
export const spanish = town === "pc";
export const genders = ["m", "f"] as const;
export type Gender = typeof genders[number];

export function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, "utf8")) as T;
}
export function readIfPresent<T>(file: string, fallback: T): T {
  return existsSync(file) ? readJson<T>(file) : fallback;
}
export function writeJson(file: string, data: unknown) {
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + ".tmp";
  writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n");
  renameSync(tmp, file);
}

export interface ConversationContext {
  sim?: number;
  seed: number;
  visits?: number;
  gender: Gender;
  prefix: string[];
  chosen?: Record<string, string>;
}
export interface KitContext {
  matcher: "kit" | "surf" | "billiards" | "cave";
  options: { id: string; text: string }[];
  accept?: Record<string, readonly string[]>;
}
export interface LearnerLine {
  town: string;
  situation: string;
  id: string;
  text: string;
  say: string;
  audioKey: string;
  clip: string | null;
  clipParts?: string[];
  missing?: "remote-only" | "no-recording";
  options: string[];
  inScope: boolean;
  context: ConversationContext | KitContext | null;
}
export type Transcript = { audioKey: string; text: string; alternatives?: string[]; error?: string; substitution?: { from: string; to: string; phonemeDistance: number; source: string } };
