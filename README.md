# The Living Valley, a Kesa prototype (version 4: survival systems and the black water)

You are Kensa, returning to Kesa's Hollow. The old water works at the west end of the dry river bed have been dead for forty years.
Everything is built from simple shapes and placeholder writing. Names and dialogue are NOT canon.

## What is new in version 4
- **Jump** (Space). Terrace steps are too steep to walk up, so jump or go around.
- **Bag** (press E when nothing is nearby, or I): Items, Status and Journal tabs. The Journal lists your main goals and optional goals.
- **HP, EP, DF and levels.** Running and jumping spend EP, which returns when you rest. DF reduces damage. XP comes from finding things out and fixing things, and each level restores you with a level-up effect.
- **Day and night** (one day is about 14 minutes) and **weather** (clear, cloudy, overcast, rain, dust storm) with moving clouds, stars and a moon.
- **Key-timing events:** forcing the door (mash E, or tap PRESS on a phone), fitting parts and building the filter (press the arrows shown).
- **Water textures.** The new water runs black. Taking the pump valve now makes the well drop to half straight away.
- **Mission:** build a filtration system. Collect charcoal, cloth, sand and gravel (teal beams show where), build the filter at the marked bank, and watch the water clear.
- **Characters rebuilt:** smooth bodies, jointed knees and elbows, real hands, shaped faces, clothing drapes and a thinner outline, so they read as people and not blocks.
- **Save and load.** Saves automatically, in this browser. Start screen: Continue or New game. Menu: Save now, Export save code, Import save code (to move progress to another device).
- People and big rocks are solid. The old corner compass is replaced by a line in the objective box: arrow, place, distance.
- Not in this version (planned for version 5): the ruined-city start, bigger map, kingdoms past the hills, night demons, villages and pits, the horse.

## Earlier versions (version 2)
- Characters are cartoon style: big heads, big eyes, smiles, chunky hands and feet, shaded in flat bands with a dark outline. They walk and sway.
- Houses have patterned friezes, door arches and roof beams. A mosaic plaza, baobab-style trees, rocks and flag lines.
- Conversations: after a character's opening lines, ask them about topics until you choose Leave. Their answers change after the Return, when the pump is stripped, and once the water runs.
- An objective line and compass show what to do next. Switch them off on the start screen (or add `?guide=0`) for a blind playtest.
- A world edge, so you cannot walk out of the valley.
- The Warden: an old machine that patrols the ruin. It cannot be fought. Keep your distance, or time it.

## Run it on your computer
Put all the files in one folder and open `index.html`. No install needed.

## Put it online (GitHub Pages)
All files sit together in the repo root (no folders). Upload every file, commit, then Settings > Pages > Deploy from a branch > main > / (root).
When updating, upload the new files and choose to replace the old ones.

## Controls
Desktop: WASD move, mouse look (click to capture), Shift run, Space jump, E interact or continue, I bag, 1-4 choose an answer, Esc menu.
Phone: left thumb moves, right thumb looks, E button interacts, arrow button jumps, bag button opens the bag, menu button top right.

## What to do
The facility is at the far west end of the river bed. Touch the mechanism and see.
Find a valve assembly, a seal ring and a power coupling, fit them, and engage the mechanism.

## Playtesting
Choose the Return version on the start screen. After play, open Menu > Session notes, copy it, and ask the four questions before explaining anything.
Run each tester on one version only.

## Edit the content
- `characters.js`: names, titles, colours, looks, positions.
- `dialogue.js`: opening lines and barks. `topics.js`: the questions you can ask each character.
- `sky.js`: day, night and weather. `stats.js`: HP, EP, DF, XP. `inventory.js`, `qte.js`, `save.js`.
- `world.js`: buildings and layout. `gameplay.js`: the loop and the filter mission. `return.js`: the unexplained event. `sentinel.js`: the Warden.
- URL options: `?return=audio|visual|both`, `?guide=0`, `?shadows=0`.

Uses three.js r149 (MIT licence, see `LICENSE-three.txt`).


## Version 5 (environment, economy, danger)
- **The valley** is rebuilt as Southern African bushveld: flat-topped acacia, baobab, aloe, euphorbia, quiver trees, termite mounds, granite koppies, golden grass, a dry river of sand and pebbles, springbok herds and circling vultures. Six building types: thatched round houses, painted flat-roof houses, pod homes made from old-world capsules, a domed clinic, an open forge, a salvage workshop.
- **Old-world ruins** (water tower, dead solar field, cut pylon, drone husk, buried pod, memorial wall, school mural, road sign) can be read. Wording is in `data/lore.js`. It is DRAFT wording. Edit freely.
- **Marks** are the currency. Earn them by carrying boiled water to homes and driving off dust wraiths. Spend them at the four stalls (tea, cakes, wraps, vest, staff binding).
- **Water loop:** ask Orion about boiling, fill cans at the filter, gather firewood, light the plaza fire (arrow sequence), carry the water to homes.
- **Night:** dust wraiths come out after dark. They keep away from the plaza. Press F, click, or tap STRIKE. Bokang gives you a staff at level 2.

## Version 6 (combat, tips, the Defence of the Filter)
- **Weapons:** the ironwood staff from Bokang and a salvage shield from Zuri, both available after the Return. STRIKE (F / click / button) and BLOCK (Q / right mouse / button, hold). A block just as a hit lands is a PERFECT block: no damage, and a Rust Guard is stunned and takes double damage.
- **Tips** replace the long text block: short hints appear once when needed (data in `src/tips.js`). Each creature shows a card the first time it comes near (`data/bestiary.js`, draft wording), and is kept in the Journal.
- **Next goal:** after six homes drink safe water, rest at the plaza fire until dusk. Saboteurs attack the filter in three waves: silt crawlers (foul the filter), Rust Guards (hold the water) and sludge spitters (throw mud). If the filter health reaches 0 the water turns black again and must be repaired.
- **Graphics: Light** mode (automatic on weak phones, or in the pause menu) uses fewer grass and pebble instances, hides far characters and lowers pixel density.
