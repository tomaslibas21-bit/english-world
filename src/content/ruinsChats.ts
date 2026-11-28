/** The lawn conversations are optional stops on foot. */
const RUINS_CHATS = new Set(["x06-custodio", "x07-pintora", "x08-rosario"]);

export function isRuinsChat(id: string | null) {
  return id !== null && RUINS_CHATS.has(id);
}
