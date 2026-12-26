#!/usr/bin/env node
// SF-8 CLI: forge characters, tilesets, maps and playable games from a seed.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  ARCHETYPES, BIOMES, PALETTE_NAMES, generateCharacter, generateTileset, generateMap,
  atlasJSON, sheetRgba, tilesetRgba, sheetSvg, mapAscii,
} from "../src/forge.js";
import { encodePng } from "../src/png.js";
import { generateGameHtml } from "../src/game.js";
import { serve } from "../src/server.js";
import { serveMcp } from "../src/mcp.js";

const HELP = `SF-8 — procedural 2D game asset forge (deterministic, zero dependencies)

Usage:
  sf8 character [--seed S] [--archetype A] [--palette P] [--out DIR]
  sf8 tileset   [--seed S] [--biome B] [--out DIR]
  sf8 map       [--seed S] [--biome B] [--width N] [--height N]
  sf8 game      [--seed S] [--archetype A] [--biome B] [--out FILE]
  sf8 demo      [--seed S] [--archetype A] [--biome B] [--out DIR]
  sf8 options
  sf8 serve     [--port N]     local studio on 127.0.0.1
  sf8 mcp                      MCP stdio server for AI agents

Archetypes: ${ARCHETYPES.join(", ")}
Biomes:     ${BIOMES.join(", ")}
Palettes:   ${PALETTE_NAMES.join(", ")}
Same seed + options always produce the same assets.`;

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) opts[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
  }
  return opts;
}

async function writeOut(dir, name, content) {
  await mkdir(dir, { recursive: true });
  const path = join(dir, name);
  await writeFile(path, content);
  console.log(`wrote ${path}`);
  return path;
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const o = parseArgs(rest);
  const seed = o.seed || "hero";
  const archetype = o.archetype || "knight";
  const biome = o.biome || "forest";
  const palette = o.palette || null;

  switch (command) {
    case "options":
      console.log(JSON.stringify({ archetypes: ARCHETYPES, biomes: BIOMES, palettes: PALETTE_NAMES }, null, 2));
      break;
    case "character": {
      const c = generateCharacter({ seed, archetype, palette });
      const dir = o.out || "sf8-out";
      await writeOut(dir, "sheet.png", encodePng(sheetRgba(c, 4)));
      await writeOut(dir, "sheet.svg", sheetSvg(c));
      await writeOut(dir, "atlas.json", JSON.stringify(atlasJSON(c, 4), null, 2) + "\n");
      await writeOut(dir, "character.json", JSON.stringify(c, null, 2) + "\n");
      console.log(`${c.archetype} (${c.palette}) seed=${c.seed}: idle ${c.frames.idle.length}, walk ${c.frames.walk.length}, attack ${c.frames.attack.length} frames`);
      break;
    }
    case "tileset": {
      const t = generateTileset({ seed, biome });
      const dir = o.out || "sf8-out";
      await writeOut(dir, "tileset.png", encodePng(tilesetRgba(t, 2)));
      await writeOut(dir, "tileset.json", JSON.stringify(t, null, 2) + "\n");
      console.log(`${t.biome} tileset seed=${t.seed}: ${t.tiles.map((x) => x.name).join(", ")}`);
      break;
    }
    case "map": {
      const m = generateMap({ seed, biome, width: Number(o.width) || 24, height: Number(o.height) || 18 });
      console.log(mapAscii(m));
      console.log(`seed=${m.seed} biome=${m.biome} ${m.width}x${m.height} spawn=(${m.spawn.x},${m.spawn.y}) exit=(${m.exit.x},${m.exit.y}) reachable=${m.reachable}${m.carved ? " (path carved)" : ""}`);
      console.log(Object.entries(m.counts).map(([k, v]) => `${k}:${v}`).join(" "));
      break;
    }
    case "game": {
      const html = generateGameHtml({ seed, archetype, biome, palette });
      const file = o.out || "game.html";
      await writeFile(file, html);
      console.log(`wrote ${file} (${html.length} bytes) — open it in a browser to play`);
      break;
    }
    case "demo": {
      const dir = o.out || "sf8-out";
      const c = generateCharacter({ seed, archetype, palette });
      const t = generateTileset({ seed, biome });
      const m = generateMap({ seed, biome });
      await writeOut(dir, "sheet.png", encodePng(sheetRgba(c, 4)));
      await writeOut(dir, "sheet.svg", sheetSvg(c));
      await writeOut(dir, "atlas.json", JSON.stringify(atlasJSON(c, 4), null, 2) + "\n");
      await writeOut(dir, "tileset.png", encodePng(tilesetRgba(t, 2)));
      await writeOut(dir, "map.json", JSON.stringify(m, null, 2) + "\n");
      await writeOut(dir, "game.html", generateGameHtml({ seed, archetype, biome, palette }));
      console.log(mapAscii(m));
      console.log(`demo ready in ${dir}/ — open game.html to play`);
      break;
    }
    case "serve":
      serve(Number(o.port) || 4178);
      break;
    case "mcp":
      serveMcp();
      break;
    case undefined:
    case "help":
    case "--help":
      console.log(HELP);
      break;
    default:
      console.error(`unknown command: ${command}\n\n${HELP}`);
      process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`error: ${err.message || err}`);
  process.exitCode = 1;
});
