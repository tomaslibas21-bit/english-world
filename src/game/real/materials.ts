// The edition loader lets this file import the common one by its own name.
// Only the English page paints these sheets. The worker just sees their names.
import { MORE, OUT, SURFACES_USED as shared } from "@/game/real/materials-shared";
import { SURFACES } from "@/game/real/surfaces";
import { finishes, paints } from "./maple/finishes";
export * from "@/game/real/materials-shared";
Object.assign(SURFACES, finishes);
Object.assign(MORE, paints); Object.assign(OUT, paints);
MORE.schoonerPaint = { ...paints.redbrick, mural: 0 };
MORE.millPaint = { ...paints.redbrick, mural: 1 };
MORE.harborPaint = { ...paints.redbrick, mural: 2 };
export const SURFACES_USED = [...new Set([...shared, ...Object.keys(finishes)])];
