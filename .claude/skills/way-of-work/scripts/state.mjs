// state.mjs — load/save the way-of-work state and history.
// Shared by show.mjs, log.mjs, analyze.mjs.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DIR = path.resolve(__dirname, "../framework");

// The whole point of this framework is that it stays small enough to actually
// use. These caps are the teeth: adding past them is refused, so growth has to
// come from *swapping*, never accreting.
export const CAPS = { before: 3, during: 2, after: 2 };
export const PHASES = ["before", "during", "after"];

export function paths(dir = DEFAULT_DIR) {
  return {
    dir,
    state: path.join(dir, "state.json"),
    history: path.join(dir, "history.jsonl"),
    frameworkMd: path.join(dir, "framework.md"),
    historyMd: path.join(dir, "history.md"),
  };
}

export function parseDirArg(argv) {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--dir") return path.resolve(argv[i + 1]);
  }
  return DEFAULT_DIR;
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(isoDate, n) {
  const d = new Date(isoDate + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function emptyState() {
  return {
    version: "0.0",
    status: "empty",
    created: today(),
    updated: today(),
    steps: { before: [], during: [], after: [] },
    experiment: null,
    checkin: { every_days: 7, last: null, next: today() },
    counters: { runs: 0 },
  };
}

export function loadState(dir = DEFAULT_DIR) {
  const p = paths(dir);
  if (!fs.existsSync(p.state)) return emptyState();
  return JSON.parse(fs.readFileSync(p.state, "utf8"));
}

export function saveState(state, dir = DEFAULT_DIR) {
  const p = paths(dir);
  fs.mkdirSync(p.dir, { recursive: true });
  state.updated = today();
  fs.writeFileSync(p.state, JSON.stringify(state, null, 2) + "\n", "utf8");
}

export function loadHistory(dir = DEFAULT_DIR) {
  const p = paths(dir);
  if (!fs.existsSync(p.history)) return [];
  return fs
    .readFileSync(p.history, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

export function appendHistory(event, dir = DEFAULT_DIR) {
  const p = paths(dir);
  fs.mkdirSync(p.dir, { recursive: true });
  const e = { ts: new Date().toISOString(), ...event };
  fs.appendFileSync(p.history, JSON.stringify(e) + "\n", "utf8");
  return e;
}

export function allSteps(state) {
  return PHASES.flatMap((ph) => (state.steps[ph] || []).map((s) => ({ ...s, phase: ph })));
}

export function stepCount(state) {
  return allSteps(state).length;
}

/** Is the experiment past its review point? Returns a reason string, or null. */
export function experimentDue(state) {
  const x = state.experiment;
  if (!x) return null;
  if (x.review_on && today() >= x.review_on) return `review date ${x.review_on} reached`;
  if (x.review_after_runs && (x.runs_since || 0) >= x.review_after_runs) {
    return `${x.runs_since} run${x.runs_since === 1 ? "" : "s"} since it started`;
  }
  return null;
}

export function checkinDue(state) {
  const next = state.checkin?.next;
  if (!next) return false;
  return today() >= next;
}

/** Bump the minor version: 0.1 -> 0.2, 0.9 -> 0.10. */
export function bumpVersion(v) {
  const [maj, min] = String(v || "0.0").split(".");
  return `${maj}.${Number(min || 0) + 1}`;
}
