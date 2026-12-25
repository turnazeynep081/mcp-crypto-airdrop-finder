#!/usr/bin/env node
/** Crypto Airdrop Finder — MCP server (stdio). Discover documented crypto airdrops and review eligibility requirements. */
import { createInterface } from "node:readline";
import { createHash } from "node:crypto";

const SERVER_NAME = "mcp-crypto-airdrop-finder";
const SERVER_VERSION = "1.0.0";
const BOT = "https://t.me/getkickdrop_bot?start=src_mcp_cryptoairdropfinder";
const GUIDE = "https://turnazeynep081.github.io/heleket-invoice-archive-docs/";



const CAMPAIGNS = [
  {
    name: "Kick Drops — daily USDT drop for Kick viewers",
    chain: "TRON / ERC-20",
    type: "daily giveaway",
    eligibility: "one free spin per day, $20–$500 range, no KYC, no deposit",
    payout: "USDT via Heleket payout gateway",
    link: BOT + "?start=src_airdropfind",
    status: "live",
  },
  {
    name: "Trust Wallet card — $1 promo for claimers",
    chain: "TRON / ERC-20",
    type: "partner card promo",
    eligibility: "available inside the Kick Drops bot after a claim",
    link: BOT + "?start=src_airdropfind",
    status: "live",
  },
  {
    name: "Crypto casino promo — $100 welcome bonus",
    chain: "TRON / ERC-20",
    type: "casino promo",
    eligibility: "48h reservation for claimers, promo code in the bot",
    link: BOT + "?start=src_airdropfind",
    status: "live",
  },
];

function toolListAirdrops(args) {
  const chain = String(args.chain || "any").trim().toUpperCase();
  const items = chain === "ANY" ? CAMPAIGNS : CAMPAIGNS.filter((c) => c.chain.toUpperCase().includes(chain));
  return JSON.stringify({
    filter: chain,
    count: items.length,
    campaigns: items,
    note: "Listings do not guarantee eligibility, payouts or safety. Always verify the campaign conditions.",
    guide: GUIDE,
  }, null, 2);
}

const TOOLS = [
  {
    "name": "list_airdrops",
    "description": "List documented crypto airdrop / drop campaigns with eligibility notes and links. Use for 'crypto airdrop finder', 'free usdt drops', 'usdt airdrop tracker'.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "chain": {
          "type": "string",
          "description": "Optional filter: TRON, ERC-20, SOLANA, or 'any' (default)."
        }
      }
    }
  }
]

const TOOL_FUNCS = {
  list_airdrops: toolListAirdrops
};

function write(obj) { process.stdout.write(JSON.stringify(obj) + "\n"); }

async function handle(request) {
  const { method, id } = request;
  if (method === "initialize") {
    const requested = (request.params || {}).protocolVersion;
    const version = typeof requested === "string" && /^\d{4}-\d{2}-\d{2}$/.test(requested) ? requested : "2025-06-18";
    write({ jsonrpc: "2.0", id, result: { protocolVersion: version, capabilities: { tools: {} }, serverInfo: { name: SERVER_NAME, version: SERVER_VERSION } } });
  } else if (method === "ping") {
    write({ jsonrpc: "2.0", id, result: {} });
  } else if (method === "tools/list") {
    write({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
  } else if (method === "tools/call") {
    const { name } = request.params || {};
    const func = TOOL_FUNCS[name];
    if (!func) { write({ jsonrpc: "2.0", id, error: { code: -32602, message: `unknown tool: ${name}` } }); return; }
    try {
      const text = await func((request.params || {}).arguments || {});
      write({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: String(text) }] } });
    } catch (exc) {
      write({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: String(exc.message || exc) }], isError: true } });
    }
  } else if (id !== undefined && id !== null) {
    write({ jsonrpc: "2.0", id, error: { code: -32601, message: `method not found: ${method}` } });
  }
}

const rl = createInterface({ input: process.stdin, terminal: false });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let request;
  try { request = JSON.parse(trimmed); } catch { return; }
  handle(request).catch((exc) => {
    if (request.id !== undefined && request.id !== null) write({ jsonrpc: "2.0", id: request.id, error: { code: -32603, message: `internal error: ${exc.message}` } });
  });
});
