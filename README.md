# The Living Valley, a Kesa prototype (version 3: cartoon characters)

You are Kensa, returning to Kesa's Hollow. The old water works at the west end of the dry river bed have been dead for forty years.
Everything is built from simple shapes and placeholder writing. Names and dialogue are NOT canon.

## What is new in version 2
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
Desktop: WASD move, mouse look (click to capture), Shift run, E interact or continue, 1-4 choose an answer, Esc menu.
Phone: left thumb moves, right thumb looks, E button interacts, menu button top right.

## What to do
The facility is at the far west end of the river bed. Touch the mechanism and see.
Find a valve assembly, a seal ring and a power coupling, fit them, and engage the mechanism.

## Playtesting
Choose the Return version on the start screen. After play, open Menu > Session notes, copy it, and ask the four questions before explaining anything.
Run each tester on one version only.

## Edit the content
- `characters.js`: names, titles, colours, looks, positions.
- `dialogue.js`: opening lines and barks. `topics.js`: the questions you can ask each character.
- `world.js`: buildings and layout. `gameplay.js`: the loop. `return.js`: the unexplained event. `sentinel.js`: the Warden.
- URL options: `?return=audio|visual|both`, `?guide=0`, `?shadows=0`.

Uses three.js r149 (MIT licence, see `LICENSE-three.txt`).
