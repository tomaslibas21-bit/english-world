no new light

# Maple Harbor with the original blocks

I used English main `e77f5d94` and the fetched `mh/live` tip `818e6b94` (the checkout tracks only origin/main). I took “off” to include both an ordinary production build even with `?style=cinematic` and a trial build playing blocks. Dev enables style selection even with the variable unset. The private page deliberately opts into cinematic and supplies its own microphone policy.

## Findings and repairs

- In every style, the new stacking rule put a phrase-save button above a translation star's extended hit area. Confine it to the film UI so ordinary talks and small games retain main's hit testing.
- The private page's speech check treated any recognizer's `.off` property as a denial, even a method on a browser wrapper. Only the private build should interpret that flag.
- A nonempty default style, even blocks, forced new phone players into 3D. Reserve this exception for an active cinematic default. Respect an explicit play mode and a saved style or URL override.
- Switching between original trial styles also wrote an extra place save. Reserve this for switches into or out of cinematic.

## Initial check

Both ordinary builds passed `node tools/real/check_dist.mjs DIR en`. Before repairs main had 28,019 files / 299,458,699 bytes and the incoming branch 28,018 / 299,433,079. Vite no longer copies the unrequested 35,382-byte road mode TypeScript source for a dev-only retry URL. The remaining files grew by 9,762 bytes in total.

`CHROME=/usr/bin/chromium node tools/real/old_look.mjs en 5312 5320` passed against those builds. The ten pairs of call and triangle counts matched, with no look request. All 180 movement samples matched (path SHA-256 `aadda0b040ccf4eaff598f15f3665259a4c4e71bbb790161b4b0c74ef14c55d2`). That check compares counters and coordinates. Pixel comparisons, final build details, file audit and test results follow separately.
