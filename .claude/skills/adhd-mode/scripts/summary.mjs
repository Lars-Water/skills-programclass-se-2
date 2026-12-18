#!/usr/bin/env node
// Summarise journal/entries.jsonl: averages, recent trend, repeated change requests.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(here, "../journal/entries.jsonl");

if (!fs.existsSync(file)) {
  console.log("No journal yet. Log a review first.");
  process.exit(0);
}

const entries = fs
  .readFileSync(file, "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l));

const avg = (xs) => {
  const v = xs.filter((x) => x != null);
  return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(2) : "n/a";
};
const count = (key, list) =>
  list.reduce((m, e) => (e[key] ? ((m[e[key]] = (m[e[key]] || 0) + 1), m) : m), {});

const recent = entries.slice(-5);
const previous = entries.slice(-10, -5);

console.log(`Entries: ${entries.length}`);
console.log(`Start-help avg (all): ${avg(entries.map((e) => e.start_help))}`);
console.log(`Start-help avg (last 5): ${avg(recent.map((e) => e.start_help))}`);
if (previous.length) console.log(`Start-help avg (previous 5): ${avg(previous.map((e) => e.start_help))}`);
console.log("Length:", count("length", entries));
console.log("Pushback:", count("pushback", entries));
console.log("Finished:", count("finished", entries));
console.log("Energy:", count("energy", entries));
console.log("\nChange requests (newest last):");
for (const e of entries.filter((x) => x.change)) console.log(`- ${e.ts.slice(0, 10)}: ${e.change}`);
console.log("\nConfusing / jargon reports:");
for (const e of entries.filter((x) => x.confusing)) console.log(`- ${e.ts.slice(0, 10)}: ${e.confusing}`);
