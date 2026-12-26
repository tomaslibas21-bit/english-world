# On the way to a chair

Both towns, all rooms. Your branch `hunt/seat`, your report `tools/real/status/hunt-seat.md`.

The owner at El Muelle (`pics/camila-table.jpg`): "I just sat down near Camila. When sitting down, I go straight through the table instead of around it."
When a talk begins at which one sits (`s84-date` with Camila, dinners, interviews, the doctor, the bank, the library's armchairs, the barber …), the game puts the learner on the chair, and the look lets them glide there.

**Wanted**: they walk round the table, as people do: the way is looked for round tables, chairs, plants and people (`feet.ts`, `rooms/block.ts`, the room's `plan`, `nav`), at a calm walk, they come to the chair's free side, turn, take hold of it or pull it out a little if there is no room, sit down (the recorded way of sitting: `hero-take*.ts`, `hero-move.ts` `sit`), and move in. Getting up is the same the other way round. The camera goes along without passing through anybody.
Longer than 2.5 s from the button to sitting is too long: if the way takes more, begin nearer by a soft cut (the picture melts: `melt.ts`), never through furniture. The talk's text may already be read meanwhile.

Find all seats of all talks in both towns first (a list in your report: room, talk, chair, how one gets there now), then one method for all of them.
Files: `src/game/real/rooms/inside.ts`, `hero-move.ts`, `talkcam.ts`; the game itself (`Game.ts`, `session.ts`) keeps its places.

**Done** when for every seat a row of pictures 0.2 s apart shows a way round the furniture, a body that never cuts a table, chair or person (`check_room.ts`, `stands.ts` measure that), him and her, both shapes of screen. First line of the report: `no new light`.
