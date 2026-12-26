# SF-8

**Procedural 2D game asset forge.** Type a seed, get a complete little game
kit: an animated 16×16 character, a biome tileset, a tile map whose exit is
guaranteed reachable, and a playable single-file HTML game built from all
three. Deterministic — the same seed always forges the same assets — and
zero-dependency: no install step, no API key, no image model, no network.

Inspired by [0x0funky/agent-sprite-forge](https://github.com/0x0funky/agent-sprite-forge),
which showed how much people want agents to turn a request into 2D game art.
SF-8 takes the opposite route to the same idea: instead of generating art
with a model, it *forges* it procedurally from a seed, so results are
instant, reproducible, diffable in git, and safe to regenerate in CI.

## Quick start

Requires Node.js 18 or newer. There is nothing to install.

```bash
git clone https://github.com/tunnabri-ops/SF-8.git
cd SF-8

# Everything at once: sheet.png/svg, atlas.json, tileset.png, map.json, game.html
node bin/sf8.js demo --seed aria --archetype mage --biome dungeon --out out
# then open out/game.html in a browser and play it

# Or run the local studio
node bin/sf8.js serve            # http://127.0.0.1:4178/
```

## What it forges

| Asset | Details |
|---|---|
| Character | 5 archetypes (knight, mage, archer, robot, slime), 8 palettes, 9 frames: idle ×2, walk ×4, attack ×3. Exported as PNG sprite sheet, SVG sheet, texture-atlas JSON, and raw pixel-row JSON. |
| Tileset | 8 tiles per biome (ground, detail, water, tree, rock, path, wall, flower) across 4 biomes (forest, desert, snow, dungeon), PNG + JSON, with solid/walkable flags. |
| Map | Value-noise tile map (8×8 to 64×64, default 24×18), walled border, spawn and exit, flood-fill reachability check — if noise walls the exit off, a path is carved and the result says so. ASCII preview included. |
| Game | One self-contained HTML file: move with WASD/arrows or touch swipe, collect every coin, avoid patrolling slimes (3 hearts), reach the flag. No external assets; the map, tiles and sprite frames are embedded. |

## CLI

```bash
node bin/sf8.js character --seed hero --archetype knight --palette azure --out out
node bin/sf8.js tileset   --seed hero --biome snow --out out
node bin/sf8.js map       --seed hero --biome forest --width 32 --height 24
node bin/sf8.js game      --seed hero --archetype archer --biome desert --out game.html
node bin/sf8.js options   # list archetypes, biomes, palettes
node bin/sf8.js serve     # local studio on 127.0.0.1:4178
node bin/sf8.js mcp       # MCP stdio server for AI agents
```

## Use it from code

```js
import { generateCharacter, generateMap, sheetRgba, atlasJSON } from "./src/forge.js";
import { encodePng } from "./src/png.js";
import { generateGameHtml } from "./src/game.js";

const hero = generateCharacter({ seed: "aria", archetype: "mage" });
const png = encodePng(sheetRgba(hero, 4));       // Buffer, ready to write
const atlas = atlasJSON(hero, 4);                 // frame rects + animations
const map = generateMap({ seed: "aria", biome: "forest" });
console.log(map.reachable);                       // always true
const html = generateGameHtml({ seed: "aria", archetype: "mage", biome: "forest" });
```

Pixel data is plain text: each frame is 16 strings of 16 characters, one
character per palette key (`.` is transparent). That makes sprites easy to
inspect, hand-edit, and review in a pull request.

## Use it from an AI agent

`node bin/sf8.js mcp` starts an MCP stdio server with four generate-only
tools — `forge_character`, `forge_map`, `forge_tileset`, `forge_game` — so
an agent can produce assets and even a whole playable game without a
browser or an image API. `SKILL.md` in this repo describes the same
workflow for skill-based agents.

## Studio

`node bin/sf8.js serve` opens a local studio (127.0.0.1 only) with seed /
archetype / biome / palette controls, the sprite sheet, an animated
preview, the rendered map with its ASCII form, and one-click play/download
of the generated game.

## Honest limits

- This is procedural pixel art, not model-generated art. Characters are
  charming 16×16 sprites with real animation frames, but they will not
  match a hand-drawn or AI-painted asset for detail.
- One character size (16×16), one camera (top-down), one game template
  (collect coins, avoid slimes, reach the flag). Seeds, archetypes,
  palettes and biomes vary the result; the structure is fixed.
- Maps guarantee a reachable exit, not a *fun* layout. Noise can produce
  large lakes or dense tree clusters; try another seed if a map looks off.
- The studio and MCP server are local tools. The studio binds 127.0.0.1
  and has no authentication — do not expose it to a network.

## Tests

```bash
node --test   # 22 tests: determinism, frames, reachability, PNG/CRC,
              # atlas alignment, game generation, CLI, MCP, studio API
```

## License

MIT. See [LICENSE](LICENSE).
