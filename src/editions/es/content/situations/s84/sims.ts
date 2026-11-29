import type { SimTest } from "@/content/types";

export function eveningSims(auto: Record<string, string>): SimTest[] {
  const common = (s: Record<string, any>) => {
    s.opening = "meet";
    s.topics = ["job", "hobby", "travel"];
    s.likeJobQ = false;
    s.busySat = false;
    s.coldTwist = false;
    s.spicy = ["spicy_profile", "spicy_say_it"];
  };
  const neutralTopics = {
    job: "Soy enfermero.", hobby: "Me gusta leer.", travel: "No, nunca.", music: "Me gusta el rock.",
  };
  const friendly = {
    ...auto, ...neutralTopics, drinks: "Agua para mí. ¿Y tú?", drinks_toast: "Le voy a caer bien.",
    mishap_salsa: "Aquí tienes agua.", mishap_mananitas: "Gracias de todos modos.", mishap_abuela_call: "¿Puedo saludarla?",
    check_offer: "Gracias, qué amable.", again: "Sí. Guárdame un baile.",
  };
  const passive = {
    ...auto, ...neutralTopics, greet_early: "¡Mucho gusto!", drinks: "Agua para mí.",
    topic_job_back: "¡Qué interesante!", topic_hobby_back: "¡Qué interesante!", topic_travel_back: "¡Qué interesante!", topic_music_back: "¡Qué interesante!",
    mishap_salsa: "¿Te sirvo más salsa?", mishap_mananitas: "Pide dos deseos.", mishap_abuela_call: "¿Ya sabe mi nombre?", mishap_abuela_resume: "Cuéntame después.",
    awkward_pause: "No sé qué decir.", spicy_red_flag: "Prefiero no contestar.", spicy_dance: "Mejor otra pregunta.",
    spicy_profile: "Es un secreto.", spicy_say_it: "Me lo guardo.", looking_for: "Vamos a ver qué pasa.", dessert: "Sin postre, gracias.",
  };
  return [
    { name: "friendly date: the partner asks first with cumbia", turns: [], auto: friendly,
      expect: { complete: true, state: { ending: "lots", sparkAtEnding: 9, day: "friday", checkDone: "partner" } } },
    { name: "passive date: the learner asks at the hopeful pause", turns: [], auto: passive,
      expect: { complete: true, state: { ending: "some", sparkAtEnding: 0, learnerAsked: true, checkDone: "partner" } } },
    { name: "friendly date: a casual answer leads to coffee", turns: [],
      auto: { ...friendly, looking_for: "Algo divertido. Nada serio.", ending_coffee: "Sí, un café suena bien." },
      expect: { complete: true, state: { ending: "different", sparkAtEnding: 9, lookingFor: "casual", checkDone: "partner" } } },

    {
      name: "habanero, a rescued pause, flan, and a second toss",
      turns: [],
      setup: (s) => { common(s); s.mishap = "salsa"; s.dessertOffer = "flan"; s.coinFalls = true; s.coinLanding = "eagle"; },
      auto: { ...auto, mishap_salsa: "Aquí tienes agua", awkward_pause: "Me gusta cómo me miras.", check_offer: "¿Un volado?", again: "Sí. Guárdame un baile." },
      expect: { complete: true, state: { ending: "lots", lookingFor: "serious", dish: "shrimp_tacos", starter: "tostadas", abuelaPayoff: true,
        day: "friday", checkDone: "partner", coinLearner: "eagle", coinPartner: "sun", coinRecovered: true, coinResult: "eagle",
        dessert: { item: "flan", shared: true }, eveningReplies: { mishap_salsa: "water", awkward_pause: "compliment" } } },
    },
    {
      name: "wrong cake, the partner rescues the pause, and the learner asks",
      turns: [],
      setup: (s) => { common(s); s.mishap = "mananitas"; s.dessertOffer = "tres_leches"; },
      auto: { ...passive, mishap_mananitas: "Pide dos deseos",
        mishap_mananitas_wish: "Guárdalo para luego", awkward_pause: "No sé qué decir", spicy_profile: "Es un secreto",
        spicy_say_it: "Me lo guardo", looking_for: "Vamos a ver qué pasa", dessert: "Yo quiero uno para mí" },
      expect: { complete: true, state: { ending: "some", lookingFor: "see", spark: 0, learnerAsked: true, abuelaPayoff: true,
        dessert: { item: "tres_leches", shared: false }, eveningReplies: { mishap_mananitas: "two", awkward_pause: "pass" } } },
    },
    {
      name: "Grandma on speaker, no dessert, and coffee at a slower pace",
      turns: [],
      setup: (s) => { common(s); s.mishap = "abuela_call"; s.spark = 5; s.spicy = ["spicy_red_flag", "spicy_dance"]; },
      auto: { ...auto, mishap_abuela_call: "¿Puedo saludarla?", mishap_abuela_speaker: "Buenas noches. ¿Cómo está usted?",
        spicy_dance: "Yo prefiero mirar.", looking_for: "Algo divertido. Nada serio.", dessert: "No quiero postre",
        ending_coffee: "Sí, un café suena bien." },
      expect: { complete: true, state: { ending: "different", lookingFor: "casual", dessert: undefined, abuelaPayoff: undefined,
        eveningReplies: { mishap_abuela_call: "hello", mishap_abuela_speaker: "polite", mishap_abuela_resume: undefined, spicy_dance: "watch" } } },
    },
    {
      name: "Grandma calls privately and the learner turns down coffee",
      turns: [],
      setup: (s) => { common(s); s.mishap = "abuela_call"; },
      auto: { ...auto, mishap_abuela_call: "Te espero", mishap_abuela_resume: "Cuéntame después", looking_for: "No busco nada serio", ending_coffee: "No, pero gracias." },
      expect: { complete: false, state: { ending: "different", lookingFor: "casual", declined: true, dayAgreed: undefined,
        eveningReplies: { mishap_abuela_call: "wait", mishap_abuela_speaker: undefined, mishap_abuela_resume: "later" } } },
    },
    {
      name: "unsure, the coin lands on sol, and no second date",
      turns: [],
      setup: (s) => { common(s); s.mishap = "salsa"; s.spark = 5; s.coinFalls = false; s.coinLanding = "sun"; },
      auto: { ...auto, looking_for: "Todavía no sé.", check_offer: "¿Lo echamos a cara o cruz?", check_coin: "Elijo águila.",
        outside: "¿Quieres mi chamarra?", again: "Gracias, pero prefiero que no." },
      expect: { complete: false, state: { ending: "lots", lookingFor: "unsure", checkDone: "learner", coinResult: "sun", coldDone: true, declined: true } },
    },
    {
      name: "two offers to pay, then a split after the coin rolls away",
      turns: [],
      setup: (s) => { common(s); s.mishap = "mananitas"; s.coinFalls = true; },
      auto: { ...auto, check_offer: "No, yo insisto.", check_counter: "¿Lanzamos una moneda?", check_coin: "Elijo sol.",
        check_under: "Mejor la dividimos.", again: "Sí. ¿A qué hora?" },
      expect: { complete: true, state: { checkInsisted: true, checkDone: "split", coinRecovered: true, coinResult: undefined, day: "friday", timeSaid: true } },
    },
  ];
}
