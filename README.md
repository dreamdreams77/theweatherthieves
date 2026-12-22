# THE WEATHER THIEVES

A 3D browser adventure about restoring stolen weather. Built with **Three.js + Vite**; every model, texture, sound and animation is generated in code (no external assets).

Juno (fearless sky-gardener) and Fen (a tall, gloriously pessimistic ex-forecaster with a personal raincloud called Drizzle) travel through four chapters:

| # | Chapter | Weather | Core ideas |
|---|---|---|---|
| 1 | The Sunken Sky | sun | rain wakes Lanternblooms, a sun mirror melts the Sun Gate, wind + frost move feather crates, a windmill lift, free Sunny |
| 2 | The Village of Umbrellas | rain | giant umbrellas open in rain and bounce you up, fog (a stretched low cloud) reveals hidden things, basins fill in order, tickle the Dry Cloud |
| 3 | The Frosted Forest | snow | freeze the river into walkable ice, snow drifts become ramps, warm springs melt snow, a real blizzard (snow + wind) pushes a heavy sled |
| 4 | The Storm Factory | thunder | squash a cloud until it crackles, strike copper rods, power a lift and conveyor, meet Ophelia, make a rainbow to open the Great Jar |

## Play
```
npm install
npm run dev        # http://localhost:5173
npm run build && npm run preview
```
Deployed to GitHub Pages by `.github/workflows/pages.yml` on every push to `main`.

## Controls
| | Desktop | Mobile |
|---|---|---|
| Move / jump | WASD or arrows / Space | left stick / Jump |
| Camera | right-drag, wheel zoom | drag the screen |
| Tools | 1 Cloud · 2 Rain · 3 Wind · 4 Sun · 5 Frost | toolbar buttons, hold **USE** |
| Squash / stretch a cloud | wheel or Q / E | − / + |
| Talk, use valve / jar, trial stone, arcade | F or click a character | Talk |
| Ask Fen for a hint | H or *Ask Fen* | *Ask Fen* |
| Pause / settings | Esc or P | ❚❚ |

Tools: **Cloud** picks up any cloud (click again to drop) · **Rain** rains from the cloud you carry · **Wind** blows a gust at the cursor · **Sun** aims a mirror's beam · **Frost** freezes whatever you breathe on — or, while carrying a cloud, makes it **snow**. A squashed cloud builds an electric **charge**.

## Extras
- **Side quests**: 10 weather favours for the cast (a “!” marks who needs help): Fen’s window boxes, Granny’s hot pie, the festival kites, Tock’s bells and frozen gear, the twins’ snowman, Flicker’s ice samples and storm lamps, Gus’s jammed fans and more. Tracked under the objective and in the pause menu.
- **Weather Garden & Tinker Bench**: a garden island off the home island lights up as each weather returns; the bench spends Sparks (from memories, chapters and trial medals) on two upgrades per tool (also in the pause menu).
- **Combo puzzles & challenge islands**: each chapter has a puzzle only a weather combination can solve (sunshower beanstalk, hail bell, rime steps, thunder jukebox) and an optional challenge island with a harder multi-step puzzle.
- **Story**: clues after every chapter (a watcher on a kite, a note signed “O.”, a scrap of kite-cape), Ophelia’s reveal and motive, Fen’s own story, and an epilogue that returns the weather home, ending in free play.
- **Weather Trials**: a glowing stone near each chapter's start runs a timed challenge (Bloom Rush, Pinwheel Parade, Freeze Frame, Spark Chase). Gold / silver / bronze medals and best times appear in the pause menu.
- **Opening scene**: a skippable 20-second clay cinematic of the weather being stolen, on a new game (replay it from the pause menu).
- **Puffkin Arcade**: a striped booth in every chapter (or *Play mini games* in the pause menu) with six clay-style mini games: **Drizzle Dash** (catch rain, dodge hail), **Gust Glide** (one-tap gusts through a storm), **Weather Pairs** (memory match), **Rainbow Rhythm**, **Snowball Stack** and **Lightning Link**. Keyboard, mouse and touch; best scores and medals are saved.
- **Sticker Book**: 34 clay stickers earned from arcade medals, trial medals, almanac combos, chapters and memories.
- **Installable app**: add it to your home screen (Android prompt / iOS Share → Add to Home Screen); it runs full-screen and plays offline. Phones vibrate on grabs, lightning, medals and more (toggle in Settings).
- **Claymation look** (inspired by HollowTide): thumbprint relief, a 12 fps "boil", characters posed on twos, warm studio light and satin sheen. Anti-aliased post-processing (4× MSAA) with a gentle sharpen and soft rounded clay grass tufts.
- **Settings**: volume, music, reduce motion (no shake/flash/boil), larger text, invert Y, glow & film effects, claymation look, on-twos posing, classic thin grass.

## Systems
- `src/core` game loop, input (keyboard / mouse / multi-touch), camera, tools, progress save
- `src/weather` clouds (rain, snow, charge), gusts, frost, sun beams, lightning bolts, particles
- `src/world` islands, terrain / walkable surfaces, flora, props, puzzle machinery
- `src/characters` Juno, Fen, Puffkins, Sunny, data-driven NPC cast (8 supporting characters)
- `src/chapters` chapter 2–4 worlds and story logic · `src/puzzles` story state machines
- `src/ui` HUD, dialogue, memories album, pause/settings · `src/audio` synthesised music / ambience / effects
- `src/gfx` materials (clay shading), post-processing, assets · `src/minigames` the Puffkin Arcade

Eight supporting characters: Mayor Pib, Madam Orla, Tock, Granny Mossback, Bramble & Burr, Professor Flicker, Old Gus, and Ophelia — each with a routine, weather reactions and dialogue that changes with what you have done (e.g. whether you flooded the village or squashed clouds).

20 illustrated **weather memories** (open *Memories* in the HUD), optional puzzles and hidden combinations (frozen umbrellas, snow globe, disco storm, rainbow) reward experimenting. Progress saves to `localStorage`; **Continue** resumes your chapter.

## Tests (Playwright, headless Chromium)
```
npm run build && npx vite preview --port 4173 &
node qa/playthrough.cjs   # Chapter 1 from title to finale with REAL keyboard + mouse, then Next chapter + reload/Continue
node qa/mobile.cjs        # real multi-touch: joystick, camera drag, tool buttons, USE, jump, cloud tap, stretch
node qa/ch2.cjs / ch3.cjs / ch4.cjs   # chapter mechanics (drive the real update loop with simulated aim)
node qa/depth.cjs         # pause/settings, chapter select, mid-chapter save + Continue, almanac
node qa/trials.cjs        # weather trials + Ask Fen + glow toggle
node qa/arcade.cjs        # arcade booth and all three mini games (keyboard, mouse, touch)
node qa/pwa.cjs           # install manifest + icons, offline service worker (boots and plays offline), vibration
node qa/opening.cjs       # opening cinematic: plays once, skip, no replay on Continue
node qa/stickers.cjs      # new arcade games + sticker book unlocks
node qa/touch2.cjs / touch3.cjs / touch4.cjs   # chapters 2-4 start to finish with REAL TOUCH ONLY (joystick, camera drags, buttons)
node qa/quests.cjs / hub.cjs / story.cjs / combos.cjs / combos-touch.cjs   # side quests, garden + upgrades, story scenes, combo puzzles + challenge islands
node qa/allshots.cjs      # screenshots of every chapter
```
`?norender=1` skips drawing so the headless (software-GL) browser can play in real time; `__game.renderOnce()` takes pictures.

## Known limitations
- Chapter 1 has a full keyboard/mouse run; chapters 2–4 have full real-touch runs (plus mechanics tests).
- Headless tests run on software GL, so real-GPU frame rates were not measured; draw calls are ~400–750 per frame, with distance culling and adaptive resolution.
