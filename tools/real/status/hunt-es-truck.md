no new light

# Puerto Colibrí · the loudspeaker truck

- **An announcement with no truck.** In `ads/world.ts`, TownAds adds its mesh to the old scene. The cinematic town has its own scene and its fleet only knew about rides, the taxi and ambient traffic. Added one read-only TownView entry in `real/cinematic.ts` and `Game.ts`. It reads the live mesh’s x, z and heading and the active announcement, including its timed fallback when recordings are missing. The caption queue can outlast the call. Only the Spanish game starts TownAds.
- **Clearance to check.** I take the game’s mesh as authoritative. In `ads/truck.ts` the 2.1 m offset applies to West and Center. Oak runs at z = 40.9 and Main at −11.4. The Spanish hatchback at (−42, 41.46) is only 56 cm from the Oak path centre. The two half widths in the car files total 1.73 m. Oak’s eastbound colectivo is 1.8 m from the path, even before allowing for mirrors. I’ll check all four bends too.

Based on `origin/realistic-sample` at 44a57e0fd. Round two’s own branch and push rules apply. No tomas.md in the hunt folder.

## Motion and first measurements

- In `real/drive/{game,fleet,truck}.ts` and `real/cinematic.ts` the pickup joins the live fleet on demand. The fleet seats its driver from Crowd, places the axles, steers and leans on Stance, casts a moving shadow and feeds the same `sound/hearing.ts` engine and tyre list as through traffic. `cars/{garage,types}.ts` use the existing second paint and fade uniforms for this car. Its fade in takes 0.65 s and out 0.55 s.
- Ran `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/truck.ts`. Sampling the game’s round every 10 ms gave 246.97 m in 47.50 s. The view tracked every pose, wheel travel was within 6 cm over the lap and the pickup faded away. The nearest tree or lamp cleared by 0.958 m allowing a 35 cm square half width per trunk. No trees need moving. The hatchback overlapped by 1.173 m. All four central lanes cross the truck’s path at the bends if vehicles arrive together.
- **Equipment.** Made the rack and bed boards in `real/drive/rack.ts`. I chose opposed flared grey horns, so the call carries in both directions. The cable runs to the passenger window. The signs say “La Voz del Sol” and “Puerto Colibrí”. Ran the builder with the town canvas stub on both tiers. Top at 2.32 m, fittings within the 89 cm half width, 1,648 phone / 2,468 computer triangles. A 30 ms call step tipped the horns 0.0135 rad, releasing the call returned both axes to zero. Type check passed.
