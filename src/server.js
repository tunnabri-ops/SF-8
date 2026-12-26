// Local studio server. Binds 127.0.0.1 only; no auth, no external calls.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { ARCHETYPES, BIOMES, PALETTE_NAMES, forgeWorld, atlasJSON, sheetSvg, mapAscii } from "./forge.js";
import { generateGameHtml } from "./game.js";

const publicDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public");

function send(res, status, body, type = "application/json") {
  res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
  res.end(body);
}

export function createStudioServer() {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://127.0.0.1");
      const q = Object.fromEntries(url.searchParams);
      if (url.pathname === "/" || url.pathname === "/index.html") {
        return send(res, 200, await readFile(join(publicDir, "index.html"), "utf8"), "text/html; charset=utf-8");
      }
      if (url.pathname === "/api/options") {
        return send(res, 200, JSON.stringify({ archetypes: ARCHETYPES, biomes: BIOMES, palettes: PALETTE_NAMES }));
      }
      if (url.pathname === "/api/forge") {
        const world = forgeWorld({ seed: q.seed || "hero", archetype: q.archetype || "knight", biome: q.biome || "forest", palette: q.palette || null });
        return send(res, 200, JSON.stringify({ ...world, atlas: atlasJSON(world.character), ascii: mapAscii(world.map) }));
      }
      if (url.pathname === "/api/sheet.svg") {
        const world = forgeWorld({ seed: q.seed || "hero", archetype: q.archetype || "knight", biome: q.biome || "forest", palette: q.palette || null });
        return send(res, 200, sheetSvg(world.character), "image/svg+xml");
      }
      if (url.pathname === "/api/game.html") {
        return send(res, 200, generateGameHtml({ seed: q.seed || "hero", archetype: q.archetype || "knight", biome: q.biome || "forest", palette: q.palette || null }), "text/html; charset=utf-8");
      }
      return send(res, 404, JSON.stringify({ error: "not found" }));
    } catch (err) {
      return send(res, 400, JSON.stringify({ error: String(err.message || err) }));
    }
  });
}

export function serve(port = 4178) {
  const server = createStudioServer();
  server.listen(port, "127.0.0.1", () => {
    console.log(`SF-8 studio: http://127.0.0.1:${port}/`);
  });
  return server;
}
