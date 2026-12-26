no new light

# Live talks in Maple Harbor

Working from `mh/live` at `818e6b94`. I take a complete run to mean one successful path through each conversation, closing the result and checking that the learner can move again. I use the situation picker entry point `startScenario(id)` for scripted travel. The example `talkTo("x04-surf")` passes a situation ID where the game expects an NPC ID. Missing voice files are expected. The friend is the in-person meeting with Lizzie.

## Changes

- The pool hall plan still named Memo. The English look resolves his spot to Tina before the room selects its speakers. Her stand-in now uses her own colours.
- Earl, Maren and the fallback for Ben use named figures and the live clothes colours. The island keeper is outside the town actor list. The look now adds him at the island plan's own height and position and turns him towards visitors.
- The old pebble and smooth green leaf now have separate Slate Cove counterparts. Slate is flattened and veined, the autumn oak leaf has lobes and a midrib. They can be held after a cave conversation even though the street reports the cave as busy. The pool chalk has a hollowed end. Ben's two admissions are for the 7 PM show, the keeper's yellow note shows the lighthouse he describes. Maren's note repeats her advice to stay inside the buoys. It used to give an unrelated appointment time. Other tickets and notes keep their own artwork.
- Chromium close-ups of the six objects (including the existing passport) checked shapes, print and disposal. Each new object uses under 1,700 triangles. In the first render the chalk sleeve peeked through the hollow, so I shortened it. Compared the existing figure meshes too. Maren has the braid, short sports top and shorts of the surf figure, without the wetsuit jacket. The keeper uses Kiko for the beard, hat and long trousers. The hat has a broad brim and he looks younger than the keeper. Earl has Frank's white hair and glasses but lacks the flat cap. Tina has Dot's curls, without Tina's glasses. These are wardrobe and portrait follow-ups.
- The initial type check passed. Playback and final verification are in progress.

## Lizzie needs a change at the game boundary

The live meeting registers as `lizzie-meeting` in `src/game/phone/meeting.ts`. The cinematic `outside` callback in `src/game/Game.ts` checks `friend-meeting`. The mode registry compares IDs literally. In the English build this makes the street draw return false during her conversation in `src/game/real/cinematic.ts`. At Game.ts line 4073 the owner should check `this.modes.owns("lizzie-meeting")` instead. I left that callback alone because the order only assigns five look files. In an isolated test with a clear street, stand-in player and timed voice fixture I ran the real LizzieMeeting and ModeRegistry. Both screen shapes started the meeting, presented a choice, heard the answer and last line, cleared the invitation and went back to follow. I chose the concert question at 1280 × 720 and the ticket answer at 428 × 926. During both, the registry owned `lizzie-meeting` and rejected `friend-meeting`.

## Framing and gestures

I checked the three opening camera positions by projecting both heads into the space above the transcript. The nearest head could go outside the picture on a narrow phone, or above it when talking down to Bram. The camera now backs up and aims higher between speakers of very different heights. The narrow shot favours the space between the faces. Recognised English offers of ID, cash and card at the surf school and box office now cue the corresponding hand. A transfer to a stand-in without a hand rig or counter no longer leaves a floating duplicate. The first production build passed with a warning about the existing wheel-kit import.

## Checks with the game modules

- I replayed a complete path through each of the eight numbered scripts with the game's Conversation engine at both 0.78 and 2.1 picture aspects. All 16 returned both completed and ended. I used the stock hints and phrases. The paths were solids, post office, a one-hour board with passport and cash, the keeper's island story, Bram's directions, Fern's acorn and echo, feeling at home at the oak, and two regular evening tickets paid by card.
- The six paths with a TalkCam used it on every simulated turn with open sight lines. The island and oak use game framing, so I tested their lines and cues only in this check. Maren got papers then cash, Ben got a card tap. The last line with tickets follows the tap too soon for another full exchange. The actual pair of tickets is the keepsake after closing.
- I also projected both heads using the real opening shot at 428 × 926 and 1280 × 720, varying available picture height, eye height, distance and all three opening angles. Extra zoom below half screen height caused further crops, so the lens now allows for it. After adjustment all 648 samples with six representative pairs of eye positions were inside the frame. Eleven hand cue cases passed including questions, declined cash and ticket plurals. This checks camera geometry and logic independently of the scenery. Browser checks are separate.

## Screen checks

I reviewed full-size framing studies using the five selected meshes, their live colours, an adult stand-in as the learner and a shaded transcript area. Both heads were separate and clear of that area. These are isolated projection checks with the second opening angle, simple lighting and no scenery. The keeper study tests his size and costume only, as he uses the game's own island camera. The full game still needs the checks below. Both Chromium runs have reached the town build stage. The first unmodified phone startup timed out after ten minutes.

| Talk | Computer 1280 × 720 | Phone 428 × 926 |
| --- | --- | --- |
| x01 Tina | Check pool table, chalk and walk out | Check table, chalk and walk out |
| x03 Earl | Check street obstructions and walk away | Check street obstructions and walk away |
| x04 Maren | Check counter, note and walk away | Check counter, note and walk away |
| x05 Keeper | Check island camera and walk away | Check island camera and walk away |
| x06 Bram | Check cave entrance and exit after directions | Check entrance, words and exit after directions |
| x07 Fern | Check seated height, bridge and return to walking | Check seat, words and walk on |
| x08 Old Oak | Check tree framing, ending and leaf | Check tree, overlay and leaf |
| x09 Ben | Check final cast, booth, tickets and walk out | Check cast, booth, tickets and walk out |
| Lizzie | Mode name forces a style change | Same mode mismatch |
