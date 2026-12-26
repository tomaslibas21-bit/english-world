// What the two main characters wear when it isn't summer. Puerto Colibrí has one season, so there is nothing here: they wear what hero-wear.ts
// and hero.ts give them. Maple Harbor lays its own file over this one (src/editions/en/game/real/hero-season.ts): jeans, knitwear and boots.
import type * as THREE from "three";
import type { Folds, Plan } from "./hero-folds";
import type { HeroPack } from "./hero-pack";
import type { Foot, Wardrobe } from "./hero-wear";
import type { Body, PersonLook } from "./person";

/** One packed piece of clothing: its colour, its fabric (`F` in hero-wear.ts), how thick its open edges are (m), how many of its triangles phones keep (a share), what its pattern pieces' numbers begin with, how freely it hangs, how far from its edges they are still counted (m; ribbing is known by that). */
export interface Cut { color: string; fabric: number; thick: number; keep: number; from?: number; reach?: number; sway?: (x: number, y: number, z: number) => number }
export interface Season {
  /** every piece in their file */ cuts(man: boolean): Record<string, Cut>;
  /** where cloth folds when they move */ folds(man: boolean): Plan;
  /** one shoe */ shoe(W: Wardrobe, f: Foot, pc: boolean, man: boolean): Generator<void, void>;
  /** what is sewn on */ sewn(W: Wardrobe, pack: HeroPack, pc: boolean, man: boolean): Generator<void, void>;
  /** the one material for all of it; `U`: what moves it, as in hero-wear.ts */ material(r: THREE.WebGLRenderer, L: PersonLook, man: boolean, U: Record<string, THREE.IUniform>, moving: Folds): THREE.MeshStandardMaterial & { userData: { moves: { vert: string; move: string; posed: string; uniforms: Record<string, THREE.IUniform> } } };
  /** how far out his shirt, or her knit, can lie round a thigh that comes up (m) */ lap(man: boolean): number;
  /** which cloth has room under it, and what is laid on that cloth: by fabric, pattern piece and height */ room: ((fabric: number, piece: number, y: number) => boolean)[];
  /** which of the skin's points nobody sees while they wear it */ hidden(man: boolean, pack: HeroPack, body: Body): (i: number, x: number, y: number, z: number) => boolean;
}
export const SEASON: Season | null = null;
