// config.js — every tuning number for Indigo Thread in one place:
// canvas geometry, the five dye gardens, tool charges, scoring and timing.

export const VIEW = { width: 1280, height: 800, mazeX: 24, mazeY: 96, mazeW: 832, mazeH: 680, panelX: 880, panelW: 376 };

export const GARDENS = [
  { name: "Garden 1 · First Indigo", cols: 15, rows: 11, braid: 0.10, beetles: 1, scissors: 2, dyePots: 1, par: 55,
    wall: "#274690", wallDark: "#1b3268", floor: "#f6ecd4", explored: "#c9d6f2", accent: "#d9a441" },
  { name: "Garden 2 · Sogan Brown", cols: 19, rows: 13, braid: 0.14, beetles: 2, scissors: 2, dyePots: 1, par: 80,
    wall: "#7a4a21", wallDark: "#5b3515", floor: "#f7ecd7", explored: "#ecd9b8", accent: "#b3541e" },
  { name: "Garden 3 · Emerald Wax", cols: 21, rows: 15, braid: 0.16, beetles: 3, scissors: 3, dyePots: 2, par: 105,
    wall: "#14665a", wallDark: "#0c4a41", floor: "#f2eed8", explored: "#c4e3d4", accent: "#d9a441" },
  { name: "Garden 4 · Magenta Dye", cols: 25, rows: 17, braid: 0.18, beetles: 4, scissors: 3, dyePots: 2, par: 140,
    wall: "#7c2456", wallDark: "#5c183f", floor: "#f7ecdc", explored: "#efc9dd", accent: "#e08a2e" },
  { name: "Garden 5 · Midnight Gold", cols: 29, rows: 21, braid: 0.20, beetles: 5, scissors: 4, dyePots: 3, par: 185,
    wall: "#232946", wallDark: "#161b31", floor: "#f3e9d2", explored: "#c6cbe8", accent: "#e3b341" },
];

export const RULES = {
  playerSpeed: 5.4,          // cells per second
  beetleSpeed: 2.1,          // cells per second, rises a little per garden
  hearts: 3,
  beetleTimePenalty: 8,      // seconds added when a dye beetle catches you
  rewindTimePenalty: 5,      // seconds added for a thread rewind
  keyScore: 250,
  potScore: 60,
  cutScore: 25,
  finishScore: 1000,
  parBonusPerSecond: 12,
  revealRadius: 5,           // cells a dye pot paints onto the map
};

export const COLOURS = {
  ink: "#2b2118",
  paper: "#f4ead2",
  panel: "#efe0bd",
  panelEdge: "#c9a86a",
  gold: "#d9a441",
  goldBright: "#f2c14e",
  exitRed: "#b3271e",
  exitRedDark: "#7e1a13",
  thread: "#e8a91c",
  cream: "#fff8e7",
};
