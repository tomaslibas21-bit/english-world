/** The movement keys that walk the learner (and close an open reading card when newly pressed). */
export const MOVE_KEY = /^(w|a|s|d|arrow(up|down|left|right))$/;

/**
 * Should this movement keydown close an open reading card? Only a fresh press does. A key that was already held when the
 * card opened (the learner walked up holding W or ↑ and pressed E or clicked „Skaityti“), and the OS auto-repeat of any
 * key, must not: they used to close the card in the same moment it opened, so nothing seemed to happen (b41).
 */
export function adCardClosesOnKey(key: string, repeat: boolean, heldWhenOpened: ReadonlySet<string>) {
  return MOVE_KEY.test(key) && !repeat && !heldWhenOpened.has(key);
}
