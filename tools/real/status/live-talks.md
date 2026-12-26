no new light

# Live talks in Maple Harbor

Working from `mh/live` at `818e6b94`. I take a complete run to mean one successful path through each conversation, closing the result and checking that the learner can move again. I use the situation picker entry point `startScenario(id)` for scripted travel. The example `talkTo("x04-surf")` passes a situation ID where the game expects an NPC ID. Missing voice files are expected. The friend is the in-person meeting with Lizzie.

## Changes so far

- The pool hall plan still named Memo. The English look resolves his spot to Tina before the room selects its speakers. Her stand-in now uses her own colours.
- Earl, Maren and the fallback for Ben use named figures and the live clothes colours. The island keeper is outside the town actor list. The look now adds him at the island plan's own height and position and turns him towards visitors.
- The old pebble and smooth green leaf now have separate Slate Cove counterparts. Slate is flattened and veined, the autumn oak leaf has lobes and a midrib. They can be held after a cave conversation even though the street reports the cave as busy. The pool chalk has a hollowed end. Ben's two admissions are for the 7 PM show, the keeper's yellow note shows the lighthouse he describes. Other tickets and notes keep their own artwork.
- Chromium close-ups of the six objects (including the existing passport) checked shapes, print and disposal. Each new object uses under 1,700 triangles. In the first render the chalk sleeve peeked through the hollow, so I shortened it. Compared the existing figure meshes too. Maren has the braid, short sports top and shorts of the surf figure, without the wetsuit jacket. The keeper uses Kiko for the beard, hat and long trousers. The hat has a broad brim and he looks younger than the keeper. Earl has Frank's white hair and glasses but lacks the flat cap. Tina has Dot's curls, without Tina's glasses. These are wardrobe and portrait follow-ups.
- The initial type check passed. Playback and final verification are in progress.

## Integration issue to check

The live meeting registers as `lizzie-meeting` in `src/game/phone/meeting.ts`. The cinematic `outside` callback in `src/game/Game.ts` checks `friend-meeting`. The mode registry compares IDs literally. The callback is outside the files assigned here.

## Framing and gestures

I checked the three opening camera positions by projecting both heads into the space above the transcript. The nearest head could go outside the picture on a narrow phone, or above it when talking down to Bram. The camera now backs up and aims higher between speakers of very different heights. The narrow shot favours the space between the faces. Recognised English offers of ID, cash and card at the surf school and box office now cue the corresponding hand. A transfer to a stand-in without a hand rig or counter no longer leaves a floating duplicate. The first production build passed with a warning about the existing wheel-kit import.
