/** Capitalize the initials of a name and keep the learner's casing everywhere else. */
export function normalizeLearnerName(name: string | null | undefined): string {
  return (name ?? "").trim().replace(/(^|[\s\p{Pd}])(\p{Ll})/gu,
    (_match, separator: string, initial: string) => separator + initial.toUpperCase());
}
