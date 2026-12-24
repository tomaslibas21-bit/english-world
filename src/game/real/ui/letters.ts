// The interface's letters in the realistic look, for the title page and the game alike.
/** Loads them once (`at`: where the look's files are). */
export function letters(at: string) {
  if (document.getElementById("look-font")) return; const s = document.createElement("style"); s.id = "look-font";
  s.textContent = [["next", "U+0000-002F,U+003A-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215"], ["next-digits", "U+0030-0039"], /* (this typeface crosses its noughts out, which a learner may read as another letter: the digits are a sister's) */ ["next-ext", "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113"]].map(([f, u]) => `@font-face{font-family:"Atkinson Next";src:url("${at}fonts/${f}.woff2") format("woff2");font-weight:200 800;font-display:swap;${f === "next-digits" ? "size-adjust:95%;" : ""}unicode-range:${u}}`).join(""); document.head.append(s);
}
