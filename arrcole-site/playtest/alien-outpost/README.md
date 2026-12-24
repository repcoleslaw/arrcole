# Alien Outpost — local playtest

This folder is the Alien Outpost game used by `/arr_cade` cabinet 02. The live site reads `config.js` and `game.js` from here.

## Run it

From this folder:

```bash
python3 -m http.server 4174
```

Open [http://localhost:4174](http://localhost:4174).

## Controls

- Place a tower: click empty ground that is not on the path
- Upgrade a tower: after a wave, click that tower and buy a skill-tree node
- Next wave: N, Enter, or the Next Wave button
- Pause: P
- Start / restart: Enter, Space, or the buttons under the cabinet

## Design tuning

Edit `config.js`, then reload the page. That file sets:

- starting lives and cash
- tower cost and base stats
- alien types, speed, health, and bounty
- wave mixes
- skill-tree node costs and the numbers each node applies
