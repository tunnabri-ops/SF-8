// MCP stdio server: lets an AI agent forge assets without a browser.
// Read/generate only — tools return data, they never write files.
import { ARCHETYPES, BIOMES, PALETTE_NAMES, generateCharacter, generateMap, generateTileset, mapAscii, atlasJSON } from "./forge.js";
import { generateGameHtml } from "./game.js";

export const TOOLS = [
  { name: "forge_character", description: "Generate a deterministic 16x16 character with idle/walk/attack frames (pixel rows + palette + atlas).", inputSchema: { type: "object", properties: { seed: { type: "string" }, archetype: { type: "string", enum: ARCHETYPES }, palette: { type: "string", enum: PALETTE_NAMES } } } },
  { name: "forge_map", description: "Generate a tile map (cells, spawn, exit, reachability) plus an ASCII preview.", inputSchema: { type: "object", properties: { seed: { type: "string" }, biome: { type: "string", enum: BIOMES }, width: { type: "number" }, height: { type: "number" } } } },
  { name: "forge_tileset", description: "Generate the 8-tile biome tileset as pixel rows with colours.", inputSchema: { type: "object", properties: { seed: { type: "string" }, biome: { type: "string", enum: BIOMES } } } },
  { name: "forge_game", description: "Generate a complete playable single-file HTML game (coins, slimes, exit flag) from a seed.", inputSchema: { type: "object", properties: { seed: { type: "string" }, archetype: { type: "string", enum: ARCHETYPES }, biome: { type: "string", enum: BIOMES } } } },
];

export function callTool(name, args = {}) {
  switch (name) {
    case "forge_character": {
      const c = generateCharacter(args);
      return { ...c, atlas: atlasJSON(c) };
    }
    case "forge_map": {
      const m = generateMap(args);
      return { ...m, ascii: mapAscii(m) };
    }
    case "forge_tileset": return generateTileset(args);
    case "forge_game": return { html: generateGameHtml(args) };
    default: throw new Error(`unknown tool: ${name}`);
  }
}

export function handleMessage(msg) {
  if (!msg || typeof msg !== "object") return null;
  const { id, method, params } = msg;
  if (method === "initialize") {
    return { jsonrpc: "2.0", id, result: { protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "sf-8", version: "1.0.0" } } };
  }
  if (method === "notifications/initialized") return null;
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  if (method === "tools/call") {
    try {
      const result = callTool(params?.name, params?.arguments || {});
      return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(result) }] } };
    } catch (err) {
      return { jsonrpc: "2.0", id, result: { isError: true, content: [{ type: "text", text: String(err.message || err) }] } };
    }
  }
  if (id === undefined) return null;
  return { jsonrpc: "2.0", id, error: { code: -32601, message: `method not found: ${method}` } };
}

export function serveMcp(input = process.stdin, output = process.stdout) {
  let buffer = "";
  input.setEncoding("utf8");
  input.on("data", (chunk) => {
    buffer += chunk;
    let idx;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (!line) continue;
      let reply = null;
      try { reply = handleMessage(JSON.parse(line)); }
      catch { reply = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }; }
      if (reply) output.write(JSON.stringify(reply) + "\n");
    }
  });
}
