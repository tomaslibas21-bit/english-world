/** Learner intents about the place or the resident's activity. */
const RUINS_TOPICS: Readonly<Record<string, readonly string[]>> = {
  "x06-custodio": ["q_old", "q_name", "q_up", "q_iguanas", "q_free", "first_no"],
  "x07-pintora": ["like_it", "not_much", "q_what", "q_sell", "q_often"],
  "x08-rosario": ["who_q", "know_him", "q_bite", "q_eat", "q_weave"],
};

export function isRuinsChat(id: string | null) {
  return id !== null && Object.hasOwn(RUINS_TOPICS, id);
}

export function isRuinsTopic(id: string, intents: readonly { intent: string }[] | undefined) {
  return isRuinsChat(id) && !!intents?.some(({ intent }) => RUINS_TOPICS[id].includes(intent));
}
