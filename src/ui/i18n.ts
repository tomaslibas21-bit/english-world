/** One language here: the words are what they are. (Puerto Colibrí, which shares the realistic look, translates them in its own file of this name.) */
export const L = (text: string, values?: Record<string, string | number>) =>
  values ? text.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all)) : text;
