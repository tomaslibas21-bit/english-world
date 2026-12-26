// Maple Harbor's season: the last warm week of October. The learner walks through it in jeans, knitwear and boots (maple/dress.ts), cut and
// draped by tools/real/hero_fall.py. This file stands over src/game/real/hero-season.ts, which has nothing in it.
import type { Season } from "@/game/real/hero-season-shared";
import { AUTUMN } from "./maple/dress";
export type { Cut, Season } from "@/game/real/hero-season-shared";
export const SEASON: Season | null = AUTUMN;
