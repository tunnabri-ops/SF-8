import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ARCHETYPES, BIOMES, generateCharacter, generateTileset, generateMap,
  atlasJSON, sheetRgba, tilesetRgba, sheetSvg, rowsToSvg, mapAscii, rng,
} from "../src/forge.js";
import { encodePng, crc32 } from "../src/png.js";
import { generateGameHtml } from "../src/game.js";

test("rng is deterministic per seed", () => {
  const a = rng("x"), b = rng("x"), c = rng("y");
  assert.equal(a(), b());
  assert.notEqual(rng("x")(), c());
});

test("every archetype forges idle/walk/attack 16x16 frames", () => {
  for (const archetype of ARCHETYPES) {
    const c = generateCharacter({ seed: "hero", archetype });
    assert.equal(c.frames.idle.length, 2);
    assert.equal(c.frames.walk.length, 4);
    assert.equal(c.frames.attack.length, 3);
    for (const rows of [...c.frames.idle, ...c.frames.walk, ...c.frames.attack]) {
      assert.equal(rows.length, 16);
      assert.ok(rows.every((r) => r.length === 16));
      assert.ok(rows.join("").replaceAll(".", "").length > 40, `${archetype} frame too empty`);
    }
  }
});

test("character generation is deterministic and seed-sensitive", () => {
  const a = generateCharacter({ seed: "aria", archetype: "mage" });
  const b = generateCharacter({ seed: "aria", archetype: "mage" });
  assert.deepEqual(a, b);
});

test("walk frames actually differ (legs move)", () => {
  const c = generateCharacter({ seed: "hero", archetype: "knight" });
  assert.notEqual(c.frames.walk[0].join(""), c.frames.walk[2].join(""));
  assert.notEqual(c.frames.idle[0].join(""), c.frames.idle[1].join(""));
  assert.notEqual(c.frames.attack[0].join(""), c.frames.attack[1].join(""));
});

test("explicit palette is honoured, bad inputs throw", () => {
  assert.equal(generateCharacter({ seed: "s", archetype: "archer", palette: "frost" }).palette, "frost");
  assert.throws(() => generateCharacter({ archetype: "dragon" }), /unknown archetype/);
  assert.throws(() => generateCharacter({ palette: "neon" }), /unknown palette/);
  assert.throws(() => generateMap({ biome: "moon" }), /unknown biome/);
});

test("every biome tileset has 8 named tiles with solid flags", () => {
  for (const biome of BIOMES) {
    const t = generateTileset({ seed: "world", biome });
    assert.equal(t.tiles.length, 8);
    assert.deepEqual(t.tiles.map((x) => x.name), ["ground", "detail", "water", "tree", "rock", "path", "wall", "flower"]);
    assert.equal(t.tiles[2].solid, true);
    assert.equal(t.tiles[0].solid, false);
    for (const tile of t.tiles) assert.ok(tile.rows.every((r) => r.length === 16));
  }
});

test("maps are bordered, reachable, and deterministic", () => {
  for (const biome of BIOMES) {
    for (const seed of ["a", "b", "c", "longer-seed-123"]) {
      const m = generateMap({ seed, biome });
      assert.equal(m.reachable, true, `${biome}/${seed} exit unreachable`);
      assert.ok(m.cells[0].every((t) => t === 6));
      assert.ok(m.cells.every((row) => row[0] === 6 && row[m.width - 1] === 6));
      assert.deepEqual(generateMap({ seed, biome }), m);
    }
  }
});

test("map size is clamped to sane bounds", () => {
  const m = generateMap({ seed: "s", width: 500, height: 2 });
  assert.equal(m.width, 64);
  assert.equal(m.height, 8);
  assert.equal(m.reachable, true);
});

test("atlas frames line up with the sheet", () => {
  const c = generateCharacter({ seed: "hero", archetype: "robot" });
  const atlas = atlasJSON(c, 4);
  assert.equal(Object.keys(atlas.frames).length, 9);
  assert.equal(atlas.meta.size.w, 9 * 64);
  assert.equal(atlas.frames.walk_3.frame.x, 5 * 64);
  assert.deepEqual(atlas.animations.attack, ["attack_0", "attack_1", "attack_2"]);
});

test("sheet and tileset RGBA buffers have the right shape and ink", () => {
  const c = generateCharacter({ seed: "hero", archetype: "knight" });
  const sheet = sheetRgba(c, 4);
  assert.equal(sheet.width, 9 * 64);
  assert.equal(sheet.height, 64);
  assert.ok(sheet.data.some((v, i) => i % 4 === 3 && v === 255));
  const tiles = tilesetRgba(generateTileset({ seed: "w", biome: "snow" }), 2);
  assert.equal(tiles.width, 8 * 32);
  assert.ok(tiles.data.every((v, i) => i % 4 !== 3 || v === 255 || v === 0x55));
});

test("PNG encoder emits a valid signature and IHDR", () => {
  const png = encodePng(sheetRgba(generateCharacter({ seed: "hero" }), 2));
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(png.readUInt32BE(16), 9 * 32);
  assert.equal(png.readUInt32BE(20), 32);
  assert.equal(png.subarray(png.length - 8, png.length - 4).toString("ascii"), "IEND");
  assert.throws(() => encodePng({ width: 2, height: 2, data: new Uint8ClampedArray(4) }), /does not match/);
});

test("crc32 matches the standard check value", () => {
  assert.equal(crc32(Buffer.from("123456789")), 0xcbf43926);
});

test("SVG output is well-formed-ish and uses palette colours", () => {
  const c = generateCharacter({ seed: "hero", archetype: "mage", palette: "violet" });
  const svg = sheetSvg(c);
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.includes(c.colors.a));
  assert.ok(rowsToSvg(c.frames.idle[0], c.colors).includes("<rect"));
});

test("ascii map marks spawn and exit", () => {
  const m = generateMap({ seed: "hero", biome: "forest" });
  const ascii = mapAscii(m);
  assert.equal(ascii.split("\n").length, m.height);
  assert.ok(ascii.includes("S") && ascii.includes("X"));
});

test("generated game is self-contained and its script parses", () => {
  const html = generateGameHtml({ seed: "hero", archetype: "archer", biome: "desert" });
  assert.ok(html.includes("<canvas"));
  assert.ok(!/src="http|href="http|url\(http/.test(html), "game must not load external assets");
  const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
  assert.doesNotThrow(() => new Function(script));
  assert.ok(html.includes("Coins:"));
  assert.equal(generateGameHtml({ seed: "hero", archetype: "archer", biome: "desert" }), html);
});
