# Rooms D: halls (taken 24 Dec 12:00)

Order: airport, station, museum. Each: old room looked at, plan kept, shapes, quick light, checks, played in the game.

Done (shapes and quick light looked at; the last light comes by itself)
- **Aeropuerto** (`airport.ts`): one long vault of bent wood and woven palm with a band of sky, glass to the apron with the plane to Mexico City, a flock of
  58 wooden hummingbirds, a painted wall, the town's bird inlaid in the floor. All the counters, signs and lanes of s64a–c and s65a, b, Agente Medina's beagle,
  21 guests. Played on computer and phone: in, to four of those one talks to, a talk opened, out.
- **Terminal de Autobuses** (`station.ts`): a hall of the fifties: five vaults of brick with glass lanterns, bottle green tiles, curved benches on a carpet of cement
  tiles. Route 7's bus at its bay with the front door open, Don Raúl's TAQUILLA of oak and brass, the board of flaps with s67a's times, a map of the journeys in
  tiles, the public telephone, cash machine, shoeshine, papers, parcels, a snack bar. 14 guests. Played on the computer: in, a talk with Don Raúl, to Ana, to the telephone, out.
- **Museo de la Costa Maya** (`museum.ts`): pale and tall, the far wall of rose-brown chukum under a slot of daylight, round openings like moons in the ceiling. Three
  carved stones, a chac mool with "Por favor, no tocar", four cases (painted vase, bowls, jade mask, incense burner), the old town as a model, Iván's desk with
  audio guides, bag check, restrooms, lift, the little cinema with its film's title, "Colores de la noche" in indigo up to a doorway of stars at the top of the
  stairs, shop and café. 15 guests. Played on the phone (in, a talk with Iván, to the cinema, to the stairs, out) and on the computer.

Numbers (triangles without people)
| Room | computer | phone |
|---|---|---|
| airport | 268,000 | 151,000 |
| station | 117,000 | 73,000 |
| museum | 137,000 | 94,000 |

Added for everybody
- `travel.ts`: suitcases of five kinds, seats in rows, belts between posts, hanging signs with small pictures (`way`), boards of flights, screens, keyboards.
- Everybody in the three halls can be reached (`reach.mjs`).
- `espresso` with `cups: []` has no cups on top (they are 12,000 triangles). Leaves inside `k.with({ pc: true }, …)` stay out on phones now.

Open
- The apron and the plane stand only outside the airport's own back glass (`outside` in `airport.ts`); in the town there is still a lawn behind the terminal.
- airport is over the limits for phones (151,000 triangles, 120,000 wanted): mostly plants, birds and signs.
- The guests are the ones every room has; job "The background people" is making them better.
