no new light

# Puerto Colibrí · the loudspeaker truck

- **An announcement with no truck.** In `ads/world.ts`, TownAds adds its mesh to the old scene. The cinematic town has its own scene and its fleet only knew about rides, the taxi and ambient traffic. Added one read-only TownView entry in `real/cinematic.ts` and `Game.ts`. It reads the live mesh’s x, z and heading and the active announcement, including its timed fallback when recordings are missing. The caption queue can outlast the call. Only the Spanish game starts TownAds.
- **Clearance to check.** I take the game’s mesh as authoritative. In `ads/truck.ts` the 2.1 m offset applies to West and Center. Oak runs at z = 40.9 and Main at −11.4. The Spanish hatchback at (−42, 41.46) is only 56 cm from the Oak path centre. The two half widths in the car files total 1.73 m. Oak’s eastbound colectivo is 1.8 m from the path, even before allowing for mirrors. I’ll check all four bends too.

Based on `origin/realistic-sample` at 44a57e0fd. Round two’s own branch and push rules apply. No tomas.md in the hunt folder.
