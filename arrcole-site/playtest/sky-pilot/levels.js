/**
 * SKY PILOT — level design file
 *
 * Edit this file, then reload the playtest page.
 *
 * What to change:
 *   environments  backdrop palette, scroll speed, scenery
 *   bosses        monster type, HP, movement, fire pattern, size
 *   levels        lengthSeconds, environment, waves, pickups, boss
 *
 * Enemy types used in waves: scout, diver, gunner
 * Boss patterns: strafe-volley, dive-circle, bomb-rain
 * Pickup kinds: health, damage, weapon
 */
window.SKY_PILOT = {
  player: {
    maxHp: 6,
    speed: 240,
    startDamage: 1,
    startWeapon: "single",
  },

  environments: {
    "open-sky": {
      name: "Open Sky",
      sky: "#f3f0e6",
      ink: "#111111",
      scrollSpeed: 70,
      scenery: "clouds",
      detail: 7,
    },
    "storm-front": {
      name: "Storm Front",
      sky: "#d9d4c4",
      ink: "#111111",
      scrollSpeed: 110,
      scenery: "rain",
      detail: 14,
    },
    "night-raid": {
      name: "Night Raid",
      sky: "#1a1a1a",
      ink: "#f3f0e6",
      scrollSpeed: 90,
      scenery: "stars",
      detail: 18,
    },
  },

  bosses: {
    "iron-gull": {
      name: "Iron Gull",
      hp: 36,
      width: 78,
      height: 42,
      speed: 100,
      fireEvery: 0.85,
      pattern: "strafe-volley",
      score: 1000,
    },
    "storm-kite": {
      name: "Storm Kite",
      hp: 48,
      width: 70,
      height: 50,
      speed: 130,
      fireEvery: 0.7,
      pattern: "dive-circle",
      score: 1400,
    },
    "night-bomber": {
      name: "Night Bomber",
      hp: 64,
      width: 96,
      height: 48,
      speed: 70,
      fireEvery: 0.55,
      pattern: "bomb-rain",
      score: 1800,
    },
  },

  enemies: {
    scout: { hp: 1, speed: 140, width: 22, height: 18, score: 50, fireEvery: 0 },
    diver: { hp: 2, speed: 170, width: 24, height: 20, score: 80, fireEvery: 0 },
    gunner: { hp: 3, speed: 90, width: 28, height: 22, score: 120, fireEvery: 1.4 },
  },

  levels: [
    {
      id: "01",
      name: "Dawn Patrol",
      lengthSeconds: 22,
      environment: "open-sky",
      boss: "iron-gull",
      pickups: {
        firstAt: 4,
        everySeconds: 6,
        mix: ["health", "damage", "weapon"],
      },
      waves: [
        { at: 1.2, type: "scout", count: 5, pattern: "line" },
        { at: 5.0, type: "scout", count: 6, pattern: "v" },
        { at: 9.0, type: "diver", count: 4, pattern: "sides" },
        { at: 13.5, type: "gunner", count: 3, pattern: "line" },
        { at: 17.5, type: "scout", count: 8, pattern: "rain" },
      ],
    },
    {
      id: "02",
      name: "Weather Wall",
      lengthSeconds: 26,
      environment: "storm-front",
      boss: "storm-kite",
      pickups: {
        firstAt: 3.5,
        everySeconds: 5.5,
        mix: ["weapon", "health", "damage", "weapon"],
      },
      waves: [
        { at: 1.0, type: "diver", count: 5, pattern: "v" },
        { at: 5.5, type: "gunner", count: 4, pattern: "sides" },
        { at: 10.0, type: "scout", count: 8, pattern: "rain" },
        { at: 15.0, type: "diver", count: 6, pattern: "line" },
        { at: 20.0, type: "gunner", count: 4, pattern: "v" },
      ],
    },
    {
      id: "03",
      name: "Blackout Run",
      lengthSeconds: 28,
      environment: "night-raid",
      boss: "night-bomber",
      pickups: {
        firstAt: 3,
        everySeconds: 5,
        mix: ["health", "weapon", "damage", "health"],
      },
      waves: [
        { at: 1.0, type: "gunner", count: 3, pattern: "line" },
        { at: 5.0, type: "diver", count: 6, pattern: "sides" },
        { at: 9.5, type: "scout", count: 10, pattern: "rain" },
        { at: 14.5, type: "gunner", count: 5, pattern: "v" },
        { at: 19.5, type: "diver", count: 7, pattern: "rain" },
        { at: 24.0, type: "gunner", count: 4, pattern: "sides" },
      ],
    },
  ],
};
