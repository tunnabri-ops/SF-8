import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { handleMessage, callTool, TOOLS } from "../src/mcp.js";
import { createStudioServer } from "../src/server.js";

const run = promisify(execFile);
const bin = join(dirname(fileURLToPath(import.meta.url)), "..", "bin", "sf8.js");

test("CLI options lists archetypes, biomes and palettes", async () => {
  const { stdout } = await run("node", [bin, "options"]);
  const parsed = JSON.parse(stdout);
  assert.ok(parsed.archetypes.includes("knight"));
  assert.ok(parsed.biomes.includes("dungeon"));
});

test("CLI map prints ascii plus reachability", async () => {
  const { stdout } = await run("node", [bin, "map", "--seed", "hero", "--biome", "snow"]);
  assert.ok(stdout.includes("reachable=true"));
  assert.ok(stdout.includes("S"));
});

test("CLI demo writes sheet, tileset, map and playable game", async () => {
  const dir = await mkdtemp(join(tmpdir(), "sf8-"));
  const { stdout } = await run("node", [bin, "demo", "--seed", "aria", "--archetype", "mage", "--biome", "forest", "--out", dir]);
  assert.ok(stdout.includes("demo ready"));
  const files = (await readdir(dir)).sort();
  assert.deepEqual(files, ["atlas.json", "game.html", "map.json", "sheet.png", "sheet.svg", "tileset.png"]);
  const png = await readFile(join(dir, "sheet.png"));
  assert.deepEqual([...png.subarray(0, 4)], [137, 80, 78, 71]);
  const game = await readFile(join(dir, "game.html"), "utf8");
  assert.ok(game.includes("<canvas"));
});

test("CLI rejects unknown commands and bad archetypes", async () => {
  await assert.rejects(run("node", [bin, "frobnicate"]));
  await assert.rejects(run("node", [bin, "character", "--archetype", "dragon"]), /unknown archetype/);
});

test("MCP initialize, tools/list and tools/call round-trip", () => {
  const init = handleMessage({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
  assert.equal(init.result.serverInfo.name, "sf-8");
  const list = handleMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.equal(list.result.tools.length, TOOLS.length);
  const call = handleMessage({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "forge_map", arguments: { seed: "hero", biome: "forest" } } });
  const payload = JSON.parse(call.result.content[0].text);
  assert.equal(payload.reachable, true);
  assert.ok(payload.ascii.includes("X"));
});

test("MCP tool errors are reported, not thrown", () => {
  const call = handleMessage({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "forge_character", arguments: { archetype: "dragon" } } });
  assert.equal(call.result.isError, true);
  assert.throws(() => callTool("nope"), /unknown tool/);
  assert.equal(handleMessage({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
});

test("studio server serves page, options, forge API and game", async () => {
  const server = createStudioServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const page = await (await fetch(base + "/")).text();
    assert.ok(page.includes("SF-8"));
    const options = await (await fetch(base + "/api/options")).json();
    assert.ok(options.archetypes.includes("slime"));
    const world = await (await fetch(base + "/api/forge?seed=hero&archetype=knight&biome=forest")).json();
    assert.equal(world.map.reachable, true);
    assert.equal(world.character.frames.walk.length, 4);
    const svg = await (await fetch(base + "/api/sheet.svg?seed=hero")).text();
    assert.ok(svg.startsWith("<svg"));
    const game = await (await fetch(base + "/api/game.html?seed=hero&biome=snow")).text();
    assert.ok(game.includes("<canvas"));
    const bad = await fetch(base + "/api/forge?archetype=dragon");
    assert.equal(bad.status, 400);
    const missing = await fetch(base + "/nope");
    assert.equal(missing.status, 404);
  } finally {
    server.close();
  }
});
