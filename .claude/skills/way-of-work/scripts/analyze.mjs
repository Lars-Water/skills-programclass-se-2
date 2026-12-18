#!/usr/bin/env node
// analyze.mjs — "what's actually working for me?"
//
// The point of this whole skill is evidence, not vibes. This reads the run log
// and tells you which steps you actually do, which ones you quietly skip, what
// friction you kept reporting, and how your experiments turned out.
//
// Usage:
//   node scripts/analyze.mjs
//   node scripts/analyze.mjs --dir <path>

import { PHASES, parseDirArg, loadState, loadHistory, allSteps } from "./state.mjs";

const dir = parseDirArg(process.argv.slice(2));
const state = loadState(dir);
const events = loadHistory(dir);

if (!events.length) {
  console.log("Nothing logged yet — nothing to analyze. That's fine; it starts when it starts.");
  process.exit(0);
}

const runs = events.filter((e) => e.type === "run");
const revisions = events.filter((e) => e.type === "revise");
const verdicts = events.filter((e) => e.type === "experiment_verdict");
const checkins = events.filter((e) => e.type === "checkin");

function bar(n, max, width = 20) {
  if (!max) return "";
  return "█".repeat(Math.max(0, Math.round((n / max) * width)));
}

console.log("");
console.log("╭──────────────────────────────────────────────────╮");
console.log("│  Way of work — what's actually sticking           │");
console.log("╰──────────────────────────────────────────────────╯");
console.log("");
console.log(`Version:     v${state.version} (${state.status})`);
console.log(`Runs logged: ${runs.length}`);
console.log(`Revisions:   ${revisions.length}   Experiments closed: ${verdicts.length}   Check-ins: ${checkins.length}`);

if (runs.length) {
  const first = runs[0].ts.slice(0, 10);
  const last = runs[runs.length - 1].ts.slice(0, 10);
  console.log(`Span:        ${first} → ${last}`);
}
console.log("");

// --- Per-step adherence: the signal that decides what gets cut ---
if (runs.length) {
  console.log("Which steps you actually do:");
  console.log("");
  const rows = [];
  for (const ph of PHASES) {
    for (const s of state.steps[ph] || []) {
      const did = runs.filter((r) => (r.followed || []).some((f) => f === s.id || f === s.text)).length;
      const skip = runs.filter((r) => (r.skipped || []).some((f) => f === s.id || f === s.text)).length;
      const seen = did + skip;
      rows.push({ ...s, phase: ph, did, skip, seen, rate: seen ? did / seen : null });
    }
  }
  const label = (r) => `[${r.id}] ${r.text}`.slice(0, 46).padEnd(46);
  for (const r of rows) {
    if (r.rate === null) {
      console.log(`  ${label(r)}  no data yet`);
      continue;
    }
    const pct = Math.round(r.rate * 100);
    console.log(`  ${label(r)}  ${String(pct).padStart(3)}%  ${bar(r.did, r.seen)}`);
  }
  console.log("");

  const dead = rows.filter((r) => r.seen >= 3 && r.rate < 0.5);
  if (dead.length) {
    console.log("  ⚠ Skipped more often than not — these are candidates to CUT, not to try harder at:");
    for (const r of dead) console.log(`      [${r.id}] ${r.text}`);
    console.log("");
  }
  const solid = rows.filter((r) => r.seen >= 3 && r.rate >= 0.8);
  if (solid.length) {
    console.log("  ✓ These have earned their place:");
    for (const r of solid) console.log(`      [${r.id}] ${r.text}`);
    console.log("");
  }
}

// --- Friction: the user's own words about why it's annoying ---
const friction = runs.map((r) => r.friction).filter(Boolean);
if (friction.length) {
  console.log("Friction you reported (in your words):");
  for (const f of friction.slice(-8)) console.log(`  · ${f}`);
  console.log("");
}

// --- Experiment track record ---
if (verdicts.length) {
  const tally = verdicts.reduce((m, v) => ({ ...m, [v.verdict]: (m[v.verdict] || 0) + 1 }), {});
  console.log("Experiments:");
  for (const v of verdicts) console.log(`  ${v.verdict.toUpperCase().padEnd(7)} ${v.change}${v.why ? ` — ${v.why}` : ""}`);
  console.log(`  (${Object.entries(tally).map(([k, n]) => `${n} ${k}`).join(", ")})`);
  console.log("");
}

// --- Size over time: is it creeping? ---
const size = allSteps(state).length;
console.log(`Framework size: ${size} steps.`);
if (size >= 6) {
  console.log("  That's near the ceiling. Before adding anything, cut something first —");
  console.log("  an overgrown framework is the exact thing that made the last ones fail.");
}
console.log("");
console.log("Read this for what's shifting, not for a grade. A step you keep skipping isn't");
console.log("a discipline failure — it's the framework telling you that step doesn't fit you.");
console.log("");
