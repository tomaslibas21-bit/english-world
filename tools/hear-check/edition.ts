import type { NpcDef } from "../../src/content/npcs";

export const simPlayer = { name: "Tomas", surname: "Mikalauskas" };
export const formalFor = (npc: NpcDef | undefined) => !npc?.informal;
export const spanish = false;
