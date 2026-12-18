#!/usr/bin/env node
// show.mjs — the read path. Prints the current framework, the running
// experiment, and whether anything is due.
//
// Usage:
//   node scripts/show.mjs            full, human-readable
//   node scripts/show.mjs --brief    compact block
//   node scripts/show.mjs --hook     SessionStart hook JSON (injects --brief as
//                                    additionalContext, suppresses terminal output)
//   node scripts/show.mjs --json     machine-readable
//   node scripts/show.mjs --dir <p>  override the framework dir
//
// Always exits 0 — a hook must never break the session.

import {
  PHASES,
  paths,
  parseDirArg,
  loadState,
  allSteps,
  experimentDue,
  checkinDue,
} from "./state.mjs";

const PHASE_LABELS = { before: "Before", during: "During", after: "After" };

const argv = process.argv.slice(2);
const dir = parseDirArg(argv);
const asHook = argv.includes("--hook");
const brief = argv.includes("--brief") || asHook;
const asJson = argv.includes("--json");

/** In --hook mode, hand the block to the model as context and keep the terminal quiet. */
function emitBrief(text) {
  if (asHook) {
    console.log(
      JSON.stringify({
        hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text },
        suppressOutput: true,
      })
    );
  } else {
    console.log(text);
  }
  process.exit(0);
}

const state = loadState(dir);
const steps = allSteps(state);
const xDue = experimentDue(state);
const cDue = checkinDue(state);

if (asJson) {
  console.log(JSON.stringify({ state, experiment_due: xDue, checkin_due: cDue }, null, 2));
  process.exit(0);
}

if (steps.length === 0) {
  if (brief) {
    emitBrief(
      [
        "<way-of-work>",
        "No framework defined yet. If the user mentions their way of work, process,",
        'or "how do I approach this", run the /way-of-work skill to draft v0.1 with them.',
        "</way-of-work>",
      ].join("\n")
    );
  } else {
    console.log("No framework yet. Run the /way-of-work skill to draft v0.1 — it takes one conversation.");
  }
  process.exit(0);
}

const lines = [];
const tag = state.status === "proposed" ? " · PROPOSED, not yet agreed" : "";

if (brief) {
  lines.push("<way-of-work>");
  lines.push(`My way of work — v${state.version}${tag}. Hold me to this; don't recite it at me.`);
  for (const ph of PHASES) {
    const s = state.steps[ph] || [];
    if (s.length) lines.push(`${PHASE_LABELS[ph]}: ${s.map((x) => x.text).join("  |  ")}`);
  }
  if (state.experiment) {
    lines.push(`Experimenting: ${state.experiment.change}${xDue ? "  [VERDICT DUE: " + xDue + "]" : ""}`);
  }
  if (state.status === "proposed") {
    lines.push("ACTION: v0.1 is still a proposal — ask them to cut/keep/reword it, then run the skill's adopt step.");
  }
  if (cDue) {
    lines.push(
      `ACTION: check-in is due (last: ${state.checkin.last || "never"}). At a natural pause, ask the 3 check-in questions from the /way-of-work skill.`
    );
  }
  lines.push("</way-of-work>");
  emitBrief(lines.join("\n"));
}

// --- full output ---
lines.push("");
lines.push(`╭─ My way of work — v${state.version}${tag}`);
lines.push("│");
for (const ph of PHASES) {
  const s = state.steps[ph] || [];
  if (!s.length) continue;
  lines.push(`│  ${PHASE_LABELS[ph].toUpperCase()}`);
  for (const x of s) {
    lines.push(`│    [${x.id}] ${x.text}`);
    if (x.why) lines.push(`│         ↳ ${x.why}`);
  }
  lines.push("│");
}
lines.push(
  `╰─ ${steps.length} step${steps.length === 1 ? "" : "s"} · ${state.counters?.runs || 0} runs logged · updated ${state.updated}`
);
lines.push("");

if (state.experiment) {
  const x = state.experiment;
  lines.push(`EXPERIMENT ${x.id}: ${x.change}`);
  if (x.hypothesis) lines.push(`  expecting: ${x.hypothesis}`);
  lines.push(`  started ${x.started} · verdict due ${x.review_on}${x.review_after_runs ? ` or after ${x.review_after_runs} runs (${x.runs_since} so far)` : ""}`);
  if (xDue) lines.push(`  >> VERDICT DUE — ${xDue}`);
  lines.push("");
} else {
  lines.push("EXPERIMENT: none running. One change at a time is the rule.");
  lines.push("");
}

lines.push(`CHECK-IN: last ${state.checkin?.last || "never"} · next ${state.checkin?.next || "—"}${cDue ? "  >> DUE" : ""}`);
lines.push("");
const p = paths(dir);
lines.push(`Files: ${p.frameworkMd}`);
lines.push(`       ${p.historyMd}`);
lines.push("");

console.log(lines.join("\n"));
