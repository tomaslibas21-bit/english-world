# Films of Maple Harbor for Gemini, and its answers checked

Tomas offered his Gemini app (he is signed in in his Chrome, second account: https://gemini.google.com/u/1/app). It watches short films of the town and names
what looks wrong; about half of what it names is true. This paper turns that into orders.

1. The films: `/home/claude/gemini/en/mh-00.mp4` to `mh-09.mp4` (20 seconds each; which shots: `answers/README`), stills twice a second in `en/fr/cN-*.jpg`.
   Done: 02 and 03 (`answers/en-2.md`), 08 (`answers/en-8.md`). Missing: 04, 05, 06, 07, 09, then 00 and 01.
2. One film per chat, with the model "Everyday help (Helium)": two films at once with "Deeper analysis" broke off four times out of five. Use a tab of your
   own (Claude in Chrome), a new chat each, the hidden file input ("file-input", the first of three; files at most 3.8 MB a call). The question is in
   `question-en.txt`. Two chats can run side by side. A result with "=", ";" or "&" in it is blocked by the browser tool: replace them before printing.
   At the end put the model back to "Deeper analysis" and close your tabs. Only this: no other settings, no other chats of his.
3. Write each answer down short, as in `en-8.md`. Look at the stills for every point and say true, false or can't tell. What concerns the trees, the
   views through windows and the sun's spots on floors was changed after the films were made: leave it out. People and their clothes: leave them out.
4. What is true goes into `tools/real/briefs/hunt/places.txt`: at the end of the line whose place it is (`eyes-en-1` to `8`, `rooms-en-1` to `6`,
   `signs-en`), after "An art director named these, look at them first:". Say where it is and what is wrong, not how to repair it.
