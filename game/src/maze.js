// maze.js — seeded labyrinth generation and routing.
// A recursive-backtracker carves the maze, braiding knocks extra walls down
// so loops give real route choices, and breadth-first search powers the
// click-to-walk path, beetle patrols and the solution thread.

import { makeRandom } from "./random.js";

export const DIRS = [
  { name: "north", dx: 0, dy: -1, bit: 1, opposite: 4 },
  { name: "east", dx: 1, dy: 0, bit: 2, opposite: 8 },
  { name: "south", dx: 0, dy: 1, bit: 4, opposite: 1 },
  { name: "west", dx: -1, dy: 0, bit: 8, opposite: 2 },
];

export function cellIndex(maze, x, y) { return y * maze.cols + x; }
export function inside(maze, x, y) { return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows; }
export function hasWall(maze, x, y, dir) { return (maze.walls[cellIndex(maze, x, y)] & dir.bit) !== 0; }

export function generateMaze(cols, rows, braid, seed) {
  const random = makeRandom(seed);
  const walls = new Uint8Array(cols * rows).fill(15);
  const visited = new Uint8Array(cols * rows);
  const stack = [{ x: 0, y: rows - 1 }];
  visited[cellIndex({ cols }, 0, rows - 1)] = 1;
  while (stack.length) {
    const here = stack[stack.length - 1];
    const options = DIRS.filter((dir) => {
      const nx = here.x + dir.dx, ny = here.y + dir.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !visited[ny * cols + nx];
    });
    if (!options.length) { stack.pop(); continue; }
    const dir = random.pick(options);
    const nx = here.x + dir.dx, ny = here.y + dir.dy;
    walls[here.y * cols + here.x] &= ~dir.bit;
    walls[ny * cols + nx] &= ~dir.opposite;
    visited[ny * cols + nx] = 1;
    stack.push({ x: nx, y: ny });
  }
  const maze = { cols, rows, walls, seed };
  braidMaze(maze, braid, random);
  return maze;
}

// Knock down a share of dead-end walls so the labyrinth has loops:
// a wrong turn costs time, never the whole run.
export function braidMaze(maze, braid, random) {
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const open = DIRS.filter((dir) => !hasWall(maze, x, y, dir)).length;
      if (open !== 1 || random.next() > braid) continue;
      const closed = DIRS.filter((dir) => hasWall(maze, x, y, dir) && inside(maze, x + dir.dx, y + dir.dy));
      if (closed.length) cutWall(maze, x, y, random.pick(closed));
    }
  }
}

export function cutWall(maze, x, y, dir) {
  maze.walls[cellIndex(maze, x, y)] &= ~dir.bit;
  const nx = x + dir.dx, ny = y + dir.dy;
  if (inside(maze, nx, ny)) maze.walls[cellIndex(maze, nx, ny)] &= ~dir.opposite;
}

export function neighbours(maze, x, y) {
  return DIRS
    .filter((dir) => !hasWall(maze, x, y, dir) && inside(maze, x + dir.dx, y + dir.dy))
    .map((dir) => ({ x: x + dir.dx, y: y + dir.dy, dir }));
}

// Breadth-first route between two cells; returns the cells to walk, or null.
export function findPath(maze, from, to) {
  const start = cellIndex(maze, from.x, from.y);
  const goal = cellIndex(maze, to.x, to.y);
  const cameFrom = new Int32Array(maze.cols * maze.rows).fill(-2);
  cameFrom[start] = -1;
  const queue = [from];
  while (queue.length) {
    const here = queue.shift();
    if (cellIndex(maze, here.x, here.y) === goal) break;
    for (const next of neighbours(maze, here.x, here.y)) {
      const id = cellIndex(maze, next.x, next.y);
      if (cameFrom[id] === -2) { cameFrom[id] = cellIndex(maze, here.x, here.y); queue.push(next); }
    }
  }
  if (cameFrom[goal] === -2) return null;
  const path = [];
  for (let id = goal; id !== -1; id = cameFrom[id]) path.push({ x: id % maze.cols, y: Math.floor(id / maze.cols) });
  return path.reverse();
}

// Distance from every cell to the exit; used to place the key far from the
// gate and beetles on honest patrol routes.
export function distanceField(maze, to) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  dist[cellIndex(maze, to.x, to.y)] = 0;
  const queue = [to];
  while (queue.length) {
    const here = queue.shift();
    for (const next of neighbours(maze, here.x, here.y)) {
      const id = cellIndex(maze, next.x, next.y);
      if (dist[id] === -1) { dist[id] = dist[cellIndex(maze, here.x, here.y)] + 1; queue.push(next); }
    }
  }
  return dist;
}

export function deadEnds(maze) {
  const ends = [];
  for (let y = 0; y < maze.rows; y++)
    for (let x = 0; x < maze.cols; x++)
      if (neighbours(maze, x, y).length === 1) ends.push({ x, y });
  return ends;
}

export function junctions(maze) {
  const spots = [];
  for (let y = 0; y < maze.rows; y++)
    for (let x = 0; x < maze.cols; x++)
      if (neighbours(maze, x, y).length >= 3) spots.push({ x, y });
  return spots;
}
