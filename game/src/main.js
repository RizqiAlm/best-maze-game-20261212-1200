// main.js — boots Indigo Thread: wires input, audio and the render loop,
// advances gardens, and routes game events to their sounds.

import { makeAudio } from "./audio.js";
import { makeInput, pixelToCell } from "./input.js";
import { drawRun } from "./render.js";
import { shotRun } from "./shots.js";
import { newRun, queueRoute, startGarden, tryStep, updateRun, useDye, useRewind, useScissors } from "./world.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const audio = makeAudio();
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") ?? 20261212) || 20261212;
const shot = params.get("shot");

let run = shot ? shotRun(shot, seed) : (() => { const r = newRun(seed); startGarden(r, 0); r.state = "title"; return r; })();
let lastSteps = 0;

function confirm() {
  audio.unlock();
  if (run.state === "title") { run.state = "play"; audio.startMusic(); }
  else if (run.state === "clear") startGarden(run, run.gardenIndex + 1);
  else if (run.state === "win" || run.state === "over") { run = newRun(seed + Math.floor(Math.random() * 100000)); startGarden(run, 0); }
  else if (run.state === "pause") run.state = "play";
}

const input = makeInput(canvas, {
  onDirection(dir) {
    audio.unlock();
    if (run.state === "play") tryStep(run, dir);
  },
  onScissors() { if (run.state === "play") useScissors(run); },
  onDye() { if (run.state === "play") useDye(run); },
  onRewind() { if (run.state === "play") useRewind(run); },
  onPause() {
    if (run.state === "play") run.state = "pause";
    else if (run.state === "pause") run.state = "play";
  },
  onMute() { audio.toggleMute(); },
  onConfirm: confirm,
  onTap(px, py) {
    audio.unlock();
    if (run.state !== "play") { confirm(); return; }
    const cell = pixelToCell(run, px, py);
    if (cell) queueRoute(run, cell);
  },
});

const EVENT_SOUNDS = {
  bump: () => audio.bump(), cut: () => audio.cut(), dye: () => audio.dye(),
  rewind: () => audio.rewind(), key: () => audio.key(), pot: () => audio.pot(),
  locked: () => audio.locked(), caught: () => audio.caught(), finish: () => audio.finish(),
};

let previous = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  if (!shot) {
    if (run.state === "play" && !run.route.length) {
      const wanted = input.wantedDirection();
      if (wanted) tryStep(run, wanted);
    }
    updateRun(run, dt);
    if (run.steps !== lastSteps) { lastSteps = run.steps; audio.step(); }
    if (run.event && EVENT_SOUNDS[run.event]) EVENT_SOUNDS[run.event]();
    run.event = null;
  }
  drawRun(ctx, run);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
