// SF-8 core: deterministic procedural 2D game assets.
// Everything here is pure and dependency-free, so the same seed always
// produces the same character, tileset, map and playable game.

export const ARCHETYPES = ["knight", "mage", "archer", "robot", "slime"];
export const BIOMES = ["forest", "desert", "snow", "dungeon"];

export const PALETTES = {
  crimson: { o: "#1d1420", s: "#f2c79b", h: "#5b2a1e", a: "#b33951", b: "#6d213c", e: "#14141c", w: "#d9dee8", l: "#3a2b3f", g: "#ffd166" },
  azure:   { o: "#101a2c", s: "#f2c79b", h: "#23395d", a: "#2f6fdb", b: "#1d447f", e: "#10141c", w: "#e6edf7", l: "#26304a", g: "#7bf1d3" },
  verdant: { o: "#12211a", s: "#e8b98a", h: "#2e4a22", a: "#3f9142", b: "#256b33", e: "#101a12", w: "#e8e3c8", l: "#33402a", g: "#ffe066" },
  violet:  { o: "#1c1230", s: "#f0c8a8", h: "#4a2a7a", a: "#7b4fd0", b: "#4c2a8f", e: "#140f22", w: "#e9e2ff", l: "#33254f", g: "#ff8fd6" },
  amber:   { o: "#241708", s: "#c68642", h: "#3a2410", a: "#e08a1e", b: "#9c5a10", e: "#1c1206", w: "#f5ead2", l: "#4a3319", g: "#fff3b0" },
  frost:   { o: "#16222e", s: "#f6d7b8", h: "#bcd9ea", a: "#7fb6d9", b: "#4a7fa5", e: "#12202e", w: "#ffffff", l: "#3d5a73", g: "#a8fff5" },
  mono:    { o: "#111111", s: "#d9d9d9", h: "#555555", a: "#8a8a8a", b: "#444444", e: "#000000", w: "#f2f2f2", l: "#2b2b2b", g: "#ffffff" },
  slime:   { o: "#0f2a1a", s: "#8fe388", h: "#57b95e", a: "#4fc96f", b: "#2e8b4a", e: "#0c2013", w: "#d8ffd0", l: "#2e8b4a", g: "#eaffb0" },
};
export const PALETTE_NAMES = Object.keys(PALETTES);

export const TILE_NAMES = ["ground", "detail", "water", "tree", "rock", "path", "wall", "flower"];
export const SOLID_TILES = new Set([2, 3, 4, 6]);

const BIOME_TILES = {
  forest:  { ground: "#4e9a4e", detail: "#3d7f3d", water: "#2e6fd8", tree: "#2c6e31", rock: "#8a8f98", path: "#c2a878", wall: "#6b5a4a", flower: "#ff8fb2", trunk: "#6b4a2a", accent: "#7bc96f" },
  desert:  { ground: "#e3c078", detail: "#d4ab5e", water: "#3aa6c9", tree: "#4e9a5e", rock: "#b08968", path: "#f0dca8", wall: "#a67c52", flower: "#ff6b6b", trunk: "#8a6a3a", accent: "#f7e3ac" },
  snow:    { ground: "#eef4fa", detail: "#d7e6f2", water: "#7fb6d9", tree: "#3d7a6e", rock: "#9fb3c4", path: "#c9d9e8", wall: "#7d94ab", flower: "#b28fd9", trunk: "#5a4632", accent: "#ffffff" },
  dungeon: { ground: "#4a4554", detail: "#3d3847", water: "#7b4fd0", tree: "#5a4a7a", rock: "#6e6879", path: "#8a7f6a", wall: "#2e2a38", flower: "#ff8fd6", trunk: "#3a3348", accent: "#ffd166" },
};

function hashSeed(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0) * 4294967296 + (h1 >>> 0);
}

export function rng(seed) {
  let a = hashSeed(seed) % 4294967296;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (rand, arr) => arr[Math.floor(rand() * arr.length)];

function grid(size = 16) {
  const g = Array.from({ length: size }, () => Array(size).fill("."));
  return {
    rows: g,
    set(x, y, c) { if (x >= 0 && y >= 0 && x < size && y < size) g[y][x] = c; },
    rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c); },
    outline(x, y, w, h, c = "o") {
      for (let i = x; i < x + w; i++) { this.set(i, y, c); this.set(i, y + h - 1, c); }
      for (let j = y; j < y + h; j++) { this.set(x, j, c); this.set(x + w - 1, j, c); }
    },
    toRows() { return g.map((r) => r.join("")); },
  };
}

function humanoid(rand, archetype, pose) {
  const g = grid();
  const bob = pose.bob || 0;
  const hairStyle = Math.floor(rand() * 3);
  // legs (animated by pose.leg: -1, 0, 1 swing)
  const swing = pose.leg || 0;
  g.rect(5 - Math.max(0, swing), 12 + bob, 2, 3, "l");
  g.rect(9 + Math.max(0, -swing), 12 + bob, 2, 3, "l");
  g.rect(4 - Math.max(0, swing), 15, 3, 1, "o");
  g.rect(9 + Math.max(0, -swing), 15, 3, 1, "o");
  // torso
  g.rect(5, 7 + bob, 6, 5, "a");
  g.rect(5, 10 + bob, 6, 1, "b");
  g.set(7, 8 + bob, "g"); g.set(8, 8 + bob, "g");
  g.outline(5, 7 + bob, 6, 5);
  g.rect(6, 8 + bob, 4, 2, "a"); g.set(7, 8 + bob, "g"); g.set(8, 8 + bob, "g");
  // arms
  const armY = 7 + bob + (pose.arm || 0);
  g.rect(3, armY, 2, 4, "b"); g.rect(11, armY, 2, 4, "b");
  g.set(3, armY + 4, "s"); g.set(4, armY + 4, "s");
  g.set(11, armY + 4, "s"); g.set(12, armY + 4, "s");
  // head
  g.rect(5, 2 + bob, 6, 5, "s");
  g.outline(5, 2 + bob, 6, 5);
  g.rect(6, 3 + bob, 4, 3, "s");
  g.set(6, 4 + bob, "e"); g.set(9, 4 + bob, "e");
  g.set(7, 5 + bob, "b"); g.set(8, 5 + bob, "b");
  if (archetype === "knight") {
    g.rect(5, 1 + bob, 6, 2, "w"); g.outline(5, 1 + bob, 6, 3);
    g.rect(6, 2 + bob, 4, 1, "w"); g.set(7, 0 + bob, "g"); g.set(8, 0 + bob, "g");
    // shield on left arm
    g.rect(1, 7 + bob, 3, 5, "b"); g.outline(1, 7 + bob, 3, 5); g.set(2, 9 + bob, "g");
  } else if (archetype === "mage") {
    g.rect(4, 2 + bob, 8, 1, "b");
    g.rect(6, 0 + bob, 4, 2, "b"); g.set(9, 0 + bob, "g");
    g.rect(6, 6 + bob, 4, 2, "h"); // beard
  } else if (archetype === "archer") {
    g.rect(5, 1 + bob, 6, 2, "h");
    if (hairStyle === 1) g.rect(4, 2 + bob, 1, 5, "h");
    if (hairStyle === 2) g.rect(11, 2 + bob, 1, 5, "h");
    g.rect(4, 7 + bob, 1, 4, "h"); // quiver strap side
  } else {
    g.rect(5, 1 + bob, 6, 2, "h");
    if (hairStyle === 0) g.rect(5, 3 + bob, 1, 3, "h");
  }
  // weapon in right hand, angle varies with pose.swing (0 rest, 1 raised, 2 strike)
  const swingPose = pose.swing || 0;
  if (archetype === "knight") {
    if (swingPose === 0) { g.rect(13, 6 + bob, 1, 5, "w"); g.set(12, 11 + bob, "g"); g.set(14, 11 + bob, "g"); }
    if (swingPose === 1) { g.rect(13, 1 + bob, 1, 6, "w"); g.set(12, 7 + bob, "g"); g.set(14, 7 + bob, "g"); }
    if (swingPose === 2) { g.rect(11, 5 + bob, 5, 1, "w"); g.set(11, 4 + bob, "g"); g.set(11, 6 + bob, "g"); }
  } else if (archetype === "mage") {
    g.rect(13, 3 + bob, 1, 9, "h");
    g.set(13, 2 + bob, "g"); g.set(12, 2 + bob, "g"); g.set(14, 2 + bob, "g"); g.set(13, 1 + bob, "g");
    if (swingPose === 2) { g.set(14, 4 + bob, "g"); g.set(15, 3 + bob, "g"); g.set(14, 0 + bob, "g"); }
  } else if (archetype === "archer") {
    for (let i = 0; i < 7; i++) g.set(13 + (i === 0 || i === 6 ? 0 : 1), 4 + bob + i, "h");
    g.rect(13, 4 + bob, 1, 7, "w");
    if (swingPose === 2) g.rect(8, 7 + bob, 6, 1, "w");
  }
  return g.toRows();
}

function robotFrame(rand, pose) {
  const g = grid();
  const bob = pose.bob || 0;
  const swing = pose.leg || 0;
  g.rect(5 - Math.max(0, swing), 12 + bob, 2, 3, "b");
  g.rect(9 + Math.max(0, -swing), 12 + bob, 2, 3, "b");
  g.rect(4 - Math.max(0, swing), 15, 3, 1, "o");
  g.rect(9 + Math.max(0, -swing), 15, 3, 1, "o");
  g.rect(4, 7 + bob, 8, 5, "a"); g.outline(4, 7 + bob, 8, 5);
  g.rect(5, 8 + bob, 6, 3, "a");
  g.set(7, 9 + bob, "g"); g.set(8, 9 + bob, "g"); g.set(7, 10 + bob, "b"); g.set(8, 10 + bob, "b");
  const armY = 7 + bob + (pose.arm || 0);
  g.rect(2, armY, 2, 4, "b"); g.rect(12, armY, 2, 4, "b");
  g.rect(4, 2 + bob, 8, 5, "w"); g.outline(4, 2 + bob, 8, 5);
  g.rect(5, 3 + bob, 6, 3, "o");
  g.set(6, 4 + bob, "g"); g.set(9, 4 + bob, "g");
  g.rect(7, 0 + bob, 2, 2, "b"); g.set(7, 0 + bob, "g"); g.set(8, 0 + bob, "g");
  if ((pose.swing || 0) === 2) { g.rect(12, 4 + bob, 4, 1, "g"); g.set(15, 3 + bob, "g"); g.set(15, 5 + bob, "g"); }
  if ((pose.swing || 0) === 1) g.rect(13, 2 + bob, 1, 5, "g");
  return g.toRows();
}

function slimeFrame(rand, pose) {
  const g = grid();
  const squash = pose.squash || 0;
  const top = 6 + squash, bottom = 15;
  for (let y = top; y <= bottom; y++) {
    const t = (y - top) / Math.max(1, bottom - top);
    const half = Math.round(2 + t * 4.5);
    for (let x = 8 - half; x < 8 + half; x++) g.set(x, y, y === bottom ? "b" : "a");
  }
  for (let x = 3; x <= 12; x++) if (g.rows[bottom][x] !== ".") g.set(x, bottom, "o");
  g.set(5, top + 2, "w"); g.set(6, top + 1, "w");
  const eyeY = top + 3;
  g.rect(5, eyeY, 2, 2, "e"); g.rect(9, eyeY, 2, 2, "e");
  g.set(5, eyeY, "w"); g.set(9, eyeY, "w");
  g.rect(7, eyeY + 3, 2, 1, "o");
  if ((pose.swing || 0) === 2) { g.set(13, top + 2, "g"); g.set(14, top + 1, "g"); g.set(13, top + 5, "g"); }
  return g.toRows();
}

export function generateCharacter({ seed = "hero", archetype = "knight", palette = null } = {}) {
  if (!ARCHETYPES.includes(archetype)) throw new Error(`unknown archetype: ${archetype} (use ${ARCHETYPES.join(", ")})`);
  const rand = rng(`char:${seed}:${archetype}`);
  const paletteName = palette || (archetype === "slime" ? "slime" : pick(rand, PALETTE_NAMES.filter((p) => p !== "slime")));
  if (!PALETTES[paletteName]) throw new Error(`unknown palette: ${paletteName} (use ${PALETTE_NAMES.join(", ")})`);
  const make = (pose) => {
    const r = rng(`char:${seed}:${archetype}`); // same variation every frame
    if (archetype === "slime") return slimeFrame(r, pose);
    if (archetype === "robot") return robotFrame(r, pose);
    return humanoid(r, archetype, pose);
  };
  const frames = {
    idle: [make({ bob: 0 }), make({ bob: 1, squash: 1 })],
    walk: [make({ leg: 1, arm: 0 }), make({ leg: 0, bob: 1 }), make({ leg: -1, arm: 0 }), make({ leg: 0, bob: 1, squash: 1 })],
    attack: [make({ swing: 1 }), make({ swing: 2 }), make({ swing: 0 })],
  };
  return { seed: String(seed), archetype, palette: paletteName, colors: PALETTES[paletteName], size: 16, frames };
}

function tileGrid(rand, biome, name) {
  const c = BIOME_TILES[biome];
  const g = grid();
  const base = name === "detail" ? c.detail : c.ground;
  g.rect(0, 0, 16, 16, "G");
  const speckle = (ch, n) => { for (let i = 0; i < n; i++) g.set(Math.floor(rand() * 16), Math.floor(rand() * 16), ch); };
  if (name === "ground") speckle("D", 14);
  if (name === "detail") { speckle("A", 22); speckle("D", 8); }
  if (name === "path") { g.rect(0, 0, 16, 16, "P"); speckle("D", 12); speckle("R", 5); }
  if (name === "water") {
    g.rect(0, 0, 16, 16, "W");
    for (let i = 0; i < 5; i++) { const y = 2 + i * 3; g.rect(2 + Math.floor(rand() * 6), y, 4, 1, "A"); }
  }
  if (name === "tree") {
    speckle("D", 8);
    g.rect(7, 10, 2, 6, "T");
    for (let y = 1; y < 11; y++) { const half = Math.round(1 + (y / 11) * 5); g.rect(8 - half, y, half * 2, 1, "L"); }
    speckle("A", 10);
  }
  if (name === "rock") {
    speckle("D", 6);
    g.rect(3, 8, 10, 7, "R"); g.rect(5, 5, 7, 4, "R"); g.rect(6, 6, 3, 2, "A"); g.rect(3, 14, 10, 1, "O");
  }
  if (name === "wall") {
    g.rect(0, 0, 16, 16, "B");
    for (let y = 3; y < 16; y += 4) g.rect(0, y, 16, 1, "O");
    for (let y = 0; y < 16; y += 4) for (let x = (y % 8 === 0 ? 4 : 10); x < 16; x += 8) g.rect(x, y, 1, 4, "O");
    speckle("A", 4);
  }
  if (name === "flower") {
    speckle("D", 10);
    for (let i = 0; i < 5; i++) {
      const x = 2 + Math.floor(rand() * 12), y = 2 + Math.floor(rand() * 12);
      g.set(x, y, "F"); g.set(x - 1, y, "F"); g.set(x + 1, y, "F"); g.set(x, y - 1, "F"); g.set(x, y + 1, "F"); g.set(x, y, "A");
    }
  }
  const colors = { G: base, D: c.detail, A: c.accent, P: c.path, W: c.water, T: c.trunk, L: c.tree, R: c.rock, B: c.wall, F: c.flower, O: "#00000055" };
  return { rows: g.toRows(), colors };
}

export function generateTileset({ seed = "world", biome = "forest" } = {}) {
  if (!BIOMES.includes(biome)) throw new Error(`unknown biome: ${biome} (use ${BIOMES.join(", ")})`);
  const tiles = TILE_NAMES.map((name, id) => {
    const { rows, colors } = tileGrid(rng(`tile:${seed}:${biome}:${name}`), biome, name);
    return { id, name, solid: SOLID_TILES.has(id), rows, colors };
  });
  return { seed: String(seed), biome, size: 16, tiles };
}

export function generateMap({ seed = "world", biome = "forest", width = 24, height = 18 } = {}) {
  if (!BIOMES.includes(biome)) throw new Error(`unknown biome: ${biome} (use ${BIOMES.join(", ")})`);
  width = Math.max(8, Math.min(64, Math.floor(width) || 24));
  height = Math.max(8, Math.min(64, Math.floor(height) || 18));
  const rand = rng(`map:${seed}:${biome}:${width}x${height}`);
  // value noise, two octaves
  const coarse = Array.from({ length: Math.ceil(height / 4) + 2 }, () =>
    Array.from({ length: Math.ceil(width / 4) + 2 }, () => rand()));
  const noise = (x, y) => {
    const fx = x / 4, fy = y / 4, ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy;
    const v = (a, b) => coarse[Math.min(b, coarse.length - 1)][Math.min(a, coarse[0].length - 1)];
    return (v(ix, iy) * (1 - tx) + v(ix + 1, iy) * tx) * (1 - ty) +
           (v(ix, iy + 1) * (1 - tx) + v(ix + 1, iy + 1) * tx) * ty;
  };
  const cells = [];
  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      const n = noise(x, y), r = rand();
      let t = 0;
      if (n < 0.30) t = 2;                       // water / lava pool
      else if (n > 0.78) t = biome === "dungeon" ? 6 : 3; // tree / wall cluster
      else if (r < 0.06) t = 4;                  // rock
      else if (r < 0.12) t = 7;                  // flowers
      else if (r < 0.38) t = 1;                  // detail ground
      row.push(t);
    }
    cells.push(row);
  }
  for (let x = 0; x < width; x++) { cells[0][x] = 6; cells[height - 1][x] = 6; }
  for (let y = 0; y < height; y++) { cells[y][0] = 6; cells[y][width - 1] = 6; }
  const spawn = { x: 1, y: 1 };
  const exit = { x: width - 2, y: height - 2 };
  cells[spawn.y][spawn.x] = 5; cells[exit.y][exit.x] = 5;
  const reachable = () => {
    const seen = new Set([`${spawn.x},${spawn.y}`]);
    const queue = [spawn];
    while (queue.length) {
      const { x, y } = queue.pop();
      if (x === exit.x && y === exit.y) return true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, key = `${nx},${ny}`;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height || seen.has(key)) continue;
        if (SOLID_TILES.has(cells[ny][nx])) continue;
        seen.add(key); queue.push({ x: nx, y: ny });
      }
    }
    return false;
  };
  let carved = false;
  if (!reachable()) {
    carved = true;
    let { x, y } = spawn;
    while (x !== exit.x) { x += Math.sign(exit.x - x); if (SOLID_TILES.has(cells[y][x])) cells[y][x] = 5; }
    while (y !== exit.y) { y += Math.sign(exit.y - y); if (SOLID_TILES.has(cells[y][x])) cells[y][x] = 5; }
  }
  const counts = {};
  for (const row of cells) for (const t of row) counts[TILE_NAMES[t]] = (counts[TILE_NAMES[t]] || 0) + 1;
  return { seed: String(seed), biome, width, height, cells, spawn, exit, reachable: reachable(), carved, counts };
}

export function sheetFrames(character) {
  const order = ["idle", "walk", "attack"];
  const frames = [];
  for (const anim of order) character.frames[anim].forEach((rows, i) => frames.push({ name: `${anim}_${i}`, anim, index: i, rows }));
  return frames;
}

export function atlasJSON(character, scale = 1) {
  const frames = sheetFrames(character);
  const size = character.size * scale;
  return {
    meta: { app: "SF-8", seed: character.seed, archetype: character.archetype, palette: character.palette, image: "sheet.png", size: { w: size * frames.length, h: size }, scale },
    frames: Object.fromEntries(frames.map((f, i) => [f.name, { frame: { x: i * size, y: 0, w: size, h: size }, sourceSize: { w: size, h: size } }])),
    animations: { idle: frames.filter((f) => f.anim === "idle").map((f) => f.name), walk: frames.filter((f) => f.anim === "walk").map((f) => f.name), attack: frames.filter((f) => f.anim === "attack").map((f) => f.name) },
  };
}

function hexToRgba(hex) {
  const h = hex.replace("#", "");
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length === 8 ? parseInt(h.slice(6), 16) : 255];
}

export function rowsToRgba(rows, colors, scale = 1) {
  const h = rows.length, w = rows[0].length;
  const width = w * scale, height = h * scale;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = rows[y][x];
    if (ch === "." || !colors[ch]) continue;
    const [r, g, b, a] = hexToRgba(colors[ch]);
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
      const i = ((y * scale + dy) * width + x * scale + dx) * 4;
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = a;
    }
  }
  return { width, height, data };
}

export function sheetRgba(character, scale = 4) {
  const frames = sheetFrames(character);
  const size = character.size * scale;
  const width = size * frames.length, height = size;
  const data = new Uint8ClampedArray(width * height * 4);
  frames.forEach((f, fi) => {
    const img = rowsToRgba(f.rows, character.colors, scale);
    for (let y = 0; y < height; y++) {
      const src = y * img.width * 4, dst = (y * width + fi * size) * 4;
      data.set(img.data.subarray(src, src + img.width * 4), dst);
    }
  });
  return { width, height, data };
}

export function tilesetRgba(tileset, scale = 2) {
  const size = tileset.size * scale;
  const width = size * tileset.tiles.length, height = size;
  const data = new Uint8ClampedArray(width * height * 4);
  tileset.tiles.forEach((tile, ti) => {
    const img = rowsToRgba(tile.rows, tile.colors, scale);
    for (let y = 0; y < height; y++) {
      const src = y * img.width * 4, dst = (y * width + ti * size) * 4;
      data.set(img.data.subarray(src, src + img.width * 4), dst);
    }
  });
  return { width, height, data };
}

export function rowsToSvg(rows, colors, scale = 16, background = null) {
  const w = rows[0].length * scale, h = rows.length * scale;
  const rects = [];
  if (background) rects.push(`<rect width="${w}" height="${h}" fill="${background}"/>`);
  rows.forEach((row, y) => {
    let run = null;
    for (let x = 0; x <= row.length; x++) {
      const ch = x < row.length ? row[x] : ".";
      if (run && (ch !== run.ch)) {
        rects.push(`<rect x="${run.x * scale}" y="${y * scale}" width="${(x - run.x) * scale}" height="${scale}" fill="${colors[run.ch]}"/>`);
        run = null;
      }
      if (ch !== "." && colors[ch] && !run) run = { ch, x };
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${rects.join("")}</svg>\n`;
}

export function sheetSvg(character, scale = 8) {
  const frames = sheetFrames(character);
  const size = character.size * scale;
  const parts = frames.map((f, i) => {
    const inner = rowsToSvg(f.rows, character.colors, scale).replace(/<svg[^>]*>/, "").replace("</svg>", "");
    return `<g transform="translate(${i * size},0)">${inner}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size * frames.length}" height="${size}" viewBox="0 0 ${size * frames.length} ${size}" shape-rendering="crispEdges">${parts.join("")}</svg>\n`;
}

export function mapAscii(map) {
  const chars = [".", ",", "~", "T", "^", "=", "#", "*"];
  return map.cells.map((row, y) => row.map((t, x) =>
    x === map.spawn.x && y === map.spawn.y ? "S" : x === map.exit.x && y === map.exit.y ? "X" : chars[t]).join("")).join("\n");
}

export function forgeWorld({ seed = "hero", archetype = "knight", biome = "forest", palette = null, width = 24, height = 18 } = {}) {
  return {
    character: generateCharacter({ seed, archetype, palette }),
    tileset: generateTileset({ seed, biome }),
    map: generateMap({ seed, biome, width, height }),
  };
}
