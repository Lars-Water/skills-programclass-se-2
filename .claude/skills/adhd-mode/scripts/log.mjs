#!/usr/bin/env node
// Append one adhd-mode review entry (JSON on stdin) to journal/entries.jsonl.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(here, "../journal/entries.jsonl");

const chunks = [];
for await (const c of process.stdin) chunks.push(c);
const input = Buffer.concat(chunks).toString("utf8").trim();
if (!input) {
  console.error("No JSON on stdin.");
  process.exit(1);
}

let raw;
try {
  raw = JSON.parse(input);
} catch (err) {
  console.error("Could not parse JSON:", err.message);
  process.exit(1);
}

const s = (v) => String(v ?? "").trim();
const n = (v) => {
  const x = Number(v);
  return Number.isFinite(x) ? Math.max(1, Math.min(5, Math.round(x))) : null;
};

const entry = {
  ts: raw.ts || new Date().toISOString(),
  start_help: raw.start_help != null ? n(raw.start_help) : null,
  length: s(raw.length),
  confusing: s(raw.confusing),
  pushback: s(raw.pushback),
  finished: s(raw.finished),
  change: s(raw.change),
  task: s(raw.task),
  energy: s(raw.energy),
};

fs.mkdirSync(path.dirname(file), { recursive: true });
fs.appendFileSync(file, JSON.stringify(entry) + "\n", "utf8");
console.log(`Logged review at ${entry.ts}. Journal: ${file}`);
