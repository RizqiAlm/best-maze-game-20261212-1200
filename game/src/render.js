// render.js — all drawing: the batik cloth maze, golden thread, canting
// hero, dye beetles, red split gate, filling minimap and the counted HUD.
// Bright indigo-on-cream on purpose: readable at contact-sheet size.

import { COLOURS, GARDENS, RULES, VIEW } from "./config.js";
import { DIRS, cellIndex, hasWall } from "./maze.js";
import { exploredShare, formatTime } from "./world.js";

export function cellSize(run) {
  return Math.min(VIEW.mazeW / run.maze.cols, VIEW.mazeH / run.maze.rows);
}
export function mazeOrigin(run) {
  const size = cellSize(run);
  return {
    x: VIEW.mazeX + (VIEW.mazeW - size * run.maze.cols) / 2,
    y: VIEW.mazeY + (VIEW.mazeH - size * run.maze.rows) / 2,
    size,
  };
}
export function cellCentre(run, x, y) {
  const o = mazeOrigin(run);
  return { x: o.x + (x + 0.5) * o.size, y: o.y + (y + 0.5) * o.size, size: o.size };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paperBackground(ctx, run) {
  ctx.fillStyle = COLOURS.paper;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // woven cloth grain + batik corner medallions
  ctx.fillStyle = "rgba(160,120,60,0.07)";
  for (let x = 0; x < VIEW.width; x += 7) ctx.fillRect(x, 0, 1, VIEW.height);
  for (const [cx, cy] of [[40, 40], [1240, 40], [40, 760], [1240, 760]]) {
    ctx.strokeStyle = "rgba(39,70,144,0.35)";
    ctx.lineWidth = 2;
    for (const r of [26, 17, 8]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = COLOURS.gold;
    ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  if (run.garden) {
    ctx.fillStyle = run.garden.wall;
    ctx.fillRect(0, 0, VIEW.width, 6);
    ctx.fillRect(0, VIEW.height - 6, VIEW.width, 6);
  }
}

function drawFloorAndDye(ctx, run) {
  const o = mazeOrigin(run);
  const { maze, garden } = run;
  ctx.fillStyle = garden.floor;
  roundRect(ctx, o.x - 10, o.y - 10, o.size * maze.cols + 20, o.size * maze.rows + 20, 14);
  ctx.fill();
  ctx.strokeStyle = garden.wallDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const id = cellIndex(maze, x, y);
      const px = o.x + x * o.size, py = o.y + y * o.size;
      if (run.explored.has(id)) {
        ctx.fillStyle = garden.explored;
        ctx.fillRect(px + 1, py + 1, o.size - 2, o.size - 2);
      } else if (run.revealed.has(id)) {
        ctx.fillStyle = "rgba(217,164,65,0.30)";
        ctx.fillRect(px + 1, py + 1, o.size - 2, o.size - 2);
      }
      // batik kawung dots on the cloth
      if ((x + y) % 2 === 0) {
        ctx.fillStyle = "rgba(120,85,40,0.13)";
        ctx.beginPath();
        ctx.arc(px + o.size / 2, py + o.size / 2, Math.max(1.6, o.size * 0.07), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawThread(ctx, run) {
  if (run.thread.length < 2) return;
  ctx.strokeStyle = COLOURS.thread;
  ctx.lineWidth = Math.max(3, cellSize(run) * 0.14);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash([1, Math.max(7, cellSize(run) * 0.34)]);
  ctx.beginPath();
  run.thread.forEach((cell, i) => {
    const c = cellCentre(run, cell.x, cell.y);
    if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
  });
  const p = cellCentre(run, run.player.px, run.player.py);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawWalls(ctx, run) {
  const o = mazeOrigin(run);
  const { maze, garden } = run;
  const thick = Math.max(5, o.size * 0.30);
  ctx.lineCap = "round";
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const px = o.x + x * o.size, py = o.y + y * o.size;
      for (const dir of DIRS) {
        if (!hasWall(maze, x, y, dir)) continue;
        // draw each shared wall once (north + west of every cell, plus rim)
        if (dir.name === "south" && y < maze.rows - 1) continue;
        if (dir.name === "east" && x < maze.cols - 1) continue;
        ctx.strokeStyle = garden.wallDark;
        ctx.lineWidth = thick + 2.5;
        ctx.beginPath();
        if (dir.name === "north") { ctx.moveTo(px, py); ctx.lineTo(px + o.size, py); }
        if (dir.name === "south") { ctx.moveTo(px, py + o.size); ctx.lineTo(px + o.size, py + o.size); }
        if (dir.name === "west") { ctx.moveTo(px, py); ctx.lineTo(px, py + o.size); }
        if (dir.name === "east") { ctx.moveTo(px + o.size, py); ctx.lineTo(px + o.size, py + o.size); }
        ctx.stroke();
        ctx.strokeStyle = garden.wall;
        ctx.lineWidth = thick;
        ctx.stroke();
      }
    }
  }
  // white wax crackle dots along the hedges
  ctx.fillStyle = "rgba(255,248,231,0.75)";
  const dotR = Math.max(1.3, o.size * 0.055);
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const px = o.x + x * o.size, py = o.y + y * o.size;
      if (hasWall(maze, x, y, DIRS[0])) { ctx.beginPath(); ctx.arc(px + o.size / 2, py, dotR, 0, Math.PI * 2); ctx.fill(); }
      if (hasWall(maze, x, y, DIRS[3])) { ctx.beginPath(); ctx.arc(px, py + o.size / 2, dotR, 0, Math.PI * 2); ctx.fill(); }
    }
  }
}

function drawGate(ctx, run) {
  const c = cellCentre(run, run.exit.x, run.exit.y);
  const s = c.size;
  const pulse = 0.5 + 0.5 * Math.sin(run.clock * 3.2);
  // beacon of light so the way out is findable at a glance
  const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, s * (1.5 + pulse * 0.35));
  glow.addColorStop(0, "rgba(242,193,78,0.85)");
  glow.addColorStop(1, "rgba(242,193,78,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(c.x, c.y, s * 1.9, 0, Math.PI * 2); ctx.fill();
  // candi bentar split gate, two red towers
  for (const side of [-1, 1]) {
    const gx = c.x + side * s * 0.30;
    ctx.fillStyle = COLOURS.exitRedDark;
    ctx.beginPath();
    ctx.moveTo(gx - s * 0.17, c.y + s * 0.44);
    ctx.lineTo(gx - s * 0.10, c.y - s * 0.30);
    ctx.lineTo(gx + side * s * 0.02, c.y - s * 0.52);
    ctx.lineTo(gx + s * 0.13, c.y - s * 0.18);
    ctx.lineTo(gx + s * 0.17, c.y + s * 0.44);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = COLOURS.exitRed;
    ctx.fillRect(gx - s * 0.13, c.y + s * 0.10, s * 0.26, s * 0.07);
    ctx.fillRect(gx - s * 0.11, c.y - s * 0.12, s * 0.22, s * 0.06);
  }
  ctx.fillStyle = COLOURS.goldBright;
  ctx.beginPath(); ctx.arc(c.x, c.y + s * 0.05, s * 0.13, 0, Math.PI * 2); ctx.fill();
  // EXIT banner
  ctx.font = `900 ${Math.max(13, s * 0.42)}px Georgia, serif`;
  const label = run.hasKey ? "EXIT" : "EXIT 🔒";
  const w = ctx.measureText(label).width + 18;
  ctx.fillStyle = COLOURS.exitRed;
  roundRect(ctx, c.x - w / 2, c.y - s * 1.18, w, Math.max(20, s * 0.58), 8);
  ctx.fill();
  ctx.fillStyle = COLOURS.cream;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, c.x, c.y - s * 1.18 + Math.max(20, s * 0.58) / 2 + 1);
}

function drawKeyAndPots(ctx, run) {
  const s = cellSize(run);
  if (!run.keyTaken) {
    const c = cellCentre(run, run.keyCell.x, run.keyCell.y);
    const bob = Math.sin(run.clock * 4) * s * 0.06;
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.rotate(-0.6);
    ctx.strokeStyle = COLOURS.gold;
    ctx.lineWidth = Math.max(3, s * 0.11);
    ctx.beginPath(); ctx.arc(-s * 0.16, 0, s * 0.17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.34, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.24, 0); ctx.lineTo(s * 0.24, s * 0.16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.34, 0); ctx.lineTo(s * 0.34, s * 0.20); ctx.stroke();
    ctx.restore();
    ctx.font = `900 ${Math.max(11, s * 0.34)}px Georgia, serif`;
    ctx.fillStyle = "#8a5a00";
    ctx.textAlign = "center";
    ctx.fillText("KEY", c.x, c.y - s * 0.52);
  }
  for (const pot of run.pots) {
    if (pot.taken) continue;
    const c = cellCentre(run, pot.x, pot.y);
    ctx.fillStyle = `hsl(${pot.hue} 65% 42%)`;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + s * 0.08, s * 0.30, s * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `hsl(${pot.hue} 80% 62%)`;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y - s * 0.10, s * 0.24, s * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(43,33,24,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(c.x, c.y - s * 0.10, s * 0.24, s * 0.10, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawBeetle(ctx, run, beetle) {
  const c = cellCentre(run, beetle.px, beetle.py);
  const s = c.size;
  const wiggle = Math.sin(run.clock * 14 + beetle.phase) * 0.06;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(wiggle);
  ctx.strokeStyle = "#241a12";
  ctx.lineWidth = Math.max(2, s * 0.07);
  for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(side * s * 0.16, i * s * 0.14);
    ctx.lineTo(side * s * 0.38, i * s * 0.22 + Math.sin(run.clock * 16 + i) * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#33241a";
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.30, s * 0.36, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#57402a";
  ctx.beginPath(); ctx.ellipse(0, s * 0.05, s * 0.20, s * 0.27, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLOURS.gold;
  ctx.lineWidth = Math.max(1.6, s * 0.05);
  ctx.beginPath(); ctx.moveTo(0, -s * 0.30); ctx.lineTo(0, s * 0.32); ctx.stroke();
  ctx.fillStyle = "#ffdf6b";
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * s * 0.11, -s * 0.24, s * 0.055, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function drawPlayer(ctx, run) {
  const c = cellCentre(run, run.player.px, run.player.py);
  const s = c.size;
  const hurt = run.clock < run.player.hurtUntil && Math.floor(run.clock * 10) % 2 === 0;
  const bob = run.player.moving ? Math.abs(Math.sin(run.clock * 11)) * s * 0.07 : Math.sin(run.clock * 2.4) * s * 0.02;
  ctx.save();
  ctx.translate(c.x, c.y - bob);
  if (hurt) ctx.globalAlpha = 0.45;
  // shadow
  ctx.fillStyle = "rgba(43,33,24,0.25)";
  ctx.beginPath(); ctx.ellipse(0, s * 0.40 + bob, s * 0.30, s * 0.10, 0, 0, Math.PI * 2); ctx.fill();
  // indigo robe with gold sash
  ctx.fillStyle = "#274690";
  ctx.beginPath();
  ctx.moveTo(-s * 0.30, s * 0.42);
  ctx.quadraticCurveTo(-s * 0.34, -s * 0.05, -s * 0.16, -s * 0.22);
  ctx.lineTo(s * 0.16, -s * 0.22);
  ctx.quadraticCurveTo(s * 0.34, -s * 0.05, s * 0.30, s * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = COLOURS.goldBright;
  ctx.lineWidth = Math.max(3, s * 0.10);
  ctx.beginPath(); ctx.moveTo(-s * 0.20, s * 0.16); ctx.lineTo(s * 0.22, s * 0.30); ctx.stroke();
  // head + headscarf knot
  ctx.fillStyle = "#f0c297";
  ctx.beginPath(); ctx.arc(0, -s * 0.34, s * 0.21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLOURS.exitRed;
  ctx.beginPath(); ctx.arc(0, -s * 0.42, s * 0.22, Math.PI, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.17, -s * 0.55, s * 0.09, 0, Math.PI * 2); ctx.fill();
  // eyes look toward facing
  const fx = run.player.facing.dx * s * 0.05, fy = run.player.facing.dy * s * 0.03;
  ctx.fillStyle = "#241a12";
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * s * 0.08 + fx, -s * 0.33 + fy, s * 0.028, 0, Math.PI * 2); ctx.fill(); }
  // the canting: copper wax pen in hand, dripping gold thread
  ctx.save();
  ctx.translate(s * 0.34, s * 0.08);
  ctx.rotate(0.7);
  ctx.fillStyle = "#b87333";
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.13, s * 0.10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a5220";
  ctx.lineWidth = Math.max(2, s * 0.05);
  ctx.beginPath(); ctx.moveTo(s * 0.10, s * 0.05); ctx.lineTo(s * 0.26, s * 0.20); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = COLOURS.goldBright;
  ctx.beginPath(); ctx.arc(s * 0.47, s * 0.34, s * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFlashes(ctx, run) {
  if (run.cutFlash && run.clock < run.cutFlash.until) {
    const c = cellCentre(run, run.cutFlash.x, run.cutFlash.y);
    ctx.font = `900 ${Math.max(20, c.size * 0.8)}px Georgia, serif`;
    ctx.fillStyle = COLOURS.exitRed;
    ctx.textAlign = "center";
    ctx.fillText("✂ SNIP!", c.x, c.y - c.size * 0.7);
  }
  if (run.dyeFlash && run.clock < run.dyeFlash.until) {
    const c = cellCentre(run, run.dyeFlash.x, run.dyeFlash.y);
    const grow = 1 - (run.dyeFlash.until - run.clock) / 1.1;
    ctx.strokeStyle = "rgba(39,70,144,0.65)";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(c.x, c.y, c.size * (0.5 + grow * 4.4), 0, Math.PI * 2); ctx.stroke();
  }
}

function drawTopBar(ctx, run) {
  ctx.fillStyle = COLOURS.ink;
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.font = "900 34px Georgia, serif";
  ctx.fillText("INDIGO THREAD", 24, 34);
  ctx.font = "700 17px Georgia, serif";
  ctx.fillStyle = "#6b5233";
  ctx.fillText("a batik labyrinth · dye the cloth, dodge the beetles, reach the red gate", 24, 66);
  const stats = [
    ["⏱ TIME", formatTime(run.time)],
    ["👣 STEPS", String(run.steps)],
    ["★ SCORE", String(run.score)],
    ["LIVES", "♥".repeat(Math.max(0, run.hearts)) + "♡".repeat(Math.max(0, RULES.hearts - run.hearts))],
  ];
  let x = 620;
  for (const [label, value] of stats) {
    ctx.font = "700 13px Georgia, serif";
    ctx.fillStyle = "#6b5233";
    ctx.fillText(label, x, 24);
    ctx.font = "900 27px Georgia, serif";
    ctx.fillStyle = label === "LIVES" ? COLOURS.exitRed : COLOURS.ink;
    ctx.fillText(value, x, 54);
    x += label === "★ SCORE" ? 128 : 104;
  }
}

function drawMinimap(ctx, run) {
  const x0 = VIEW.panelX + 18, y0 = 212, w = VIEW.panelW - 36, h = 236;
  ctx.fillStyle = "#fff6df";
  roundRect(ctx, x0 - 8, y0 - 34, w + 16, h + 48, 12); ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = COLOURS.ink;
  ctx.font = "900 17px Georgia, serif";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText(`CLOTH MAP — ${Math.round(exploredShare(run) * 100)}% dyed`, x0, y0 - 16);
  const cw = w / run.maze.cols, ch = h / run.maze.rows;
  for (let y = 0; y < run.maze.rows; y++) {
    for (let x = 0; x < run.maze.cols; x++) {
      const id = cellIndex(run.maze, x, y);
      const px = x0 + x * cw, py = y0 + y * ch;
      if (run.explored.has(id)) ctx.fillStyle = run.garden.wall;
      else if (run.revealed.has(id)) ctx.fillStyle = "rgba(217,164,65,0.55)";
      else ctx.fillStyle = "#e7d9b8";
      ctx.fillRect(px + 0.5, py + 0.5, cw - 1, ch - 1);
    }
  }
  // exit + key + player markers
  const mark = (cell, colour, glyph) => {
    const px = x0 + (cell.x + 0.5) * cw, py = y0 + (cell.y + 0.5) * ch;
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(px, py, Math.max(5, cw * 0.55), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLOURS.cream;
    ctx.font = `900 ${Math.max(9, cw * 0.8)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillText(glyph, px, py + 0.5);
  };
  mark(run.exit, COLOURS.exitRed, "⌂");
  if (!run.keyTaken) mark(run.keyCell, COLOURS.gold, "⚿");
  mark(run.player, "#1b3268", "●");
  // hedge lines on dyed cells, so the cloth map reads as a maze, not a blob
  ctx.strokeStyle = "rgba(43,33,24,0.55)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let y = 0; y < run.maze.rows; y++) {
    for (let x = 0; x < run.maze.cols; x++) {
      const id = cellIndex(run.maze, x, y);
      if (!run.explored.has(id) && !run.revealed.has(id)) continue;
      const px = x0 + x * cw, py = y0 + y * ch;
      if (hasWall(run.maze, x, y, DIRS[0])) { ctx.moveTo(px, py); ctx.lineTo(px + cw, py); }
      if (hasWall(run.maze, x, y, DIRS[3])) { ctx.moveTo(px, py); ctx.lineTo(px, py + ch); }
    }
  }
  ctx.stroke();
  ctx.textAlign = "left";
}

function drawPanel(ctx, run) {
  const x = VIEW.panelX;
  ctx.fillStyle = COLOURS.panel;
  roundRect(ctx, x, 84, VIEW.panelW, 692, 16); ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = COLOURS.ink;
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.font = "900 23px Georgia, serif";
  ctx.fillText(run.garden.name, x + 18, 112);
  ctx.font = "700 16px Georgia, serif";
  ctx.fillStyle = "#6b5233";
  ctx.fillText(`Par ${formatTime(run.garden.par)} · seed ${run.seed}`, x + 18, 140);
  // garden progress pips
  for (let i = 0; i < GARDENS.length; i++) {
    ctx.fillStyle = i < run.gardenIndex ? COLOURS.gold : i === run.gardenIndex ? run.garden.wall : "#d8c49a";
    ctx.beginPath(); ctx.arc(x + 28 + i * 34, 168, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLOURS.cream;
    ctx.font = "900 12px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(String(i + 1), x + 28 + i * 34, 168);
    ctx.textAlign = "left";
  }
  drawMinimap(ctx, run);
  const rows = [
    ["Golden canting", run.hasKey ? "IN HAND — gate open" : "hidden in a dead end"],
    ["Scissors [Space]", `${run.scissors} cut${run.scissors === 1 ? "" : "s"} left`],
    ["Dye pots [Q]", `${run.dyeCharges} splash${run.dyeCharges === 1 ? "" : "es"} left`],
    ["Thread rewind [R]", `back to junction · +${RULES.rewindTimePenalty}s`],
    ["Dye beetles", `${run.beetles.length} patrolling · touch +${RULES.beetleTimePenalty}s`],
  ];
  let y = 486;
  ctx.textAlign = "left";
  for (const [label, value] of rows) {
    ctx.font = "900 17px Georgia, serif";
    ctx.fillStyle = COLOURS.ink;
    ctx.fillText(label, x + 18, y);
    ctx.font = "700 15px Georgia, serif";
    ctx.fillStyle = "#6b5233";
    ctx.fillText(value, x + 18, y + 21);
    y += 52;
  }
  ctx.font = "italic 700 15px Georgia, serif";
  ctx.fillStyle = "#6b5233";
  ctx.fillText("Wrong turns cost time.", x + 18, y + 4);
  ctx.fillText("The thread always remembers.", x + 18, y + 26);
}

function drawToast(ctx, run) {
  if (!run.message || run.clock > run.messageUntil) return;
  ctx.font = "900 26px Georgia, serif";
  const w = ctx.measureText(run.message).width + 44;
  const x = VIEW.mazeX + VIEW.mazeW / 2 - w / 2;
  ctx.fillStyle = "rgba(43,33,24,0.92)";
  roundRect(ctx, x, 96, w, 46, 12); ctx.fill();
  ctx.strokeStyle = COLOURS.gold; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = COLOURS.cream;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(run.message, VIEW.mazeX + VIEW.mazeW / 2, 120);
}

function drawBanner(ctx, run, title, lines, button) {
  ctx.fillStyle = "rgba(30,20,12,0.62)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 720, h = 330, x = (VIEW.width - w) / 2, y = (VIEW.height - h) / 2;
  ctx.fillStyle = COLOURS.paper;
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = COLOURS.gold; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = COLOURS.ink;
  ctx.font = "900 52px Georgia, serif";
  ctx.fillText(title, VIEW.width / 2, y + 66);
  ctx.font = "700 21px Georgia, serif";
  ctx.fillStyle = "#5d4830";
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, y + 128 + i * 32));
  ctx.fillStyle = COLOURS.exitRed;
  roundRect(ctx, VIEW.width / 2 - 190, y + h - 76, 380, 50, 12); ctx.fill();
  ctx.fillStyle = COLOURS.cream;
  ctx.font = "900 22px Georgia, serif";
  ctx.fillText(button, VIEW.width / 2, y + h - 50);
}

export function drawRun(ctx, run) {
  paperBackground(ctx, run);
  if (!run.maze) return;
  drawTopBar(ctx, run);
  drawFloorAndDye(ctx, run);
  drawThread(ctx, run);
  drawKeyAndPots(ctx, run);
  drawGate(ctx, run);
  drawWalls(ctx, run);
  for (const beetle of run.beetles) drawBeetle(ctx, run, beetle);
  drawPlayer(ctx, run);
  drawFlashes(ctx, run);
  drawPanel(ctx, run);
  drawToast(ctx, run);
  if (run.state === "title") {
    drawBanner(ctx, run, "INDIGO THREAD", [
      "Five batik gardens. One golden thread.",
      "Fetch the golden canting, dodge the dye beetles,",
      "cut hedges, splash dye, and reach the red gate — timed.",
      "WASD / arrows or click · Space cut · Q dye · R rewind",
    ], "▶  START DYEING  (Enter)");
  } else if (run.state === "clear") {
    const last = run.finishedGardens[run.finishedGardens.length - 1];
    drawBanner(ctx, run, "GARDEN COMPLETE!", [
      `${last.garden} dyed in ${formatTime(last.time)} · ${last.steps} steps`,
      `+${last.gained} points · score ${run.score}`,
      `Next: ${GARDENS[run.gardenIndex + 1].name} — bigger, more beetles.`,
    ], "▶  NEXT GARDEN  (Enter)");
  } else if (run.state === "win") {
    drawBanner(ctx, run, "THE CLOTH IS DYED! 🏆", [
      `All five gardens complete in ${formatTime(run.totalTime)}`,
      `${run.totalSteps} steps · final score ${run.score}`,
      run.finishedGardens.map((g) => formatTime(g.time)).join("  ·  "),
    ], "↻  DYE A NEW CLOTH  (Enter)");
  } else if (run.state === "over") {
    drawBanner(ctx, run, "CAUGHT BY THE BEETLES", [
      `The cloth tore in ${run.garden.name}.`,
      `Score ${run.score} · ${run.totalSteps} steps · ${formatTime(run.totalTime)}`,
    ], "↻  TRY THE CLOTH AGAIN  (Enter)");
  } else if (run.state === "pause") {
    drawBanner(ctx, run, "PAUSED", ["The dye is settling…"], "▶  RESUME  (P)");
  }
}
