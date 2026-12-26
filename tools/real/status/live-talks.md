no new light

# Live talks in Maple Harbor

Working from `mh/live` at `818e6b94`. I take a complete run to mean one successful path through each conversation, closing the result and checking that the learner can move again. I use the situation picker entry point `startScenario(id)` for scripted travel. The example `talkTo("x04-surf")` passes a situation ID where the game expects an NPC ID. Missing voice files are expected. The friend is the in-person meeting with Lizzie.

## Changes

- The pool hall plan still named Memo. The English look resolves his spot to Tina before the room selects its speakers. Her stand-in now uses her own colours.
- Earl, Maren and the fallback for Ben use named figures and the live clothes colours. The island keeper is outside the town actor list. The look now adds him at the island plan's own height and position and turns him towards visitors.
- The old pebble and smooth green leaf now have separate Slate Cove counterparts. Slate is flattened and veined, the autumn oak leaf has lobes and a midrib. They can be held after a cave conversation even though the street reports the cave as busy. The pool chalk has a hollowed end. Ben's two admissions are for the 7 PM show, the keeper's yellow note shows the lighthouse he describes. Maren's note repeats her advice to stay inside the buoys. It used to give an unrelated appointment time. Other tickets and notes keep their own artwork.
- Chromium close-ups of the six objects (including the existing passport) checked shapes, print and disposal. Each new object uses under 1,700 triangles. In the first render the chalk sleeve peeked through the hollow, so I shortened it. Compared the existing figure meshes too. Maren has the braid, short sports top and shorts of the surf figure, without the wetsuit jacket. The keeper uses Kiko for the beard, hat and long trousers. The hat has a broad brim and he looks younger than the keeper. Earl has Frank's white hair and glasses but lacks the flat cap. Tina has Dot's curls, without Tina's glasses. These are wardrobe and portrait follow-ups.
- Two type checks passed, the later one covering the camera and gesture fixes. I then changed the wording of Maren's note. The first run of the 44 realistic-look tests had four timeouts. Running the two affected files with one worker passed eight of nine, leaving a 60-second timeout comparing town walls.

## Lizzie needs a change at the game boundary

The live meeting registers as `lizzie-meeting` in `src/game/phone/meeting.ts`. The cinematic `outside` callback in `src/game/Game.ts` checks `friend-meeting`. The mode registry compares IDs literally. In the English build this makes the street draw return false during her conversation in `src/game/real/cinematic.ts`. At Game.ts line 4073 the owner should check `this.modes.owns("lizzie-meeting")` instead. I left that callback alone because the order only assigns five look files. In an isolated test with a clear street, stand-in player and timed voice fixture I ran the real LizzieMeeting and ModeRegistry. Both screen shapes started the meeting, presented a choice, heard the answer and last line, cleared the invitation and went back to follow. I chose the concert question at 1280 × 720 and the ticket answer at 428 × 926. During both, the registry owned `lizzie-meeting` and rejected `friend-meeting`.

## Framing and gestures

I checked the three opening camera positions by projecting both heads into the space above the transcript. The nearest head could go outside the picture on a narrow phone, or above it when talking down to Bram. The camera now backs up and aims higher between speakers of very different heights. The narrow shot favours the space between the faces. Recognised English offers of ID, cash and card at the surf school and box office now cue the corresponding hand. A transfer to a stand-in without a hand rig or counter no longer leaves a floating duplicate. The first production build passed with a warning about the existing wheel-kit import.

## Checks with the game modules

- I replayed a complete path through each of the eight numbered scripts with the game's Conversation engine at both 0.78 and 2.1 picture aspects. All 16 returned both completed and ended. I used the stock hints and phrases. The paths were solids, post office, a one-hour board with passport and cash, the keeper's island story, Bram's directions, Fern's acorn and echo, feeling at home at the oak, and two regular evening tickets paid by card.
- The six paths with a TalkCam used it on every simulated turn with open sight lines. The island and oak use game framing, so I tested their lines and cues only in this check. Maren got papers then cash, Ben got a card tap. The last line with tickets follows the tap too soon for another full exchange. The actual pair of tickets is the keepsake after closing.
- I also projected both heads using the real opening shot at 428 × 926 and 1280 × 720, varying available picture height, eye height, distance and all three opening angles. Extra zoom below half screen height caused further crops, so the lens now allows for it. After adjustment all 648 samples with six representative pairs of eye positions were inside the frame. Eleven hand cue cases passed including questions, declined cash and ticket plurals. This checks camera geometry and logic independently of the scenery. Browser checks are separate.

## Fern blocks the way to the Old Oak

I built the live cave with the five lit stones `tide-1`, `tide-2`, `tide-3`, `root-2`, `river-3` and no passes. I used the cleft spawn for the phone and main spawn for the desktop. I ran each script against the real quest, encounter routing, navigation grid, gate events and grotto clearance checks, separately from Chromium.

Bram's event was accepted. In `x07-fern.ts` I said “I'm ready”, “An acorn”, “I think it's an echo” and “Thanks”. The second correct answer emits `cave-pass` in `finishGuess` before the conversation is complete. The receiver in `src/game/cave/interactions.ts` rejects that event. The farewell in `close` completes the talk without another event. Both runs left the gate mask at 7, with only Bram passed and no path to the oak. This affects the underlying game, outside this order.

For diagnosis only, I delivered the same event at the completed farewell. In both runs the mask reached 63, the path to the oak opened, both tree shots were outside the rock with a clear view of the learner, the tree accepted `tree-heard` and a route back to the entrance existed. The dialogue owner could move the pass event to the successful farewell and test the event and quest together. I did not force the gate in the shipped look.

## Screen checks

I reviewed full-size framing studies using the five selected meshes, their live colours, an adult stand-in as the learner and a shaded transcript area. Both heads were separate and clear of that area. These are isolated projection checks with the second opening angle, simple lighting and no scenery. The keeper study tests his size and costume only, as he uses the game's own island camera.

I built the look's pool hall and museum, ran the dialogues through TalkCam with the room Block test against their fixed geometry and checked the navigation grid. The approach points were clear, there was a path to the spawn and both faces had an open line of sight. Tina used the opening, shoulder and close shots. Ben also used the hands shot at payment. Moving guests and the actual hand poses still need a visual pass.

The ordinary phone launch timed out after ten minutes. Two Chromium runs with a saved player, timed voice stand-ins, shader warmup reduced and rendering on demand reached the cinematic town in about 14 minutes at desktop size and 20 on phone. I measured the camera, transcript and game state in those runs. The tabs were loaded before the last framing adjustment. For Earl both awarded the map and returned to the cinematic follow camera. A brief backward keypress gave too little displacement to confirm walking at this frame rate. The table leaves unverified checks open.

| Talk | Computer 1280 × 720 | Phone 428 × 926 |
| --- | --- | --- |
| x01 Tina | Geometry and dialogue pass. Check guests, chalk and walk out | Check guests, chalk and walk out |
| x03 Earl | Completed. Check walking and street view | Completed. Face inside free area. Check walking and street view |
| x04 Maren | Completed, passport gesture, note and follow camera. Check counter and walking | Reached first question. Near head at left edge in earlier camera. Check revised shot and ending |
| x05 Keeper | Check island camera and walk away | Check island camera and walk away |
| x06 Bram | Gate and path pass. Check directions shot and pebble in hand | Gate and path pass. Check words and pebble in hand |
| x07 Fern | Bridge remains locked. Check seated figure | Same gate blocker. Check seat and words |
| x08 Old Oak | Blocked by Fern. Check ending and leaf in hand | Blocked by Fern. Check overlay and leaf in hand |
| x09 Ben | Geometry and dialogue pass. Check cast and tickets in hand | Check cast, booth lettering and tickets in hand |
| Lizzie | Mode name forces a style change | Same mode mismatch |
