# Sky Pilot — local playtest

This folder is the Sky Pilot game used by `/arr_cade` cabinet 01. The live site reads `levels.js` and `game.js` from here.

## Run it

From this folder:

```bash
python3 -m http.server 4173
```

Open [http://localhost:4173](http://localhost:4173).

## Controls

- Move: arrow keys or WASD
- Fire: hold Space
- Pause: P
- Start / restart: Enter, Space, or the buttons under the cabinet
- Touch devices without a keyboard: on-screen D-pad on the left, fire button on the right. Tap the canvas, Start, or Fire to begin.

## Design levels

Edit `levels.js`, then reload the page. That file sets:

- `lengthSeconds` for each level
- `environment` names and their scenery
- `boss` types, HP, movement, and fire pattern
- wave timing, enemy types, and pickup mix
