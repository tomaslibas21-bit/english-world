# The private page: the whole game in the new look, for the owner's phone and computers

**Since 26 December there are three pages with the filmed talks; these are the ones he plays. All three only he can open:**

| | address | slug | made from |
|---|---|---|---|
| Puerto Colibrí, sample | https://claude.ai/artifact/VoaYFAgv8ugNyLgZ2f5o2k | `e940c3cd-7e3c-485f-a6ba-e4ce40ca7bfd` | `realistic-sample` |
| Puerto Colibrí lietuviams, sample | https://claude.ai/artifact/8U2baMgdjvjtbUJh4XzLgw | `3c76093a-ee27-470c-aa6f-6c91f84665e0` | the same, `VITE_LEARNER=lt LEARNER=lt` |
| Maple Harbor, sample | https://claude.ai/artifact/BiDvQjaa2xdUUXV5ZfSeGf | `56bcd80b-82f0-4ef8-bf01-27b54ae27308` | the branch `mh/sample-page`: `mh/live` with the people's own chat's work joined in |

They are built with `VOICES=1 TALK=film`, `FILMS.json` (the films' addresses on the page) and a folder of voices, and this can be done in the cloud (a few minutes each, no graphics card needed):

    VOICES=1 TALK=film npx vite build --config tools/real/page.config.mjs --outDir X/built --emptyOutDir
    node tools/real/pack_game.mjs X/built X/o --films=X/FILMS.json --voices=X/voices

(`EDITION=en` in front for Maple Harbor.) Then compare the checksums of `X/o` with `list_files` of the page and send only what differs, with `base_version`; 256 files and 64 MiB a call, 512 files a page. Two things stay as they are online: `x/town.json` (the cloud's build of it differs from the Mac's
for no reason) and, for the Lithuanian page, `index.html` (the one online holds the addresses of its own store of films). For Maple Harbor go on from `mh/sample-page` and merge `mh/live` into it; to start again from `mh/live` with `take_people.py` lost films and neighbours on 31 December.
In a new checkout `public/ads` has to be there, else the page has no advertisements.

What follows is about the two older pages without films, and about how every page is made and tried.

(Puerto Colibrí's. Maple Harbor has one of its own, made with the same tools: see "Maple Harbor's page" below.)

Address: https://claude.ai/artifact/WWh6Sp1oUnqeqpMP48Yv9G (slug `eefe4c98-6cf9-432e-9604-7d0a8c1ccffb`). Only Tomas can open it; nobody but him changes who may
see it. Say "created" or "updated" about it, not "published". With `#check` at the end of the address a box in the corner says how far the start is, how smooth
it runs and what goes wrong (it doesn't ask for the microphone then): the thing to ask for when his phone does something odd.
Its version now: `1798273894-7245`, 26 December, 10:31, from 13831136e, 490 files: Don Beto and Doña Toña are back at the lotería; the desert road and the open sea can be played; the plus beside a sentence can be pressed, and "¡Atrás!" in the pool stays in one piece.
(Before it: `1798268931-caab`, 09:08, from 7955b05b1, 490 files: the town's light in two pictures for each part, brightness and colour; the lotería without its two people, and road and sea only said that one should talk with people first.)

## Bringing it up to date

1. The newest state of the branch in a working copy of its own (on the Mac: `~/claude-work/_light/pagewt`, all of it at once: `~/claude-work/_light/pgw/new.sh`). The sparse checkout there needs
   `public/audio-es`, `public/scenes-es`, `public/scenes` and `public/ads`.

       npx vite build --config tools/real/page.config.mjs --outDir ../pgw/built --emptyOutDir
       node tools/real/pack_game.mjs ../pgw/built ../pgw/o --sent=tools/real/page-sent.json

   The second one writes the page (`o/`), its list (`o.json`) and says which files have to be sent and which removed. "new folders without a rule of their own" and "START names a file
   that isn't there" want a look into `RULES` in `pack_game.mjs` and `START` in `page-editions.mjs`.
   (The page has no recorded voices, the device says everything. Whatever in the game asks whether there is a recording has to be looked at for that: the words of the desert road and the open sea were only those with a recording, so there were none, and
   both games only said that one should talk with people first; `words` in `page.config.mjs` lets them take every word. With it Puerto Colibrí has exactly the words of the course's own game, Maple Harbor a handful more. Found on 26 December, once the test went in
   through the real entrances. Still without a voice for the same reason, because they play recordings only (`recordingOnly`, `hasClip`), in both games: the phone booth and the notebook (both write that the recording can't be reached), the "listen" of the advertisements and of the picture
   stories (the button isn't there), the talking stones in the caves (Maple Harbor's show their words at once, Puerto Colibrí's when one asks for them), the trainer's calls in the gym, the surf teacher during the ride; in Puerto Colibrí also the talk at the pool and its calls, Inés
   on the cenote tour and the talk at the cinema's till; in Maple Harbor the one call in the film, the talks inside the cave, the surf teacher's repeat button and what the people in the street say to each other. Read in the code on 26 December, not yet listened to.)
   (Files of the game that are all called `mode.ts` or `scene.ts` carry their folder's name in the page, `road-mode.js`, so that a new one moves no other.)
   `START` is what comes down behind the title page, in two parts: first what the flight waits for, then (`then`) what the airport and the first talk need; `who`: their own figure (1 MB), as soon as it is known which. When
   the start of the game has changed: empty that list in a copy of the page (`const START = {}` in its `index.html`), play up to the airport with little reading (`--read=2 --whole --steps=title,flight,airport`, on the Mac: with a
   real graphics card it takes a minute) and see in `requests.json` what is asked for before the flight begins and what after it (last done on 25 December at 22:58). What isn't in the list comes all the same, only later.
2. Try it as it will run: `node tools/real/page-serve.mjs ../pgw/o` (the host's policy, a sandboxed frame), then `node tools/real/page-play.mjs http://localhost:5432/ OUT` and the same with
   `--phone`. **The last line must say `RESULT ok`**; else it says `RESULT 3 problems: …` and names each: a wait that took too long, a mistake on the page, files that didn't come, a program that isn't drawn, a talk that stands still, a small game that doesn't
   start, play or end. `RESULT cut off at STEP` is no fault of the game: the browser was closed under the test (`quiet.sh` does that as soon as somebody touches the Mac); play it again. A line that begins with NOTE is no problem (Puerto Colibrí's page has no list of songs, so its café has no karaoke). The step `modes` plays every small game as a player does: put at its entrance, E (on a phone the round button), up to its screen, one
   input, out by its own Exit, with a picture before the input and one after it (`m-ID-1.jpg`, `m-ID-2.jpg`; what went wrong: `m-ID-wrong.jpg`); `--only=road+sea` only these. A new small game needs a line in its table (`GAMES`), until then it counts as a problem.
   All of `title,flight,airport,talk,town,cafe,hotel,sea,car,modes,again` takes about five minutes on the Mac for each size. After changes in `page.config.mjs` also `--steps=title,pieces` (each file of code loaded by itself: two
   that wait for each other say so).
   A bad line: `page-serve.mjs … --drop=2` breaks it twice for every packed file and picture; the game must start all the same. A slow one: `--line=60`, 60 KB a second for
   all files together. (The game gives up what has come to a standstill, `src/game/real/line.ts`: a room after 50 seconds without a byte, the start after two minutes. It can't see the bytes of a pack, so the page's helper tells it of them:
   `window.__arrived`, put there by `page.config.mjs`.) A browser without 3D: `page-play.mjs … --nogl --steps=title,nogl`.
   A sharp screen (`--dpr=2`, the large waiting pictures) and a phone's size in the cloud: there the browser gives a framed page only a half or a third of its place, so serve it with `--plain` and open
   `http://127.0.0.1:5432/_f/v1/`. Without a graphics card one doesn't get past the flight in useful time: the airport and what follows need the Mac.
   On the owner's Mac only while nobody sits at it, at low priority (`~/claude-work/_light/pgw/quiet.sh COMMAND`; `looks.sh` waits for that by itself).
   Times only count with the page in front: in a tab behind another one timers run once a second, and the start takes two to five times as long (pictures taken of such a tab are grey meanwhile).
   Once with `--window` too: only a browser with a real window has Chrome's watchdog, which ends the graphics process when it hangs for too long. After three times within a few minutes Chrome switches graphics
   off until it is restarted (the page then says "The game could not load" and, since 25 December, what helps: quit the browser and open it again; `#check` shows "GL_RENDERER = Disabled"). That happened in the Mac's own Chrome on 24 December at 19:46, 19:47 and 19:49.
3. Send only what has changed, all in one call if it fits: the tool `publish_files` with slug, base_version (from `get_artifact`), the files, and what is gone under `remove`. (`list_files` gives the
   page's own files with their checksums: the first 16 signs of each are those in `o.json`.)
4. Copy the list that was sent (`o-es.json`, `o-en.json`) to `tools/real/page-sent.json` or `page-sent-en.json` and share it.

What the page has now is tagged `page-live`, Maple Harbor's `page-live-en` (on the Mac in `~/claude-work/_light/pagewt`, in the cloud in the common repository; not on the remote). The page as it was sent lies on the Mac in
`~/claude-work/_light/pgw/o-es` and `o-en` (or is built again there in a minute: `./new.sh es page-live`), and `WHAT-THE-PAGE-HAS.txt` beside it says what went into it. The next page is made from there, or from a newer state whose light fits its shapes. Move the tag along.

## Maple Harbor's page

Address: https://claude.ai/artifact/WZev3YBqRDVw5Vg7wn2GWR (slug `ef682ffc-b51d-46c6-bc0d-4b94bd669c7e`), created on 26 December at 03:25. As with the other one: only Tomas can
open it, and nobody but him changes who may see it. Its versions (the first three steps of its history are incomplete; `1798261116-d1cc` is the one before it with files nobody asks for yet):

- 26 December, 10:39, `1798274389-f354`, from 712dda586 of `mh/live`, 459 files: the desert road and the open sea can be played (until now they only said that one should talk with people first); whoever one speaks to in the street is seen in the new look, with what
  they carry, where one really looks; the plus beside a sentence can be pressed.
- 26 December, 09:15, `1798269332-c822`, from 9c8e78f6f of `mh/live`, 459 files: the town's light in two pictures for each part, brightness and colour; leaves in the shade shine pale, not teal; swimmers and boats stop before the lighthouse
  island's rocks, not in them; the cinema's exit is lettered in English.
- 26 December, 08:13, `1798265627-fa7a`, from 7f8777dc4 of `mh/live`, 449 files: fourteen of the people one talks to have photographed heads, hair and clothes, with softer necks and collars; English on everything the new look paints
  (arcade machines, the reading seat's book, the café's cups, surfboards, boats, the meeting's screen); the townspeople travel four to a pack.
- 26 December, 07:39, `1798263554-6654`, from e7bd33a5e of `mh/live`, 468 files: the learner in autumn clothes (knit, jeans, boots), fewer white grains behind blurred hair; Harbor Market's lettered cash machine and its light; the
  library's name outside; new lists of the graphics card's programs; the page says why books and songs don't come whenever one asks for them, and a line of a talk ends before the game would ask for a tap.
- 26 December, 06:59, `1798261181-a79a`, from **2065fbdcd of `mh/live`**, 468 files, 157 MB: the real live game in the new look, with what only that one has (Go Fish, surfing, the lighthouse island and its keeper, more people to talk to, its advertisements, library and radio).
- 26 December, 06:26, `1798259196-1921`, from 704223668, 461 files: the arcade's machines and its list of games are in English; nobody runs into furniture that isn't drawn or walks through what is; printed goods keep their labels in
  every room; two of the four arrivals at the airport come from abroad; slower computers draw fewer points and get a sharp picture all the same.
- 26 December, 04:40, `1798252841-ad36`, from 185d77323, 461 files, 149 MB: fall trees made anew (small leaves in open sprays, whole limbs in one colour, white pines with needles); every room's windows show the town's own
  streets and the harbor; round spots of sun under the trees; the small things one is given are lettered in English; turning the view no longer marks the words over the picture.
- 26 December, 03:27, `1798248429-8843`, from 01d4f2d87, 462 files: the first one.

**From now on this page is built from the branch `mh/live`** (the live game's own line, with the look brought in; it shares no history with this branch): on the Mac `./new.sh en origin/mh/live` in `~/claude-work/_light/pgw`. The page's tools stand there too, with
what the live game needs: songs, books and their pictures live on the course's site, which a page can't reach, so its helper answers for them at once and says why; the strip for mistakes is an empty one. `page-sent-en.json` and this text are written on both branches.
The live game's advertisements (`assets/ads-mh.js`) bring 100 internal notes along like Puerto Colibrí's: `pack_game.mjs` there takes them out, too ("100 notes on the ads left out" must stand in what it says).

The same tools with `EDITION=en` in front make it. All the two pages differ in stands in `page-editions.mjs`: title, what the page says about itself, the folder of the voices, the pictures of the
talks, what is never asked for, `START`, the page's own lines (Lithuanian there), and how the names of what it keeps in the browser begin (`english-world`, `puerto-colibri`; each page has an address of its own besides, so neither can read
the other's progress). `pack_game.mjs` stops when a folder holds the other town. `page-serve.mjs` and `page-play.mjs` need no switch: the test reads the language from the page and answers in English there.

    EDITION=en npx vite build --config tools/real/page.config.mjs --outDir ../pgw/built-en --emptyOutDir
    EDITION=en node tools/real/pack_game.mjs ../pgw/built-en ../pgw/o-en --sent=tools/real/page-sent-en.json
    (both in one, on the Mac, in ~/claude-work/_light/pgw: ./new.sh en origin/mh/live; ./new.sh es COMMIT for Puerto Colibrí)

- Its own pictures, light and places (`public/real-en`) are laid over `public/real` by the build itself (`tools/real/maple/files.mjs`); its own shapes are made in the workers too, so whoever changes `worker` in `page.config.mjs` keeps what
  `vite.config.ts` gives it (without that the town came out half Mexican, and no error said so: look at the picture of the flight).
- `page-sent-en.json` is what it has now. (A whole new page goes up in several calls: the first one creates it, the others add to it. The first may not bring the microphone's permission along, the host refuses all of it then:
  `declare_capabilities` with `{"speech": {}}` at the end, which is what Puerto Colibrí's has.)
- Voices as in Puerto Colibrí's page: both lists of recordings are empty, so the device's own voice reads and nobody is asked for a recording. The strip that sends in mistakes stays away (its server can't be reached from a page).
- Left out, because the English game never asks for it: the advertisements, ten of the photo walk's stickers, Puerto Colibrí's phrases. (The lotería's cards are still in it, 1.8 MB, but nobody asks for them any more: Maple Harbor's square has had no card table since 4ba616ec6. `leave` in `page-editions.mjs` can name them, too.) Two of the twelve things of the English photo walk (lighthouse, mailbox) have a sticker in `public/photowalk`;
  for the others the album asks in vain and shows its icon, as the game does everywhere.

## What the host allows (measured 24 December)

- A version holds at most 512 files, one call 256 (removed ones count), 64 MiB, 32 MiB a file. Hence the packs (`x/*.json`) and the code in fewer,
  larger files (`plan` in `page.config.mjs`); on 25 December, at noon, 494 were used.
- Served as they are: html js css json webp png svg mp3 wav woff2 ttf. Not: bin, glb. Base64 in json costs its full third on the way (the host's gzip doesn't shrink it), so what the first minute needs
  stays webp, mp3 or woff2 where it can.
- Every version has an address of its own: nothing old stays in a browser's store, and names need no hash.
- What is unpacked goes half a minute after its last use (`tidy` in `page-shim.js`), the unpacking worker when it is idle: the page holds what the plain build holds, no more. The makers' notes on the ads are left out
  on the way (`ads` in `pack_game.mjs`).
- A file that doesn't come (the line gone for a moment, the host busy) is asked for again for up to a minute, more and more seldom: `PATIENCE` in `page-shim.js`, as long as the game itself waits
  (`bePatient(60000)` in `src/main.tsx`; change both together). One that isn't there (404) is not.
- Refused: other hosts, `fetch("data:…")`, `?name=value` in the address, question windows, downloads. The microphone: only with the `speech` capability (declared): the host asks once,
  on yes the page loads anew; never inside the Claude apps. Without it the game offers to type.
- The recorded voices can't come along: the device's own voice reads; where there is none, a line stays as long as it takes to read.

## Sample pages with the talks as film

For the owner alone, to see "the full finished product" before anything is published (his message of 29 Dec): both games with the new look, the newest people, the talks as film on from the start, and the recorded voices. Made on 30 December out of the state that is on this branch since then;
the pages above stay as they are.
- Puerto Colibrí: https://claude.ai/artifact/VoaYFAgv8ugNyLgZ2f5o2k (slug `e940c3cd-7e3c-485f-a6ba-e4ce40ca7bfd`), version `1798703989-f14b` (31 December, 10:00: what the second bug hunt repaired, 15 files; before that `1798658142-7e41`), 511 files; in its store 241 films (250 MB) and 47,763 recordings (699 MB): the Mexican ones, with which the game begins. For the other two kinds of Spanish (Settings) the device speaks: all three are
  2.1 GB, and a page's store holds 1 GiB.
- Maple Harbor: https://claude.ai/artifact/BiDvQjaa2xdUUXV5ZfSeGf (slug `56bcd80b-82f0-4ef8-bf01-27b54ae27308`), version `1798703991-be7b` (31 December, 10:00, 15 files; before that `1798669859-0876`), 503 files; 213 films (227 MB) and all 33,682 recordings (402 MB). It is `mh/live` as of 2d04750c4 with the people of this branch (`take_people.py`), built with **that branch's own**
  `page.config.mjs`, `page-editions.mjs` and `page-shim.js`; what they need besides (films, voices, strips of pictures) is `git apply …/tools/real/page-maple.patch` in a copy of `mh/live` (`page-films.mjs` and `page-voices.mjs` go beside them). With Puerto Colibrí's in their place the page carries the light of both towns and is 208 MB.

- Puerto Colibrí for Lithuanians: https://claude.ai/artifact/8U2baMgdjvjtbUJh4XzLgw (slug `3c76093a-ee27-470c-aa6f-6c91f84665e0`), version `1798703994-079a` (31 December, 10:00, 15 files; before that `1798664647-1e84`), 511 files, 244 MB; the same 241 films and 22 voice files as the other Puerto Colibrí, copied from its store (`copy_asset`, ten at a time),
  so its addresses are its own: the page is built and packed with the other's `FILMS.json` and voices and then every `/_blob/…` in `index.html` is exchanged by the files' `sha256` (`list_assets` of both); the addresses come in the same order in both, so later versions leave the `index.html` that is online unless something else in it has changed. Build with `VITE_LEARNER=lt LEARNER=lt` (`_light/smplt.sh FOLDER`; to play it there `_light/smptestpack-lt.sh lt FOLDER`, `_light/smptest-lt.sh pc|ph NAME`; `smp/silent.mp3` is 34 MB of silence and has to exist).

**Only the code has changed? Then nothing of the films and voices has to be sent again** (30 December, 21:15): their addresses stand in the page itself (`const FILMS =`, `const VOICES =` in its `index.html`; the list and sizes of the voices are `x/voices.json`, `audio-*/manifest.json` and `repair-versions.json`: `read_file` with `paths` saves them),
so `FILMS.json` and the voices' folder are made out of these, the page is built and packed as below, and only what differs from `list_files` goes up. On the owner's Mac: `_light/smpbuild.sh es|en FOLDER`, `_light/smpmaple.sh REF` (Maple Harbor with the people; the advertisements' pictures are missing in this clone's checkouts and are copied), `_light/smptest1.sh es|en pc|ph NAME`
(plays the packed page there, with the films from the folder and silent voices). `mh/live` alone has no such people: `take_people.py` brings them each time.

Films and voices don't fit into a page (512 files, 256 MB): they lie in the store its host keeps for a page's own files (`upload_asset`, `list_assets`; the page declares `assets`), and the first flight's film with them. Files up to 32 MiB, 64 MiB and 25 files a call, no sound files, but zip files.
The page asks for all of it by the usual names (`FILMS`, `VOICES` in `page-shim.js`); a person's two films come when one gets near them, a recording when it is about to be said, read out of its zip file by its place (the host gives parts of a file: `range`).

    VOICES=1 TALK=film [EDITION=en] npx vite build --config tools/real/page.config.mjs --outDir ../pgw/built --emptyOutDir
    [EDITION=en] node tools/real/page-films.mjs FILMS.json              # which films are still to be sent, call by call (several calls at once are fine)
    node tools/real/page-voices.mjs CLIPS ../pgw/voices                 # the recordings as zip files, two to a call; Puerto Colibrí's: --voice=es_ --lines=~/puerto-colibri-voicing (on the owner's Mac; only read)
    [EDITION=en] node tools/real/page-films.mjs FILMS.json LIST.json    # LIST.json: what list_assets answered, all of it (limit 5000): the films' addresses are in FILMS.json now
    node tools/real/page-voices.mjs ../pgw/voices LIST.json             # and the zip files' in voices.json
    [EDITION=en] node tools/real/pack_game.mjs ../pgw/built ../pgw/o --films=FILMS.json --voices=../pgw/voices

- Each of the two can be left out. Without `VOICES=1` and `--voices` the device speaks, as on the pages above (`VOICES=1` alone: nobody would speak where the game plays recordings only).
- To try it before anything is sent: addresses `/_blob/real/talk/NAME.mp4`, `/_blob/real/flight.webm` and `/_blob/voices-0.zip` …, and `page-serve.mjs ../pgw/o --blobs=public,../pgw/voices`; then `page-play.mjs` as above.
- A whole new page: the first call of `publish_files` with the capability `assets` alone (with `speech` in it the host refuses it), the rest of the files, then films and voices, then `index.html` once more with their addresses, at the end `declare_capabilities` with `{"speech": {}, "assets": {}}`: both, or the one left out is gone.
- Later: only what has changed, as above; a film made anew has a new address, so `index.html` goes with it. (`x/town.json` differs between a build on the Mac and one in the cloud though nothing in it has changed: leave it.)
- Seen in the owner's Chrome: 101 to 120 pictures a second, the first talk with the recorded voice, no mistakes. Worth knowing: a recording the game has at hand already it fetches as a `data:` address, which the host allows nobody (`connect-src`), so the page's helper answers for those itself. iPhones play every line that way.

## For everybody whose files end up there

Ask for every file by its usual name, `.bin` too: the page answers for it, no `.json` version is needed.
`page-shim.js` answers for packed files when they are asked for with `fetch` (page or worker), as a picture (`img.src`) or by a `<style>` the game writes. A sound in an `<audio>` element, a picture in a
style sheet file or in an element's own `style` doesn't pass through it: such files need the rule `""` (stay a file of their own) in `pack_game.mjs`.
