# Town, fourth round 9: the look of cars (24 Dec, 20:39 to 21:40)

Beside `town-taxi`, `town-car`, `town-gas`, `town-police`. What was different: every car mirrored the taxi stand wherever it stood, glass was pale and milky, coloured paint chalky, tyres brown, sills clean, headlamps flat grey.

- **Cars mirror the street they stand in** (computers: paint, chrome, glass, lamps; phones: glass only). The windows' small map of the town (`town/glass.ts`: `carMirrorGlsl`, `carMirrorOwn`) is looked through from every point of a car: the house across with its windows, foot and cornice, the tree with sky between its leaves,
  clouds, the ground in its own light, people and other cars. `gFine`: how wide a pixel's look is; fine leaves melt into an even tone with it, so nothing flickers. A car leaves itself out (nearer than 2.75 m). Without a `field` (rooms) all is as before.
- **Glass** is darker (what is behind it goes through two panes: alpha .56), mirrors twice as much, less film of dust.
- **Paint**: deeper colour under the clear coat (white ones hardly), taxis whiter; runs and specks of old mud along sills and bumpers (`run`, `sp` in `paint.ts`), hardly any on chrome; taxis dustier than others (`lookOf`).
- **Lamps**: reflectors are polished and fluted; amber darker. **Tyres**: dark grey with dust instead of brown.
- **Mistake found**: in the round old car the striped cloth lay outside on the bonnet (`things.ts`: only under glass or under the roof now).

Triangles and downloads: as before. Not measured: speed on a real graphics card (the mirror takes up to 22 steps a point of paint, only within 48 m).
Open: the map knows no canopies (under the gas station's roof the bonnet still mirrors the sky), no lamp posts and no palm trunks.
