# Lantern Tide — The Dusk Fisher

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/hanhk112023-jpg/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/hanhk112023-jpg/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A fishing game built for the [make.fun](https://make.fun) bounty
"Make the best fishing game".

Charge your cast and throw the line into painted water. Nibbles are lies —
wait for the bobber to plunge, set the hook, then fight the fish on a
**tension line**: hold to reel, keep the marker in the green, ease off in
the red or the line snaps. Three spots (Willow Pond, Ember River, Moondeep
Lake), a day that turns from dawn to night, and twelve original species —
from the Pale Minnow to The Gilded One, who only rises at dusk on black
water. Every catch is counted in the **Fisher's Log**; coins buy better
rods, line, bait and lanterns in the **Lantern Shop**, so the day's worth
is always on show.

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

Hold **Space** or mouse to charge the cast, release to throw. Press again
the instant the bobber plunges to set the hook, then hold/release to reel
against the tension meter. **L** opens the log, **B** the shop, **1–3**
travel between unlocked spots, **Esc** closes panels.
`?seed=N` makes the water reproducible; `?scene=reel|cast|catch|shop`
stages a moment of the day (used for the screenshots).

## Layout

- `game/index.html`, `game/style.css` — page shell, HUD, log/shop panels
- `game/src/fish.js` — 12 species, 3 spots, times of day, gear, weighted bites
- `game/src/render.js` — painted canvas scene: sky, shore, water, fisher, line
- `game/src/main.js` — cast/wait/hook/reel logic, panels, staged scenes
- `game/src/audio.js` — WebAudio synth: plop, bite blip, reel clicks, chime
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
