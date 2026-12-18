#!/usr/bin/env node
// analyze.mjs — read the journal and surface patterns:
//   - how often you're doing this, and whether you're attempting your own
//     solution first more often over time
//   - which struggle patterns recur (overcomplicating, bottom-up, etc.)
//   - whether starting confidence is trending up (a proxy for the muscle
//     actually building)
//
// Usage:
//   node scripts/analyze.mjs
//   node scripts/analyze.mjs --file <path>

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PATTERN_LABELS } from "./render.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_JSONL = path.resolve(__dirname, "../journal/entries.jsonl");

function parseArgs(argv) {
  const out = { file: DEFAULT_JSONL };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--file") out.file = path.resolve(argv[++i]);
  }
  return out;
}

function bar(n, max, width = 24) {
  if (max === 0) return "";
  return "█".repeat(Math.max(0, Math.round((n / max) * width)));
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(args.file)) {
    console.log("No journal yet — nothing to analyze. That's fine; it starts when it starts.");
    return;
  }
  const entries = fs
    .readFileSync(args.file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l))
    .filter((e) => e.ts);

  if (entries.length === 0) {
    console.log("No entries yet.");
    return;
  }

  const sorted = [...entries].sort((a, b) => (a.ts < b.ts ? -1 : 1));
  const first = new Date(sorted[0].ts);
  const last = new Date(sorted[sorted.length - 1].ts);
  const spanDays = Math.max(1, Math.round((last - first) / 86400000));

  console.log("");
  console.log("╭───────────────────────────────────────────────╮");
  console.log("│  Think-First — patterns & progress             │");
  console.log("╰───────────────────────────────────────────────╯");
  console.log("");
  console.log(`Rounds:         ${entries.length}`);
  console.log(`Span:           ${first.toISOString().slice(0, 10)} → ${last.toISOString().slice(0, 10)} (${spanDays} days)`);
  console.log("");

  // --- Own-attempt rate, overall and trend ---
  const attemptedCount = sorted.filter((e) => e.attempted).length;
  console.log(`Attempted own solution first: ${attemptedCount}/${entries.length} (${Math.round((attemptedCount / entries.length) * 100)}%)`);
  if (sorted.length >= 6) {
    const third = Math.floor(sorted.length / 3);
    const early = sorted.slice(0, third);
    const recent = sorted.slice(-third);
    const rate = (arr) => arr.filter((e) => e.attempted).length / arr.length;
    const eR = rate(early);
    const rR = rate(recent);
    const dir = rR > eR ? "more often" : rR < eR ? "less often" : "about the same rate";
    console.log(`  Trend: you're attempting it yourself ${dir} than when you started (${Math.round(eR * 100)}% → ${Math.round(rR * 100)}%).`);
  }
  console.log("");

  // --- Recurring patterns ---
  const patternCounts = new Map();
  for (const e of entries) {
    for (const p of e.patterns || []) {
      patternCounts.set(p, (patternCounts.get(p) || 0) + 1);
    }
  }
  if (patternCounts.size) {
    const top = [...patternCounts.entries()].sort((a, b) => b[1] - a[1]);
    const maxP = top[0][1];
    console.log("Patterns that keep showing up:");
    for (const [p, n] of top) {
      console.log(`  ${(PATTERN_LABELS[p] || p).padEnd(42)} ${String(n).padStart(2)} ${bar(n, maxP)}`);
    }
    console.log("");
  }

  // --- Confidence ---
  const withBoth = entries.filter((e) => e.confidence_before != null && e.confidence_after != null);
  if (withBoth.length) {
    const avgBefore = withBoth.reduce((a, e) => a + e.confidence_before, 0) / withBoth.length;
    const avgAfter = withBoth.reduce((a, e) => a + e.confidence_after, 0) / withBoth.length;
    console.log("Confidence in your own solution:");
    console.log(`  Avg:            ${avgBefore.toFixed(1)} before → ${avgAfter.toFixed(1)} after seeing the compare`);
    if (withBoth.length >= 6) {
      const third = Math.floor(withBoth.length / 3);
      const early = withBoth.slice(0, third);
      const recent = withBoth.slice(-third);
      const meanBefore = (arr) => arr.reduce((a, e) => a + e.confidence_before, 0) / arr.length;
      const eB = meanBefore(early);
      const rB = meanBefore(recent);
      const dir = rB > eB ? "higher" : rB < eB ? "lower" : "about the same";
      console.log(`  Trend:          your *starting* confidence is now ${dir} than when you began (${eB.toFixed(1)} → ${rB.toFixed(1)}).`);
      if (rB > eB) console.log("                  That's the muscle building — your own first pass is landing closer more often.");
    }
    console.log("");
  }

  console.log("This isn't a scorecard. Declined attempts and rough guesses are both data —");
  console.log("read it for what's shifting, not for a grade.");
  console.log("");
}

main();
