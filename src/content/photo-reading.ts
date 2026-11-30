import { type Sentence, compose } from "../convo/compose";
import { t } from "./dsl";

const line = (target: string, gloss: string, natural = gloss.replaceAll(" | ", " ")) =>
  compose(t(target, gloss, natural), {}, { look: () => undefined, formal: false });

export const PHOTO_CLUES: Record<string, Sentence> = {
  lighthouse: line("It's | on | the | island, | across | the | bay.", "Jis yra | ant | — | salos, | už | — | įlankos.", "Jis saloje, kitapus įlankos."),
  mailbox: line("Look for | the | blue | mailbox | in front of | the | post office.", "Ieškok | — | mėlynos | pašto dėžutės | priešais | — | paštą.", "Ieškok mėlynos pašto dėžutės priešais paštą."),
  food_truck: line("Look for | the | food | truck | near | the | fountain.", "Ieškok | — | maisto | furgonėlio | netoli | — | fontano.", "Ieškok maisto furgonėlio netoli fontano."),
  fountain: line("It's | in the middle | of the square.", "Jis yra | viduryje | aikštės.", "Jis aikštės viduryje."),
  hydrant: line("Look for | a | fire | hydrant | by | the | curb.", "Ieškok | — | gaisrinio | hidranto | prie | — | bortelio.", "Ieškok gaisrinio hidranto prie gatvės bortelio."),
  pumpkin: line("Look | by | a | doorway | or | at the market.", "Ieškok | prie | — | durų | arba | turguje.", "Ieškok prie durų arba turguje."),
  boat: line("Look | in the bay, | near | the | shore.", "Ieškok | įlankoje, | netoli | — | kranto.", "Ieškok įlankoje, netoli kranto."),
  bus_stop: line("Look for | the | bus stop | on Oak Avenue, | by | the | gym.", "Ieškok | — | stotelės | Oak alėjoje, | prie | — | sporto klubo.", "Ieškok stotelės Oak alėjoje, prie sporto klubo."),
  gazebo: line("It's | in the square, | beside | the | fountain.", "Ji yra | aikštėje, | šalia | — | fontano.", "Ji aikštėje, šalia fontano."),
  umbrella: line("Look | on | the | sand | by | the | bay.", "Ieškok | ant | — | smėlio | prie | — | įlankos.", "Ieškok ant smėlio prie įlankos."),
  maple: line("Look for | red | leaves | by | a | street | or | in the park.", "Ieškok | raudonų | lapų | prie | — | gatvės | arba | parke.", "Ieškok raudonų lapų prie gatvės arba parke."),
  trash_can: line("Look | by | the | sidewalk.", "Ieškok | prie | — | šaligatvio.", "Ieškok prie šaligatvio."),
};

export const PHOTO_EXIT_LABEL = { en: "Exit photo walk", nat: "Išeiti iš fotografavimo užduoties" };

export const PHOTO_TEXT = {
  book: line("Hana's | photo | book", "Hanos | nuotraukų | knyga"),
  open: line("Open | the | book", "Atversk | — | knygą", "Atversk knygą"),
  what: line("What | is | it?", "Kas | yra | tai?", "Kas tai?"),
  sayOrPick: line("Say | it | or | pick | it.", "Pasakyk | tai | arba | pasirink | tai.", "Pasakyk arba pasirink."),
  practice: line("Practice", "Pasipraktikuok"),
  wrong: line("Try | again.", "Pabandyk | dar kartą."),
  got: line("Good! | The | photo | is | in the book.", "Gerai! | — | nuotrauka | yra | knygoje.", "Puiku! Nuotrauka knygoje."),
  where: line("Where | to look?", "Kur | ieškoti?"),
  pause: line("Pause", "Pristabdyk"),
  resume: line("Resume", "Tęsk"),
  quit: line("End", "Baigti"),
  quitAsk: line("End | the | walk? | Your | photos | will stay | in the book.", "Baigti | — | pasivaikščiojimą? | Tavo | nuotraukos | liks | knygoje.", "Baigti pasivaikščiojimą? Tavo nuotraukos liks knygoje."),
  quitNo: line("Keep going", "Tęsk"),
  close: line("Close", "Užverk"),
  exit: line("Exit", "Išeiti"),
  allFound: line("All | 12! | Take | the | book | to Hana.", "Visos | 12! | Nunešk | — | knygą | Hanai.", "Surinkai visas 12 nuotraukų! Nunešk knygą Hanai."),
  done: line("The | book | is | finished. | Thanks!", "— | Knyga | yra | baigta. | Ačiū!", "Knyga baigta. Ačiū!"),
  intro: line("Photograph | 12 | things | and | name | them | in English.", "Nufotografuok | 12 | dalykų | ir | įvardyk | juos | angliškai.", "Nufotografuok 12 dalykų ir įvardyk juos angliškai."),
  guide: line("Guide | me", "Nuvesk | mane"),
  dismiss: line("Got it!", "Supratau!"),
  next: line("Continue", "Tęsk"),
  shutter: line("Take a photo", "Nufotografuok"),
  far: line("Too | far. | Move | closer.", "Per | toli. | Judėk | arčiau.", "Per toli. Prieik arčiau."),
  aim: line("Aim | the | camera.", "Nukreipk | — | fotoaparatą.", "Nutaikyk fotoaparatą."),
  partial: line("You | can | photograph | part | of it.", "Tu | gali | nufotografuoti | dalį | jo.", "Gali nufotografuoti ir tik dalį."),
  standKey: line("Press | E | to | stand up.", "Spausk | E | kad | atsistotum.", "Spausk E, kad atsistotum."),
  seated: line("Stand up | and | move | closer.", "Atsistok | ir | judėk | arčiau.", "Atsistok ir prieik arčiau."),
  blocked: line("Move | to | the | side.", "Judėk | į | — | šoną.", "Paeik į šoną."),
  outside: line("Go | outside.", "Eik | į lauką.", "Išeik į lauką."),
  unavailable: line("Get out | to | take | photos.", "Išlipk | kad | darytum | nuotraukas.", "Išlipk, kad galėtum fotografuoti."),
  swimming: line("Go | ashore.", "Eik | į krantą.", "Išlipk į krantą."),
  waiting: line("Wait | a | moment.", "Palauk | — | akimirką.", "Palauk akimirką."),
};
