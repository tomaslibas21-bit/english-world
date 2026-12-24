# Ordinary computers: half the memory, a steady pace

You are a senior graphics programmer who makes three.js games run well on ordinary laptops. The owner of the game, Tomas, wants several chats to work side by side on 24 December 2026, each on a machine of its own, until Friday
25 December, 8:00 Kaunas time. He isn't online for questions: decide, go on, and write down what you decided. Read `tools/real/WORKING.md`, `tools/real/README.md`, `tools/real/status/phones.md` (all of it: rules and tools)
and `src/game/real/thrift.ts`, `squeeze.ts`, `glance.ts` first; their rules always hold.

Phones went from 1270 MB to 690 MB today. Computers did not: the whole game takes about 5.4 GB there (page and graphics process together, measured by the private page's chat at 17:50 on a MacBook Pro M2 with 16 GB; free memory ran out several times).
Most of Tomas' learners are over 40 and have a laptop of a few years ago with 8 GB and graphics built into the processor. On such a machine this must neither swap nor stutter, and it must look the same.

1. **Measure**: the page's process and the graphics process (`ps` on the machine, `performance.measureUserAgentSpecificMemory`, what `weigh.mjs --pc` counts handed to the card) at the start, in the street, in the café, back in the street, after five rooms, surfing, the grotto,
   driving. A table before and after in `status/computers.md`. What grows and never comes back?
2. **Pictures on the card**: `squeeze.ts` makes finished pictures four times smaller on phones (ASTC). Do the same for computers: ASTC where it exists (every Apple computer), else BC7 (`EXT_texture_compression_bptc`), else BC1/BC3 (`WEBGL_compressed_texture_s3tc`), worked out on the card in the
   same way, a band at a time, each compared with the large one before it takes its place. Relief pictures need two channels in good quality (BC5 or BC7). Light maps and faces only if one can't see it at four times the size.
3. **Shapes**: what is far away or behind something in the plain version; short numbers for positions, directions and colours; the page's own copy let go (`slim`); nothing kept twice (town and rooms share the furniture's shapes; hair of people who have left).
4. **What was built and isn't seen**: the town while one is in a room for longer, rooms one has left, the grotto, the surf, the cars' detailed insides, films' buffers of another size. Give back, and make again without a hitch.
5. **Three steps of quality that nobody has to choose**: full, middle, light. Begin with what the machine tells (`WEBGL_debug_renderer_info`, `navigator.deviceMemory`, `hardwareConcurrency`), then go by the pace: under 40 pictures a second for five seconds one step down, over 58 for a minute one step up,
   never back and forth. What goes first: shadow size, mirror pictures, far people, plants far away, number of samples in the depth of field; the last thing is a slightly smaller picture (not under 85 %). Never in the middle of a talk. The settings show it in one line and let one choose.
6. **The pace**: with the processor slowed down four times (`Emulation.setCPUThrottlingRate`) and a small graphics card (or none): walk through the whole town, drive, talk: nothing over 50 ms, a room entered within a second.
7. Pictures before and after at 1440 x 900 and 1920 x 1080 in twelve places: if you see a difference, find another place to save.

With the style off nothing of this is downloaded or run. The phones' chat is still at work in the same files: small steps, share often. Share each finished step (`tools/real/share.sh`), keep `tools/real/status/computers.md` up to date. Before you stop: a short summary in simple English for Tomas
(a language teacher, not a programmer): what kind of computer runs the game well now, in numbers.
