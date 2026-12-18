#!/usr/bin/env node
// log.mjs — append one think-first round to the journal.
//
// The agent gathers the fields conversationally, then pipes a JSON object
// to this script on stdin. Missing fields are fine — log what you have.
//
// Usage:
//   echo '{"problem":"...","why":"...","goal":"...","attempted":true,
//          "user_solution":"...","agent_solution":"...","differences":"...",
//          "confidence_before":4,"confidence_after":7,
//          "patterns":["bottom_up","stuck_alone"],
//          "reflection":"...","notes":"..."}' \
//     | node scripts/log.mjs
//
// Flags:
//   --file <path>   Override journal path (used by --demo / tests).
//
// Writes an append-only JSONL line (the source of truth) AND re-renders a
// human-readable markdown log next to it, so you can just *read* your journey.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderMarkdown } from "./render.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_JSONL = path.resolve(__dirname, "../journal/entries.jsonl");

function parseArgs(argv) {
  const out = { file: DEFAULT_JSONL };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--file") out.file = path.resolve(argv[++i]);
  }
  return out;
}

async function readStdin() {
  if (process.stdin.isTTY) return "";
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8").trim();
}

const VALID_PATTERNS = [
  "overcomplicated",
  "bottom_up",
  "wrong_focus",
  "skipped_attempt",
  "stuck_alone",
  "unclear_goal",
];

function coerce(raw) {
  const e = {};
  e.ts = raw.ts || new Date().toISOString();
  e.problem = String(raw.problem || "").trim();
  e.why = String(raw.why || "").trim();
  e.goal = String(raw.goal || "").trim();
  e.attempted = Boolean(raw.attempted);
  e.user_solution = String(raw.user_solution || "").trim();
  e.agent_solution = String(raw.agent_solution || "").trim();
  e.differences = String(raw.differences || "").trim();
  const clamp = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(10, Math.round(n))) : null;
  };
  e.confidence_before = raw.confidence_before != null ? clamp(raw.confidence_before) : null;
  e.confidence_after = raw.confidence_after != null ? clamp(raw.confidence_after) : null;
  const patterns = Array.isArray(raw.patterns) ? raw.patterns : [];
  e.patterns = patterns
    .map((p) => String(p).trim().toLowerCase())
    .map((p) => (VALID_PATTERNS.includes(p) ? p : "other"));
  e.reflection = String(raw.reflection || "").trim();
  e.notes = String(raw.notes || "").trim();
  return e;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const input = await readStdin();
  if (!input) {
    console.error("No JSON on stdin. Pipe an entry object in. See header of log.mjs.");
    process.exit(1);
  }
  let raw;
  try {
    raw = JSON.parse(input);
  } catch (err) {
    console.error("Could not parse JSON:", err.message);
    process.exit(1);
  }

  const entry = coerce(raw);
  fs.mkdirSync(path.dirname(args.file), { recursive: true });
  fs.appendFileSync(args.file, JSON.stringify(entry) + "\n", "utf8");

  // Re-render the readable log alongside the jsonl.
  const mdPath = args.file.replace(/\.jsonl$/, ".md").replace(/entries\.md$/, "think-first-log.md");
  const all = fs
    .readFileSync(args.file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
  fs.writeFileSync(mdPath, renderMarkdown(all), "utf8");

  const conf =
    entry.confidence_before != null && entry.confidence_after != null
      ? ` (confidence ${entry.confidence_before}→${entry.confidence_after})`
      : "";
  console.log(`Logged round at ${entry.ts}${conf}.`);
  console.log(`Journal: ${args.file}`);
  console.log(`Readable: ${mdPath}`);
}

main();
