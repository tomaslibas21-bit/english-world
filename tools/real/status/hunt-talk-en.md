no new light

# Maple Harbor conversations, second round

I used the 50 minutes and English edition in the assignment. Base `origin/realistic-sample` at `edb71bce7`. Maple Harbor's own speakers are in `src/content/npcs.ts`. I used its Lithuanian interface, the cinematic style and both the ordinary and doubled in-game text scale. I treated a control as reachable if the player can bring it into view and press it, including by scrolling its own panel.

## Findings

1. **The reply disappears at large print.** I mounted the game's Conversation with a Sunny Cup session (`s72-cafe`), translation and pronunciation on. At 844×390 and 200% the typing row ended at y=459, outside the clipped card. Only 7 px of the answers remained. At 1024×768 and 1280×720, even without typing, the microphone hint took the whole answer area. The examples, help and retry choices had just 4 px. I saw the cutoff in Chromium and measured the grid and scroll areas at all ten sizes.
