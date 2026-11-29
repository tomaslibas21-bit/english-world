// Whole Spanish target columns that can reasonably be taught as a single expression or name.
// Spell these as the audit normalizes them: lowercase, with punctuation only inside words.
export const GLOSS_ALLOW: ReadonlySet<string> = new Set([
  "por favor", "de nada", "qué tal", "a lo mejor", "más o menos", "cómo le va", "buenos días",
  "buenas tardes", "buenas noches", "mucho gusto", "con mucho gusto", "hasta luego", "hasta mañana",
  "no hay de qué", "no hace falta", "de acuerdo", "por supuesto", "en seguida",
  "puerto colibrí", "radio puerto colibrí", "café la ceiba", "la ceiba café", "clínica dental coral",
  "gasolinera el faro", "cantina la buchaca", "mercado municipal", "la cocina de lucía",
  "ciudad de méxico", "playa del carmen", "estados unidos", "quintana roo", "san diego", "nueva york",
  "a la derecha", "a la izquierda", "al lado de", "al lado del", "no hay problema",
  "que te diviertas", "que le vaya bien", "quédese con el cambio", "le doy un aventón",
  "van a encantar", "ibas a desayunar", "nos hemos pasado", "haces tus compras",
  "avenida del puerto", "banco del puerto", "departamentos las palmas", "hotel mar azul",
  "café de olla", "me tengo que bajar", "volver a ver", "me echa la culpa", "no te gusta",
]);
