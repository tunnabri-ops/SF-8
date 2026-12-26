# SF-8 skill — forge 2D game assets from a seed

Use this when a user asks for a 2D game character, sprite sheet, tileset,
tile map, or a small playable browser game, and there is no image-generation
tool available (or reproducibility matters more than painterly detail).

## How

SF-8 is deterministic and zero-dependency (Node.js 18+). Same seed and
options always produce the same assets, so quote the seed when you share
results — anyone can regenerate them byte-for-byte.

```bash
# Full kit: sheet.png/svg, atlas.json, tileset.png, map.json, game.html
node bin/sf8.js demo --seed <seed> --archetype <knight|mage|archer|robot|slime> \
  --biome <forest|desert|snow|dungeon> --out <dir>

node bin/sf8.js character --seed <seed> --archetype knight --palette azure --out <dir>
node bin/sf8.js map --seed <seed> --biome forest        # ASCII preview + reachability
node bin/sf8.js game --seed <seed> --out game.html      # playable single file
node bin/sf8.js options                                  # archetypes / biomes / palettes
```

Or, over MCP (`node bin/sf8.js mcp`), call `forge_character`, `forge_map`,
`forge_tileset`, or `forge_game`. Tools only return data; write files
yourself if the user wants them on disk.

## Notes for agents

- Pick a meaningful seed (the character or world name) so results are
  stable across regenerations.
- Sprites are 16×16 pixel rows (`.` = transparent, other letters are
  palette keys). You can hand-edit a frame in `character.json` and
  re-render it with `rowsToSvg` / `rowsToRgba` from `src/forge.js`.
- Map exits are guaranteed reachable; if a map looks too flooded or
  dense, change the seed rather than editing cells by hand.
- Be honest about the ceiling: procedural 16×16 pixel art and one game
  template. For detailed or painterly art, say so and suggest an image
  tool instead.
