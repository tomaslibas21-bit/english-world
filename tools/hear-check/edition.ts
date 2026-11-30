import { EDITION } from "../../src/edition";
import type { NpcDef } from "../../src/content/npcs";
import { addressInformal } from "../../src/convo/compose";

export const simPlayer = EDITION.simPlayer;
export const formalFor = (npc: NpcDef | undefined) => !addressInformal(npc);
export const spanish = EDITION.id === "es";
