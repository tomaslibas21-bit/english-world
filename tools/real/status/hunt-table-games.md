no new light

# Table games, second round

Baseline `origin/realistic-sample` at edb71bce7. I use the requested 50 minutes, both learner models (man and woman), phone and computer, and the modes actually offered by each edition. I count the back key as Escape in the game and check the browser route separately. No owner note in the hunt folder.

## Findings under test

* Maple Harbor's fifth order requires `blueberry_muffin`. The pastry tray in `real/games/barista-things.ts` only makes croissant, donut, concha and cookie. The tongs in `barista.ts` call `pieceAt.get(x)!.clone()` and `Order.eat` clones the same missing pastry. Cinnamon roll is also selectable and has no model.

## Scope

* `createLoteriaMode` in `game/loteria/mode.ts` returns null for English and `Game.ts` only creates the cinema for Spanish. I found no separate English bingo mode. I treat those as edition choices and leave the lesson catalogue alone.
