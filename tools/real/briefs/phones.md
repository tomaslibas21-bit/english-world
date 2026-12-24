# Phones, loading and slower computers

You are a senior graphics programmer who makes three.js games run well on phones. The owner of the game, Tomas, wants several chats to work side by
side on 24 December 2026, each on a machine of its own, until Friday 25 December, 8:00 Kaunas time. He isn't online for questions: decide, go on,
and write down what you decided. Read `tools/real/WORKING.md` and `tools/real/README.md` first; their rules always hold.

The realistic look has grown fast today: people, plants, rooms, cars. Tomas plays on an iPhone 13 Pro Max, many of his learners have weaker phones. His
limits, in his words: "no more triangles than that [about 515,000], under 0.5 MB extra download, no lower resolution".

1. **Measure first.** For the phone's and the computer's tier: triangles, drawings and graphics memory in all places of `sample/page.ts` and `town_shots.mjs`, in every finished
   room with its guests (`room.mjs --phone --guests`), in talks, in the mini-games that have their new look; what is downloaded at the start, what later, what a room adds
   (a table in `status/phones.md`, before and after). Known already: phones reach 614,000 triangles in some places since the new plants.
2. **Bring phones under the limit** where nobody sees it: levels of detail for people (hair is most of it), plants and props by distance and by how much of the picture they fill;
   merge drawings; nothing drawn that is hidden (a whole room behind a wall, the street while indoors, the town while surfing). Compare pictures before and after at the
   phone's own size (430 x 932 at three pixels a point, and held sideways): if you can see a difference, find another place to save.
3. **Loading.** Only what the first view needs before the game starts; the rest while one plays, without stutter: shaders made ready ahead (`compileAsync`), pictures handed to the graphics
   card one at a time, a room and its people begun when one comes within 12 m of its door. Entering and leaving a room: the black pause at most half a second in a built version
   (measure it built, not with the development server).
   **Memory** counts as much as triangles: an iPhone closes a page that takes more than about 1 to 1.5 GB. Town and El Muelle together were about 3 GB of pictures and shapes on a computer. Measure it
   (`renderer.info.memory`, sizes of all pictures and buffers, by place and tier) and bring phones under 700 MB: pictures compressed on the card (KTX2/ETC1S or UASTC, with a free encoder, made once
   and stored) or smaller where nobody sees it, shapes as short numbers, shapes let go in the computer's own memory once they are on the card (`onUpload`), the town's pictures let go or made
   small while one is in a room, a room's let go when one has left it.
4. **Steady pace.** Film or log the time of each picture while walking through the whole town: name everything over 50 ms and take it away. Weaker computers (graphics built into the
   processor) get a middle setting by themselves when the pace stays under 40 pictures a second for five seconds: first fewer far things, then softer shadows, never blurry.
5. **The live game must not notice:** with the style off nothing of all this is downloaded or run (check with the network list of a built version).

Share each finished step (`tools/real/share.sh`), keep `tools/real/status/phones.md` up to date. Before you stop: a short summary in simple English for Tomas (a language
teacher, not a programmer): what a phone gets now, in numbers, and what is still too heavy.
