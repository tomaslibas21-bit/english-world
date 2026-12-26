no new light

Based on mh/live at 818e6b94. The airframe is its own loose Kit. Its high wing,
glazed cabin, bracing, fixed gear, blue fin and blurred propeller cost 2,306
triangles together, checked by building it in Node and counting indices.
Type check clean. The game supplies the pass and the print. I take the order
to include lifting the cinematic guard in Game.startAds, since on this base
it prevents BannerPlane and the development preview from starting at all.

TownView now lends the live aircraft position and board mesh to a lazy
import. The print follows the atlas UVs on both faces. A 40 by 8 cloth grid,
towline, three bridle strands, spar and two weights bring the total to 3,194
triangles plus four lines. A full pass at 20 steps/s on both tiers in Node
kept the leading edge fixed, the board centre and texture matched, and left
the atlas alone at disposal. Type check passed.

The phone preview started with __ads.planeNow(). At (-30, -66) the entrance
of The Pier fills the view and hides most of the pass. I am also checking
the open shore and looking out from the pier. The game caps each step at
50 ms, so on this software renderer I sample game time as well as waiting
four seconds. Still to check are both screen shapes, moving shade and sound.

The motor uses a Web Audio periodic wave, slow throttle variation and a
small Doppler shift. It follows the world bus, ambience switch and volume.
An offline Chromium render at full volume, 36 m in from the flight path,
measured −42 dBFS per side on centre and −52/−65 dBFS 100 m to the west,
swapped to the east, silent at 150 m and after stop. Type check passed.

Shadow assumption: the game keeps both tow and aircraft at z = −101. The
town's sun would put their shadow still farther out to sea. To meet the
shoreline requirement I offset just the shadow by 38 m towards the beach
and retain the town's light direction and the game's changes of altitude.
A simple outline enters the moving shadow map for sand and people and
the learner's smaller map only when near. The bay has its own surface
following the same swell, fading in the shallows. Highest added cost in
the two-tier pass check was 6,794 visible triangles plus 17 for each
shadow map and four line segments. Type check passed.

Read “Top down!” from the promenade and Harbor Road on desktop, and
“Got the keys?” from open beach and promenade on phone. All 44 real tests
passed. Full-size desktop inspection exposed a kit category being used as
alpha in the film buffer. Normalized this on the aircraft and delayed the
fade until shader warmup. The pass check now also verifies that the buffers
stay still off camera, with silhouette and sound tracked separately.

Integration with live-boards: enable the existing TownAds source once.
In this plane-only branch the look supplies an empty fixed-board zone to
TownAds.update, so the learner gets no prompts for invisible posters.
Restore zone: this.zone.id there when merging the ground boards. Keep the
display camera for observation. The flight still follows planeAllowed.
Checked a natural start at 180 game seconds, click on the real headline,
end of pass, preview, interruption and fixed-board visibility with TownAds,
the game data, a canvas stub and in-memory progress. Vite built a separate
12.91 kB plane chunk (5.82 kB gzip).

The motor also goes quiet if no town picture arrives for 1.5 s, as can
happen on the road or the open sea. A mock audio graph verified mute,
expiry, restart and disposal. The longest headline, “Slow down, please!”,
was clear at (50, −68) on a portrait phone. The rolling shadow landed
on the wet sand. Extra ad tests hit three time limits with two browsers
drawing at once. I am checking these separately.
