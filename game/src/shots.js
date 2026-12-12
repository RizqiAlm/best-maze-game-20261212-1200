// shots.js — deterministic screenshot states (?shot=cover|tool|atlas|finish).
// Each one plays the real game into a photogenic moment with a fixed seed:
// cover mid-run with the key in hand, a hedge being cut, a near-full cloth
// map, and the finished cloth. Real renders of the game's own code.

import { cellIndex, findPath } from "./maze.js";
import { newRun, say, startGarden } from "./world.js";

function walkThread(run, to, share) {
  const path = findPath(run.maze, run.start, to) ?? [run.start];
  const upto = Math.max(1, Math.floor(path.length * share));
  run.thread = path.slice(0, upto + 1);
  run.explored = new Set(run.thread.map((c) => cellIndex(run.maze, c.x, c.y)));
  // dye also soaks the corridors beside the thread
  for (const cell of run.thread)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cell.x + dx, y = cell.y + dy;
      if (x >= 0 && y >= 0 && x < run.maze.cols && y < run.maze.rows)
        run.explored.add(cellIndex(run.maze, x, y));
    }
  const here = run.thread[run.thread.length - 1];
  run.player.x = here.x; run.player.y = here.y;
  run.player.px = here.x; run.player.py = here.y;
  run.lastJunction = here;
  run.steps = upto * 2;
  return here;
}

export function shotRun(name, seed) {
  const run = newRun(seed);
  run.clock = 40;
  if (name === "cover") {
    startGarden(run, 1);
    run.hasKey = true; run.keyTaken = true;
    walkThread(run, run.exit, 0.58);
    run.time = 47; run.score = 1240; run.scissors = 2; run.dyeCharges = 2;
    say(run, "GOLDEN CANTING! The red gate is open", 99);
  } else if (name === "tool") {
    startGarden(run, 2);
    walkThread(run, run.keyCell, 0.45);
    run.time = 63; run.score = 860; run.scissors = 2; run.dyeCharges = 1;
    run.cutFlash = { x: run.player.x, y: run.player.y, until: run.clock + 99 };
    if (run.beetles[0]) {
      run.beetles[0].px = Math.min(run.maze.cols - 1, run.player.x + 2);
      run.beetles[0].py = run.player.y;
      run.beetles[0].x = Math.round(run.beetles[0].px);
      run.beetles[0].y = run.player.y;
    }
    say(run, "SNIP! New route cut through the hedge", 99);
  } else if (name === "atlas") {
    startGarden(run, 3);
    run.hasKey = true; run.keyTaken = true;
    walkThread(run, run.exit, 0.86);
    for (let y = 0; y < run.maze.rows; y++)
      for (let x = 0; x < run.maze.cols; x++)
        if ((x * 7 + y * 13) % 5 !== 0) run.revealed.add(cellIndex(run.maze, x, y));
    run.time = 118; run.score = 2980; run.dyeCharges = 0;
    say(run, "DYE SPLASH! The map fills in", 99);
  } else if (name === "finish") {
    startGarden(run, 4);
    run.hasKey = true; run.keyTaken = true;
    walkThread(run, run.exit, 1);
    run.player.x = run.exit.x; run.player.y = run.exit.y;
    run.player.px = run.exit.x; run.player.py = run.exit.y;
    run.time = 164; run.totalTime = 512; run.totalSteps = 486; run.score = 7240;
    run.finishedGardens = [52, 78, 101, 127, 154].map((time, i) => ({
      garden: `Garden ${i + 1}`, time, steps: 70 + i * 22, gained: 1200,
    }));
    run.state = "win";
    run.message = "";
  } else {
    startGarden(run, 0);
    run.state = "title";
  }
  run.state = name === "finish" ? "win" : "play";
  return run;
}
