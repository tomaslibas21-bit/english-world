// Puerto Colibrí for Lithuanians (docs/es/LEARNER-LT.md): the Spanish edition's module with its learner text in
// Lithuanian, from the town-wide table (src/editions/es-lt/tables/_shared.json).
import { NPCS } from "@/content/npcs";
import { applyLearner, SHARED } from "../tables/loaded";

applyLearner({ npcs: NPCS }, SHARED);
// The bios are not in the walk (learnerItems), so they are written here.
NPCS.memo.bio = "Laiko barą „La Buchaca“, kurį atidarė jo tėvas, ir vis dar kasvakar žaidžia biliardą.";
NPCS.tona.bio = "Nepraleidžia nė vieno penktadienio loterijos vakaro centrinėje aikštėje ir visada atsineša atliekamą lentelę.";
NPCS.beto.bio = "Jau dvidešimt metų aikštės loterijoje skelbia ištrauktų kortų pavadinimus – beveik kiekvienai turi eilėraštuką.";
NPCS.st_polo.role.lt = "Kokosų pardavėjas";
NPCS.st_polo.bio = "Promenadoje parduoda šaltus kokosus ir kiekvienam duoda vardą.";
NPCS.ines.bio = "Užaugo Puerto Colibrí miestelyje ir mėgsta palaukti, kol kas nors pastebės antrą vėžlį.";
// Renata (the photo walk's tourist) is a quest person outside the shared table's walk; the phone directory shows her role.
if (NPCS.renata) NPCS.renata.role = { ...NPCS.renata.role, lt: "Turistė" };
export * from "@/content/npcs";
