// input.js — keyboard and mouse: held keys walk corridor by corridor,
// a click pathfinds there, and single keys fire the three batik tools.

import { DIRS } from "./maze.js";
import { cellSize, mazeOrigin } from "./render.js";

const KEY_DIRS = {
  ArrowUp: DIRS[0], KeyW: DIRS[0],
  ArrowRight: DIRS[1], KeyD: DIRS[1],
  ArrowDown: DIRS[2], KeyS: DIRS[2],
  ArrowLeft: DIRS[3], KeyA: DIRS[3],
};

export function makeInput(canvas, handlers) {
  const held = new Set();
  let lastDir = null;

  window.addEventListener("keydown", (event) => {
    if (KEY_DIRS[event.code]) {
      event.preventDefault();
      held.add(event.code);
      lastDir = KEY_DIRS[event.code];
      handlers.onDirection(lastDir);
    } else if (event.code === "Space") { event.preventDefault(); handlers.onScissors(); }
    else if (event.code === "KeyQ") handlers.onDye();
    else if (event.code === "KeyR") handlers.onRewind();
    else if (event.code === "KeyP" || event.code === "Escape") handlers.onPause();
    else if (event.code === "KeyM") handlers.onMute();
    else if (event.code === "Enter") handlers.onConfirm();
  });
  window.addEventListener("keyup", (event) => held.delete(event.code));

  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onTap(px, py);
  });

  return {
    // Direction the player is currently asking for, newest key first.
    wantedDirection() {
      for (const code of [...held].reverse()) if (KEY_DIRS[code]) return KEY_DIRS[code];
      return null;
    },
  };
}

// Convert a canvas pixel to a maze cell, or null outside the cloth.
export function pixelToCell(run, px, py) {
  const origin = mazeOrigin(run);
  const size = cellSize(run);
  const x = Math.floor((px - origin.x) / size);
  const y = Math.floor((py - origin.y) / size);
  if (x < 0 || y < 0 || x >= run.maze.cols || y >= run.maze.rows) return null;
  return { x, y };
}
