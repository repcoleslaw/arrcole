/**
 * ALIEN OUTPOST — design file
 *
 * Edit this file, then reload the playtest page.
 *
 * What to change:
 *   player     starting lives and cash
 *   tower      place cost and base turret stats
 *   aliens     runner, grunt, tank
 *   waves      groups of aliens and spawn gaps
 *   trees      skill-tree costs and the stats each node changes
 *
 * Alien types used in waves: runner, grunt, tank
 * Trees: rapid, heavy, elemental (slow / freeze / burn)
 */
window.ALIEN_OUTPOST = {
  player: {
    lives: 15,
    startMoney: 45,
  },

  map: {
    cols: 20,
    rows: 14,
    cell: 32,
  },

  tower: {
    cost: 15,
    range: 78,
    damage: 1,
    cooldown: 0.55,
    projectileSpeed: 300,
  },

  aliens: {
    runner: { hp: 3, speed: 74, bounty: 6, leak: 1, width: 12, height: 10 },
    grunt: { hp: 7, speed: 44, bounty: 8, leak: 1, width: 14, height: 12 },
    tank: { hp: 20, speed: 26, bounty: 16, leak: 2, width: 18, height: 16 },
  },

  waves: [
    {
      id: "01",
      name: "First Contact",
      groups: [{ type: "runner", count: 6, gap: 0.55 }],
    },
    {
      id: "02",
      name: "Dust Line",
      groups: [
        { type: "runner", count: 5, gap: 0.45 },
        { type: "grunt", count: 5, gap: 0.7 },
      ],
    },
    {
      id: "03",
      name: "Split Pack",
      groups: [
        { type: "grunt", count: 8, gap: 0.55 },
        { type: "runner", count: 6, gap: 0.35 },
      ],
    },
    {
      id: "04",
      name: "Heavy Step",
      groups: [
        { type: "grunt", count: 6, gap: 0.5 },
        { type: "tank", count: 2, gap: 1.1 },
        { type: "runner", count: 6, gap: 0.32 },
      ],
    },
    {
      id: "05",
      name: "Night Column",
      groups: [
        { type: "runner", count: 10, gap: 0.28 },
        { type: "tank", count: 3, gap: 0.95 },
      ],
    },
    {
      id: "06",
      name: "Crossfire",
      groups: [
        { type: "grunt", count: 10, gap: 0.42 },
        { type: "tank", count: 3, gap: 0.85 },
        { type: "runner", count: 8, gap: 0.26 },
      ],
    },
    {
      id: "07",
      name: "Siege Drift",
      groups: [
        { type: "tank", count: 5, gap: 0.8 },
        { type: "grunt", count: 10, gap: 0.38 },
        { type: "runner", count: 8, gap: 0.24 },
      ],
    },
    {
      id: "08",
      name: "Last Horde",
      groups: [
        { type: "runner", count: 12, gap: 0.22 },
        { type: "tank", count: 6, gap: 0.7 },
        { type: "grunt", count: 12, gap: 0.32 },
      ],
    },
  ],

  trees: {
    rapid: [
      { id: "rapid-1", name: "FAST FIRE", cost: 12, blurb: "Shots cycle quicker" },
      { id: "rapid-2", name: "LONG SIGHT", cost: 14, blurb: "Range grows" },
      { id: "rapid-3", name: "TWIN SHOT", cost: 18, blurb: "Two rounds a volley" },
      { id: "rapid-4", name: "BURST FIRE", cost: 22, blurb: "Three-round burst" },
    ],
    heavy: [
      { id: "heavy-1", name: "HEAVY SLUG", cost: 12, blurb: "Hard hit, slow cycle" },
      { id: "heavy-2", name: "SPLASH", cost: 16, blurb: "Blast hits nearby aliens" },
      { id: "heavy-3", name: "TANK BREAK", cost: 18, blurb: "Bonus vs tanks" },
      { id: "heavy-4", name: "SIEGE SHOT", cost: 24, blurb: "Very high damage" },
    ],
    elemental: {
      root: { id: "elem-0", name: "ELEMENT", cost: 12, blurb: "Unlock one status" },
      slow: [
        { id: "slow-1", name: "CHILL", cost: 12, blurb: "Hits slow the target" },
        { id: "slow-2", name: "DEEP SLOW", cost: 16, blurb: "Stronger slow" },
        { id: "slow-3", name: "COLD AURA", cost: 20, blurb: "Slow nearby aliens" },
      ],
      freeze: [
        { id: "freeze-1", name: "SNAP FREEZE", cost: 12, blurb: "Chance to freeze" },
        { id: "freeze-2", name: "LONG ICE", cost: 16, blurb: "Freeze lasts longer" },
        { id: "freeze-3", name: "SHATTER", cost: 20, blurb: "Frozen take extra hurt" },
      ],
      burn: [
        { id: "burn-1", name: "SEAR", cost: 12, blurb: "Damage over time" },
        { id: "burn-2", name: "HOT BURN", cost: 16, blurb: "Stronger burn" },
        { id: "burn-3", name: "SPREAD", cost: 20, blurb: "Burn jumps nearby" },
      ],
    },
  },
};
