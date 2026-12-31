# The Living Valley — a Kesa prototype (greybox)

A small playable test of one idea: **a broken system, a moment of unexplained understanding, a repair, and a world that visibly reacts.**
You are Kensa, returning to Kesa's Hollow. Everything is placeholder shapes. Names and dialogue are NOT canon.

## Run it on your computer
Unzip, then double-click `index.html`. No install, no server. Works in Chrome, Edge, Firefox, Safari.

## Put it online (GitHub Pages, free)
1. Sign in at github.com, click **New repository**. Name it e.g. `living-valley`. Set it **Public**. Click **Create repository**.
2. On the new repo page click **uploading an existing file**.
3. Unzip the project. Open the folder, select EVERYTHING inside it (`index.html`, `style.css`, `README.md`, and the `src`, `data`, `lib` folders) and drag it into the browser page. Upload the folders themselves, not the zip file. Click **Commit changes**.
4. Go to **Settings > Pages**. Under "Build and deployment" choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
5. Wait 1 to 2 minutes and refresh that page. It shows your link: `https://YOUR-USERNAME.github.io/living-valley/`. Open it on a phone or laptop.

If the page loads but is blank, one of the folders was not uploaded. Check that `lib/three.min.js` exists in the repo.

## Controls
Desktop: WASD move, mouse look (click the game to capture), Shift run, E interact or continue, Esc menu.
Phone: left thumb moves, right thumb looks, E button interacts, menu button top right.

## What to do (for the tester)
Do not explain the game. Just say: "You've come home. The old water works are dead. See what you can do."
- The facility is at the far west end of the dry river bed.
- Choose the Return version on the start screen (sound only, picture only, or both). Run the same person on only one version, then compare across people.
- When finished open Menu > **Session notes**. It lists what they did and four questions to ask. Copy and keep it.

## What is being tested
- Do they find the facility and touch the mechanism without being told?
- Does the unexplained event read as a moment of understanding, or as confusion?
- The valve choice: strip the village pump (the well slowly fails) or risk the ruin (the floor collapses).
- Does the water arriving feel like something they did?
- Do they notice and walk toward the structure on the horizon?

## Edit the content
- `data/characters.js`: the twelve names, titles, colours, positions.
- `data/dialogue.js`: every line, per person and per stage, plus the barks.
- `src/world.js`: buildings and layout. `src/gameplay.js`: the loop. `src/return.js`: the unexplained event.
- Add `?return=audio`, `?return=visual` or `?return=both` to the link to preselect a version. Add `?shadows=0` if it runs slowly.

## Not included on purpose
No saving, accounts, multiplayer, combat or real art. Prototype only.

Uses three.js r149 (MIT licence, see `LICENSE-three.txt`).
