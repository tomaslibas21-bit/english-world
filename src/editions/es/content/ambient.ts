// What passers-by in Puerto Colibrí say when you click on them (replaces src/content/ambient.ts): Spanish, with the
// English meaning.
export const AMBIENT_VOICES = { f: "es_amb_f", m: "es_amb_m" } as const;

export const AMBIENT_LINES: { en: string; lt: string }[] = [
  { en: "¡Buenas!", lt: "Hi!" },
  { en: "¡Hola! ¿Qué tal?", lt: "Hi! How's it going?" },
  { en: "¡Qué bonito día!, ¿verdad?", lt: "Lovely day, isn't it?" },
  { en: "¡Bienvenidos a Puerto Colibrí!", lt: "Welcome to Puerto Colibrí!" },
  { en: "¡Que le vaya bien!", lt: "Have a good one!" },
  { en: "Perdón, ¡tengo un poco de prisa!", lt: "Sorry, I'm in a bit of a hurry!" },
  { en: "¡Disfrute su estancia!", lt: "Enjoy your stay!" },
];

/** What people in a room say when greeted who have no conversation of their own (Game.ts `strangerSays`; `room:` and the place): once a line that points to where the talking is, after that a passer-by's. Members of the staff in
 *  roomPeople.ts (`says`): none in Puerto Colibrí (Tienda El Faro's cashier has his own conversation, x05-tienda). */
export const STAFF_LINES: Record<string, { en: string; lt: string }> = {
  "room:the-pier": { en: "Creo que lo esperan en la mesa del centro.", lt: "I think someone's waiting for you at the table in the middle." },
  "room:airport": { en: "¿Primera vez aquí? Pregunte en los mostradores.", lt: "First time here? Ask at the counters." },
  "room:clinic": { en: "Ya casi le toca. La doctora está allá.", lt: "It's almost your turn. The doctor is over there." },
  "room:bank": { en: "Para abrir una cuenta, pase al mostrador.", lt: "To open an account, go up to the counter." },
  "room:post-office": { en: "Los paquetes se mandan en aquella ventanilla.", lt: "You send packages at that window." },
  "room:pharmacy": { en: "En el mostrador le recomiendan algo bueno.", lt: "They'll recommend something good at the counter." },
  "room:hotel": { en: "La recepción está al fondo.", lt: "The front desk is at the back." },
  "room:museum": { en: "Los boletos se compran a la entrada.", lt: "You buy tickets at the entrance." },
  "room:station": { en: "Los boletos se compran en la ventanilla.", lt: "You buy tickets at the window." },
  "room:car-rental": { en: "¿Viene por un coche? Pase al mostrador.", lt: "Here for a car? Go on up to the counter." },
  "room:gas-station": { en: "El café de aquí no está nada mal.", lt: "The coffee here isn't bad at all." },
  "room:sunny-cup": { en: "Se pide en la barra. El café está buenísimo.", lt: "You order at the bar. The coffee is really good." },
  "room:trattoria": { en: "Espere en la entrada y le dan mesa.", lt: "Wait at the entrance and they'll give you a table." },
  "room:threads": { en: "Pregunte sin pena, aquí ayudan mucho.", lt: "Don't be shy, just ask. They're very helpful here." },
  "room:salon": { en: "Aquí cortan muy bien, ya verá.", lt: "They cut hair really well here, you'll see." },
  "room:market": { en: "Hoy la fruta está fresquísima.", lt: "The fruit is super fresh today." },
  "room:gym": { en: "¿Primer día? Hable con la entrenadora.", lt: "First day? Talk to the trainer." },
  "room:office": { en: "Las juntas son en la sala de allá.", lt: "Meetings are in the room over there." },
  "room:police": { en: "Para poner una denuncia, pase al mostrador.", lt: "To file a report, go up to the counter." },
  "room:visitor-center": { en: "¿Busca un mapa? Pídalo en el mostrador.", lt: "Looking for a map? Ask for one at the counter." },
  "room:pool-hall": { en: "¿Juega billar? Hable con el señor de la barra.", lt: "Do you play pool? Talk to the man at the bar." },
  "room:dans-house": { en: "¡Qué bueno que vino!", lt: "So glad you came!" },
  "room:apartments": { en: "¿Viene a ver el departamento?", lt: "Are you here to see the apartment?" },
  "room:sproutly": { en: "Aquí todos andan a las carreras.", lt: "Everyone's always rushing around here." },
  "room:library": { en: "Aquí se lee muy a gusto.", lt: "It's lovely to read here." },
  "room:town-hall": { en: "El trámite es rápido, no se preocupe.", lt: "The paperwork is quick, don't worry." },
};

/** What the tianguis' vendors behind their stalls say when clicked (theme.ts `vendors`; the passers-by's lines would
 *  have them in a hurry behind a table): a welcome, and where the shopping conversation is (Doña Licha at the
 *  mercado, s32). Words every Spanish says alike: one text for the three sets. */
export const VENDOR_LINES: { en: string; lt: string }[] = [
  { en: "¡Buenas! Pase a ver, sin compromiso.", lt: "Hi! Come and have a look, no obligation." },
  { en: "Aquí ya estamos recogiendo. En el mercado, Doña Licha todavía atiende.", lt: "We're packing up here. At the market, Doña Licha is still serving." },
];
