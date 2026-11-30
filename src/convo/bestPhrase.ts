export interface BestPhrase {
  en: string;
  nat: string;
  say: string;
  spoken: boolean;
  score: number;
  /** An understood reply about this visit's subject, when the situation distinguishes one. */
  aboutVisit?: boolean;
}

export function bestPhrase(current: BestPhrase | null, answer: BestPhrase): BestPhrase {
  if (!current) return answer;
  if (answer.spoken !== current.spoken) return answer.spoken ? answer : current;
  if (answer.score !== current.score) return answer.score > current.score ? answer : current;
  if (!!answer.aboutVisit !== !!current.aboutVisit) return answer.aboutVisit ? answer : current;
  return answer;
}
