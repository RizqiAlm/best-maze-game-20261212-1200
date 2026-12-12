// world.js — the run itself: garden setup, smooth movement, dye-beetle
// patrols, pickups, the three batik tools and the timed, counted score.

import { GARDENS, RULES } from "./config.js";
import { DIRS, cellIndex, cutWall, deadEnds, distanceField, findPath, generateMaze, hasWall, inside, junctions, neighbours } from "./maze.js";
import { makeRandom } from "./random.js";

export function newRun(seed) {
  return {
    seed, gardenIndex: 0, score: 0, totalTime: 0, totalSteps: 0,
    hearts: RULES.hearts, state: "title", message: "", messageUntil: 0,
    finishedGardens: [], clock: 0,
  };
}

export function startGarden(run, gardenIndex) {
  const garden = GARDENS[gardenIndex];
  const seed = run.seed + gardenIndex * 7919;
  const maze = generateMaze(garden.cols, garden.rows, garden.braid, seed);
  const random = makeRandom(seed ^ 0x9e3779b9);
  const start = { x: 0, y: garden.rows - 1 };
  const exit = { x: garden.cols - 1, y: 0 };
  const dist = distanceField(maze, exit);
  const ends = deadEnds(maze).filter((c) => !(c.x === start.x && c.y === start.y) && !(c.x === exit.x && c.y === exit.y));
  ends.sort((a, b) => dist[cellIndex(maze, b.x, b.y)] - dist[cellIndex(maze, a.x, a.y)]);

  // The golden canting key hides in a far dead end; dye pots wait in others.
  const keyCell = ends[0] ?? { x: 0, y: 0 };
  const potCells = [];
  for (const cell of ends.slice(1)) {
    if (potCells.length >= garden.dyePots + 2) break;
    if (potCells.every((p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) > 4)) potCells.push(cell);
  }

  const beetles = [];
  const spots = junctions(maze).filter((c) => dist[cellIndex(maze, c.x, c.y)] > 6);
  for (let i = 0; i < garden.beetles && spots.length; i++) {
    const home = spots.splice(random.int(spots.length), 1)[0];
    beetles.push({ x: home.x, y: home.y, px: home.x, py: home.y, home, target: null, wait: random.range(0, 1.2), phase: random.range(0, 6) });
  }

  run.gardenIndex = gardenIndex;
  run.garden = garden;
  run.maze = maze;
  run.start = start;
  run.exit = exit;
  run.keyCell = keyCell;
  run.hasKey = gardenIndex === 0;           // first garden teaches the gate, later ones lock it
  run.keyTaken = gardenIndex === 0;
  run.pots = potCells.map((cell, i) => ({ ...cell, taken: false, hue: [222, 18, 152, 280, 36][i % 5] }));
  run.beetles = beetles;
  run.player = { x: start.x, y: start.y, px: start.x, py: start.y, facing: DIRS[1], moving: false, hurtUntil: 0 };
  run.route = [];
  run.explored = new Set([cellIndex(maze, start.x, start.y)]);
  run.revealed = new Set();
  run.thread = [{ ...start }];
  run.lastJunction = { ...start };
  run.scissors = garden.scissors;
  run.dyeCharges = 1;
  run.time = 0;
  run.steps = 0;
  run.state = "play";
  say(run, gardenIndex === 0 ? "Find the red gate!" : "Fetch the golden canting, then the gate!", 3.2);
  return run;
}

export function say(run, text, seconds = 2.4) {
  run.message = text;
  run.messageUntil = run.clock + seconds;
}

function enterCell(run, cell) {
  const id = cellIndex(run.maze, cell.x, cell.y);
  const fresh = !run.explored.has(id);
  run.explored.add(id);
  run.thread.push({ ...cell });
  if (neighbours(run.maze, cell.x, cell.y).length >= 3) run.lastJunction = { ...cell };
  if (fresh) run.score += 2;

  if (!run.keyTaken && cell.x === run.keyCell.x && cell.y === run.keyCell.y) {
    run.keyTaken = true;
    run.hasKey = true;
    run.score += RULES.keyScore;
    say(run, "GOLDEN CANTING! The red gate is open", 3);
    run.event = "key";
  }
  for (const pot of run.pots) {
    if (!pot.taken && pot.x === cell.x && pot.y === cell.y) {
      pot.taken = true;
      run.dyeCharges += 1;
      run.score += RULES.potScore;
      say(run, "Dye pot! Press Q to paint the map", 2.6);
      run.event = "pot";
    }
  }
  if (cell.x === run.exit.x && cell.y === run.exit.y) {
    if (run.hasKey) finishGarden(run);
    else { say(run, "LOCKED — fetch the golden canting first", 2.8); run.event = "locked"; }
  }
}

export function finishGarden(run) {
  const parBonus = Math.max(0, Math.round((run.garden.par - run.time) * RULES.parBonusPerSecond));
  const gained = RULES.finishScore + parBonus;
  run.score += gained;
  run.finishedGardens.push({ garden: run.garden.name, time: run.time, steps: run.steps, gained });
  run.event = "finish";
  run.state = run.gardenIndex >= GARDENS.length - 1 ? "win" : "clear";
  say(run, run.state === "win" ? "THE WHOLE CLOTH IS DYED!" : "GARDEN COMPLETE!", 4);
}

export function queueRoute(run, cell) {
  if (!inside(run.maze, cell.x, cell.y)) return false;
  const from = { x: Math.round(run.player.px), y: Math.round(run.player.py) };
  const path = findPath(run.maze, from, cell);
  if (!path || path.length < 2) return false;
  run.route = path.slice(1);
  return true;
}

export function tryStep(run, dir) {
  const { player, maze } = run;
  player.facing = dir;
  if (player.moving) return false;
  if (hasWall(maze, player.x, player.y, dir)) { run.event = "bump"; return false; }
  run.route = [{ x: player.x + dir.dx, y: player.y + dir.dy }];
  return true;
}

// Tool 1 — scissors: cut the hedge you face, opening a route that was not
// there. Limited charges, so where you cut is the decision.
export function useScissors(run) {
  const { player, maze } = run;
  if (run.scissors <= 0) { say(run, "No scissors left", 1.6); return false; }
  const dir = player.facing;
  const nx = player.x + dir.dx, ny = player.y + dir.dy;
  if (!inside(maze, nx, ny) || !hasWall(maze, player.x, player.y, dir)) {
    say(run, "Face a hedge to cut it", 1.6);
    return false;
  }
  cutWall(maze, player.x, player.y, dir);
  run.scissors -= 1;
  run.score += RULES.cutScore;
  run.cutFlash = { x: player.x, y: player.y, dir, until: run.clock + 0.9 };
  say(run, "SNIP! New route cut through the hedge", 2.4);
  run.event = "cut";
  return true;
}

// Tool 2 — dye reveal: splash a pot of dye and the map around you fills in.
export function useDye(run) {
  if (run.dyeCharges <= 0) { say(run, "No dye pots — find one in a dead end", 1.8); return false; }
  run.dyeCharges -= 1;
  const r = RULES.revealRadius;
  for (let y = run.player.y - r; y <= run.player.y + r; y++)
    for (let x = run.player.x - r; x <= run.player.x + r; x++)
      if (inside(run.maze, x, y) && Math.abs(x - run.player.x) + Math.abs(y - run.player.y) <= r + 1)
        run.revealed.add(cellIndex(run.maze, x, y));
  run.dyeFlash = { x: run.player.x, y: run.player.y, until: run.clock + 1.1 };
  say(run, "DYE SPLASH! The map fills in", 2.2);
  run.event = "dye";
  return true;
}

// Tool 3 — thread rewind: follow your golden thread back to the last
// junction. A wrong turn costs five seconds, never the run.
export function useRewind(run) {
  const target = run.lastJunction;
  if (run.player.x === target.x && run.player.y === target.y) { say(run, "Already at the last junction", 1.6); return false; }
  run.player.x = target.x; run.player.y = target.y;
  run.player.px = target.x; run.player.py = target.y;
  run.route = [];
  run.time += RULES.rewindTimePenalty;
  say(run, `Thread rewind! +${RULES.rewindTimePenalty}s`, 2.2);
  run.event = "rewind";
  return true;
}

function moveAlong(run, dt) {
  const player = run.player;
  if (!run.route.length) { player.moving = false; return; }
  const target = run.route[0];
  const dx = target.x - player.px, dy = target.y - player.py;
  const dist = Math.hypot(dx, dy);
  const step = RULES.playerSpeed * dt;
  player.moving = true;
  if (dx > 0.01) player.facing = DIRS[1];
  else if (dx < -0.01) player.facing = DIRS[3];
  else if (dy > 0.01) player.facing = DIRS[2];
  else if (dy < -0.01) player.facing = DIRS[0];
  if (dist <= step) {
    player.px = target.x; player.py = target.y;
    player.x = target.x; player.y = target.y;
    run.route.shift();
    run.steps += 1;
    run.totalSteps += 1;
    enterCell(run, target);
  } else {
    player.px += (dx / dist) * step;
    player.py += (dy / dist) * step;
  }
}

function moveBeetles(run, dt) {
  const speed = RULES.beetleSpeed + run.gardenIndex * 0.16;
  for (const beetle of run.beetles) {
    if (beetle.wait > 0) { beetle.wait -= dt; continue; }
    if (!beetle.target) {
      const options = neighbours(run.maze, beetle.x, beetle.y);
      if (!options.length) continue;
      // Beetles drift toward the player's scent half the time: pressure,
      // not a homing missile.
      const scented = options.filter((c) =>
        Math.abs(c.x - run.player.x) + Math.abs(c.y - run.player.y) <
        Math.abs(beetle.x - run.player.x) + Math.abs(beetle.y - run.player.y));
      beetle.target = (scented.length && Math.random() < 0.55)
        ? scented[Math.floor(Math.random() * scented.length)]
        : options[Math.floor(Math.random() * options.length)];
    }
    const dx = beetle.target.x - beetle.px, dy = beetle.target.y - beetle.py;
    const dist = Math.hypot(dx, dy);
    const step = speed * dt;
    if (dist <= step) {
      beetle.px = beetle.target.x; beetle.py = beetle.target.y;
      beetle.x = beetle.target.x; beetle.y = beetle.target.y;
      beetle.target = null;
      beetle.wait = 0.25 + Math.random() * 0.7;
    } else {
      beetle.px += (dx / dist) * step;
      beetle.py += (dy / dist) * step;
    }
    const caught = Math.hypot(beetle.px - run.player.px, beetle.py - run.player.py) < 0.55;
    if (caught && run.clock > run.player.hurtUntil && run.state === "play") {
      run.hearts -= 1;
      run.time += RULES.beetleTimePenalty;
      run.player.hurtUntil = run.clock + 1.6;
      run.event = "caught";
      if (run.hearts <= 0) {
        run.state = "over";
        say(run, "THE DYE BEETLES WIN THIS CLOTH", 4);
      } else {
        say(run, `DYE BEETLE! +${RULES.beetleTimePenalty}s, back to the junction`, 2.8);
        const target = run.lastJunction;
        run.player.x = target.x; run.player.y = target.y;
        run.player.px = target.x; run.player.py = target.y;
        run.route = [];
      }
    }
  }
}

export function updateRun(run, dt) {
  run.clock += dt;
  if (run.state !== "play") return;
  run.time += dt;
  run.totalTime += dt;
  moveAlong(run, dt);
  if (run.state === "play") moveBeetles(run, dt);
}

export function exploredShare(run) {
  return run.explored.size / (run.maze.cols * run.maze.rows);
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
