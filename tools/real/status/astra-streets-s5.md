# Puerto Colibrí on foot · Street pass 05

Outdoor changes are local. The owner will rebuild the light and walking map with the other work. The old light marks the pharmacy, café walls and market paving especially. No shared bake, map or character data changed.

- [Walk](../../../shots/WALK-s5.md) · [Report](../../../shots/REPORT-s5.md) · [Compare](../../../shots/COMPARE-s5.html). Sixty cameras at 1.65 m on both tiers. The matched pictures peak at 396,704 triangles and 413 calls on phone, 980,553 and 581 on computer. Calls fell in every comparison.
- [Pavements](../check_pavements.mjs) found no conflicts for 1,026 objects and 64 route checks on a fresh map. The player also passes the blue water trike in both directions. The original map still flags two pharmacy pots, a scooter and a bench. Run `bash tools/real/heavy.sh node tools/real/check_pavements.mjs --fresh` to test without replacing anything, or omit `--fresh` after rebuilding.
- [Room previews](../street_rooms.mjs) use 54,128 bytes. Run `node tools/real/street_rooms.mjs` after packing new room views. Estimated increase with compressed code is 69,665 bytes. The sample also uses the existing ambulance.
- Type check has only the known missing barista audio manifest. Follow up on shadows, crowd passing and glass in motion with the new bake.
