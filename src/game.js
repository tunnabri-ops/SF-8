// Generates one self-contained, playable HTML game from a forged world.
// No external assets: map, tiles and sprite frames are embedded as JSON.
import { forgeWorld, sheetFrames, SOLID_TILES } from "./forge.js";

export function generateGameHtml(options = {}) {
  const world = forgeWorld(options);
  const { character, tileset, map } = world;
  const data = {
    seed: character.seed, archetype: character.archetype, biome: map.biome,
    colors: character.colors,
    frames: Object.fromEntries(sheetFrames(character).map((f) => [f.name, f.rows])),
    tiles: tileset.tiles.map((t) => ({ name: t.name, rows: t.rows, colors: t.colors })),
    map: { width: map.width, height: map.height, cells: map.cells, spawn: map.spawn, exit: map.exit },
    solid: [...SOLID_TILES],
  };
  const title = `SF-8 — ${character.archetype} in the ${map.biome} (seed: ${character.seed})`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
body{font-family:system-ui,sans-serif;background:#14161c;color:#e8eaf0;display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px}
canvas{image-rendering:pixelated;border:2px solid #333a4a;border-radius:8px;max-width:96vw;height:auto;background:#000}
.hud{display:flex;gap:18px;font-size:15px}.hint{opacity:.65;font-size:13px}
</style></head><body>
<h2 style="margin:4px">${title}</h2>
<div class="hud"><span id="coins">Coins: 0/0</span><span id="hearts">Hearts: 3</span><span id="time">Time: 0s</span><span id="msg"></span></div>
<canvas id="game" width="${map.width * 32}" height="${map.height * 32}"></canvas>
<div class="hint">Move with WASD or arrow keys (touch: swipe). Collect every coin, avoid the slimes, then reach the flag. Press R to restart.</div>
<script>
"use strict";
const DATA = ${JSON.stringify(data)};
const TILE = 32, PX = 2;
const canvas = document.getElementById("game"), ctx = canvas.getContext("2d");
function sprite(rows, colors) {
  const c = document.createElement("canvas"); c.width = 16 * PX; c.height = 16 * PX;
  const g = c.getContext("2d");
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) {
    const col = colors[row[x]]; if (!col || row[x] === ".") continue;
    g.fillStyle = col; g.fillRect(x * PX, y * PX, PX, PX);
  }});
  return c;
}
const tileImgs = DATA.tiles.map((t) => sprite(t.rows, t.colors));
const frameImgs = {};
for (const [name, rows] of Object.entries(DATA.frames)) frameImgs[name] = sprite(rows, DATA.colors);
const solid = new Set(DATA.solid);
let player, coins, slimes, hearts, start, won, lost, tick;
function freeCells() {
  const out = [];
  for (let y = 1; y < DATA.map.height - 1; y++) for (let x = 1; x < DATA.map.width - 1; x++)
    if (!solid.has(DATA.map.cells[y][x])) out.push({ x, y });
  return out;
}
function reset() {
  player = { x: DATA.map.spawn.x, y: DATA.map.spawn.y, dir: 1, moving: false };
  const free = freeCells().filter((c) => Math.abs(c.x - player.x) + Math.abs(c.y - player.y) > 4);
  coins = []; const used = new Set();
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  while (coins.length < Math.min(8, free.length)) {
    const c = free[Math.floor(rnd() * free.length)], k = c.x + "," + c.y;
    if (!used.has(k)) { used.add(k); coins.push({ ...c, taken: false }); }
  }
  slimes = free.filter((c) => Math.abs(c.x - player.x) + Math.abs(c.y - player.y) > 8)
    .filter((_, i) => i % 37 === 0).slice(0, 4).map((c) => ({ ...c, dx: 1 }));
  hearts = 3; start = Date.now(); won = false; lost = false; tick = 0;
  document.getElementById("msg").textContent = "";
}
function tryMove(dx, dy) {
  if (won || lost) return;
  const nx = player.x + dx, ny = player.y + dy;
  if (dx) player.dir = dx;
  if (!solid.has(DATA.map.cells[ny][nx])) { player.x = nx; player.y = ny; player.moving = true; }
  for (const c of coins) if (!c.taken && c.x === player.x && c.y === player.y) c.taken = true;
  if (player.x === DATA.map.exit.x && player.y === DATA.map.exit.y) {
    if (coins.every((c) => c.taken)) { won = true; document.getElementById("msg").textContent = "You win! Press R to play again."; }
    else document.getElementById("msg").textContent = "Collect every coin first!";
  }
}
const keys = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
addEventListener("keydown", (e) => {
  if (e.code === "KeyR") { reset(); return; }
  const m = keys[e.code]; if (m) { e.preventDefault(); tryMove(m[0], m[1]); }
});
let touchStart = null;
canvas.addEventListener("touchstart", (e) => { touchStart = e.touches[0]; }, { passive: true });
canvas.addEventListener("touchend", (e) => {
  if (!touchStart) return;
  const t = e.changedTouches[0], dx = t.clientX - touchStart.clientX, dy = t.clientY - touchStart.clientY;
  if (Math.abs(dx) > Math.abs(dy)) tryMove(Math.sign(dx), 0); else tryMove(0, Math.sign(dy));
  touchStart = null;
}, { passive: true });
function step() {
  tick++;
  if (tick % 28 === 0 && !won && !lost) for (const s of slimes) {
    const nx = s.x + s.dx;
    if (solid.has(DATA.map.cells[s.y][nx])) s.dx *= -1; else s.x = nx;
    if (s.x === player.x && s.y === player.y) {
      hearts--; player.x = DATA.map.spawn.x; player.y = DATA.map.spawn.y;
      document.getElementById("msg").textContent = hearts > 0 ? "Ouch! Back to start." : "Game over. Press R to retry.";
      if (hearts <= 0) lost = true;
    }
  }
  draw();
  requestAnimationFrame(step);
}
function draw() {
  for (let y = 0; y < DATA.map.height; y++) for (let x = 0; x < DATA.map.width; x++)
    ctx.drawImage(tileImgs[DATA.map.cells[y][x]], x * TILE, y * TILE, TILE, TILE);
  const ex = DATA.map.exit;
  ctx.fillStyle = "#5a4632"; ctx.fillRect(ex.x * TILE + 14, ex.y * TILE + 4, 3, 26);
  ctx.fillStyle = coins.every((c) => c.taken) ? "#ffd166" : "#8a8f98";
  ctx.beginPath(); ctx.moveTo(ex.x * TILE + 17, ex.y * TILE + 4);
  ctx.lineTo(ex.x * TILE + 29, ex.y * TILE + 10); ctx.lineTo(ex.x * TILE + 17, ex.y * TILE + 16); ctx.fill();
  for (const c of coins) if (!c.taken) {
    ctx.fillStyle = "#ffd166"; ctx.beginPath();
    ctx.arc(c.x * TILE + 16, c.y * TILE + 16 + Math.sin(tick / 9) * 2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#b8860b"; ctx.beginPath(); ctx.arc(c.x * TILE + 16, c.y * TILE + 16 + Math.sin(tick / 9) * 2, 3, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of slimes) {
    ctx.fillStyle = "#4fc96f";
    ctx.beginPath(); ctx.ellipse(s.x * TILE + 16, s.y * TILE + 21, 12, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0c2013";
    ctx.fillRect(s.x * TILE + 10, s.y * TILE + 17, 3, 4); ctx.fillRect(s.x * TILE + 19, s.y * TILE + 17, 3, 4);
  }
  const anim = player.moving ? "walk_" + (Math.floor(tick / 8) % 4) : "idle_" + (Math.floor(tick / 30) % 2);
  if (tick % 40 === 0) player.moving = false;
  ctx.save();
  if (player.dir < 0) { ctx.translate((player.x + 1) * TILE, 0); ctx.scale(-1, 1); ctx.drawImage(frameImgs[anim], 0, player.y * TILE, TILE, TILE); }
  else ctx.drawImage(frameImgs[anim], player.x * TILE, player.y * TILE, TILE, TILE);
  ctx.restore();
  const got = coins.filter((c) => c.taken).length;
  document.getElementById("coins").textContent = "Coins: " + got + "/" + coins.length;
  document.getElementById("hearts").textContent = "Hearts: " + Math.max(0, hearts);
  document.getElementById("time").textContent = "Time: " + Math.floor((Date.now() - start) / 1000) + "s";
}
reset();
requestAnimationFrame(step);
</script></body></html>
`;
}
