#!/usr/bin/env node
// log.mjs — the ONLY write path for the way-of-work framework.
//
// The agent gathers what happened conversationally, then pipes one JSON object
// on stdin. The `type` field picks the operation. Everything else is optional.
//
//   bootstrap          first draft of the framework (status: proposed)
//   adopt              the user has agreed to the proposed version -> active
//   revise             add / remove / reword steps (bumps the version)
//   experiment_start   begin ONE experiment (only one may be active)
//   experiment_verdict keep | drop | modify — closes it, optionally applies edits
//   run                a task went through the framework (agent logs this, silently)
//   checkin            a check-in happened; reschedules the next one
//
// Usage:
//   echo '{"type":"run","task":"...","followed":["s1"],"skipped":["s3"]}' \
//     | node scripts/log.mjs
//
// Flags:
//   --dir <path>   Override the framework dir (used for testing).
//
// Writes state.json + appends history.jsonl, then re-renders framework.md and
// history.md so both are always readable without running anything.

import fs from "node:fs";
import {
  CAPS,
  PHASES,
  paths,
  parseDirArg,
  today,
  addDays,
  loadState,
  saveState,
  loadHistory,
  appendHistory,
  allSteps,
  bumpVersion,
} from "./state.mjs";
import { renderFramework, renderHistory } from "./render.mjs";

async function readStdin() {
  if (process.stdin.isTTY) return "";
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8").trim();
}

function die(msg) {
  console.error(msg);
  process.exit(1);
}

function nextId(state) {
  state.counters = state.counters || {};
  state.counters.next_step_id = (state.counters.next_step_id || 0) + 1;
  return `s${state.counters.next_step_id}`;
}

/** Resolve a step reference: exact id, or case-insensitive substring of the text. */
function findStep(state, ref) {
  const r = String(ref).trim().toLowerCase();
  for (const ph of PHASES) {
    const i = (state.steps[ph] || []).findIndex(
      (s) => s.id.toLowerCase() === r || s.text.toLowerCase().includes(r)
    );
    if (i !== -1) return { phase: ph, index: i, step: state.steps[ph][i] };
  }
  return null;
}

/** Apply add/remove/reword to the state. Returns a summary for the history event. */
function applyEdits(state, raw) {
  const added = [];
  const removed = [];
  const reworded = [];

  for (const ref of raw.remove || []) {
    const hit = findStep(state, ref);
    if (!hit) die(`Cannot remove "${ref}" — no step matches that id or text.`);
    state.steps[hit.phase].splice(hit.index, 1);
    removed.push(hit.step.text);
  }

  for (const r of raw.reword || []) {
    const hit = findStep(state, r.id || r.ref || r.from);
    if (!hit) die(`Cannot reword "${r.id || r.ref || r.from}" — no step matches.`);
    reworded.push({ from: hit.step.text, to: r.text });
    hit.step.text = r.text;
    if (r.why !== undefined) hit.step.why = r.why;
  }

  for (const a of raw.add || []) {
    const phase = String(a.phase || "before").toLowerCase();
    if (!PHASES.includes(phase)) die(`Unknown phase "${phase}". Use: ${PHASES.join(", ")}.`);
    if (!a.text) die("Every added step needs `text`.");
    state.steps[phase].push({ id: nextId(state), text: String(a.text).trim(), why: a.why || "" });
    added.push(a.text);
  }

  // The caps are the whole anti-bloat mechanism. Refuse, loudly, with the fix.
  for (const ph of PHASES) {
    const n = (state.steps[ph] || []).length;
    if (n > CAPS[ph]) {
      die(
        `"${ph}" now has ${n} steps but the cap is ${CAPS[ph]}.\n` +
          `This cap exists because an overgrown framework is one you stop using.\n` +
          `Remove one in the same call (add "remove": ["<id or text>"]) — or raise the cap\n` +
          `deliberately in framework/state.json if you've genuinely decided it should grow.`
      );
    }
  }

  return { added, removed, reworded };
}

function rerender(state, dir) {
  const p = paths(dir);
  fs.mkdirSync(p.dir, { recursive: true });
  fs.writeFileSync(p.frameworkMd, renderFramework(state), "utf8");
  fs.writeFileSync(p.historyMd, renderHistory(loadHistory(dir), state), "utf8");
}

async function main() {
  const dir = parseDirArg(process.argv.slice(2));
  const input = await readStdin();
  if (!input) die("No JSON on stdin. Pipe an object in — see the header of log.mjs.");

  let raw;
  try {
    raw = JSON.parse(input);
  } catch (err) {
    die(`Could not parse JSON: ${err.message}`);
  }

  const state = loadState(dir);
  const type = raw.type;
  let msg;

  switch (type) {
    case "bootstrap": {
      if (allSteps(state).length) {
        die("A framework already exists. Use type \"revise\" instead — the history matters.");
      }
      const summary = applyEdits(state, raw);
      state.version = "0.1";
      state.status = "proposed";
      state.created = today();
      state.checkin = { every_days: raw.every_days || 7, last: null, next: addDays(today(), raw.every_days || 7) };
      appendHistory({ type: "bootstrap", to: "0.1", why: raw.why || "", ...summary }, dir);
      msg = `Drafted v0.1 with ${allSteps(state).length} steps (status: proposed — needs their sign-off).`;
      break;
    }

    case "adopt": {
      if (state.status !== "proposed") die(`Nothing to adopt — status is "${state.status}".`);
      state.status = "active";
      appendHistory({ type: "revise", from: state.version, to: state.version, change: "adopted", why: raw.why || "agreed as-is" }, dir);
      msg = `v${state.version} is now active.`;
      break;
    }

    case "revise": {
      const from = state.version;
      const summary = applyEdits(state, raw);
      state.version = bumpVersion(from);
      state.status = "active";
      appendHistory({ type: "revise", from, to: state.version, why: raw.why || "", change: raw.change || "", ...summary }, dir);
      msg = `v${from} → v${state.version}. Now ${allSteps(state).length} steps.`;
      break;
    }

    case "experiment_start": {
      if (state.experiment) {
        die(
          `An experiment is already running: "${state.experiment.change}".\n` +
            `One at a time — otherwise you can't tell which change did what.\n` +
            `Close it first with type "experiment_verdict".`
        );
      }
      if (!raw.change) die("An experiment needs `change` — the one thing you're trying differently.");
      state.experiment = {
        id: `x${(state.counters?.experiments || 0) + 1}`,
        change: raw.change,
        hypothesis: raw.hypothesis || "",
        started: today(),
        review_on: raw.review_on || addDays(today(), raw.review_after_days || 14),
        review_after_runs: raw.review_after_runs || null,
        runs_since: 0,
      };
      state.counters = { ...state.counters, experiments: (state.counters?.experiments || 0) + 1 };
      appendHistory({ type: "experiment_start", ...state.experiment }, dir);
      msg = `Experiment ${state.experiment.id} started. Verdict due ${state.experiment.review_on}.`;
      break;
    }

    case "experiment_verdict": {
      if (!state.experiment) die("No experiment is running.");
      const verdict = String(raw.verdict || "").toLowerCase();
      if (!["keep", "drop", "modify"].includes(verdict)) {
        die('`verdict` must be one of: "keep", "drop", "modify".');
      }
      const x = state.experiment;
      appendHistory(
        { type: "experiment_verdict", id: x.id, change: x.change, verdict, why: raw.why || "", runs_since: x.runs_since },
        dir
      );
      state.experiment = null;
      msg = `Experiment ${x.id} closed: ${verdict}.`;
      // A "keep" usually bakes the change into the framework — allow it in one call.
      if (raw.add || raw.remove || raw.reword) {
        const from = state.version;
        const summary = applyEdits(state, raw);
        state.version = bumpVersion(from);
        appendHistory({ type: "revise", from, to: state.version, why: `from experiment ${x.id}: ${raw.why || verdict}`, ...summary }, dir);
        msg += ` Baked into v${state.version}.`;
      }
      break;
    }

    case "run": {
      state.counters = { ...state.counters, runs: (state.counters?.runs || 0) + 1 };
      if (state.experiment) state.experiment.runs_since = (state.experiment.runs_since || 0) + 1;
      appendHistory(
        {
          type: "run",
          task: raw.task || "",
          followed: raw.followed || [],
          skipped: raw.skipped || [],
          friction: raw.friction || "",
          notes: raw.notes || "",
        },
        dir
      );
      msg = `Run #${state.counters.runs} logged.`;
      break;
    }

    case "checkin": {
      const every = state.checkin?.every_days || 7;
      state.checkin = { every_days: every, last: today(), next: addDays(today(), every) };
      appendHistory({ type: "checkin", notes: raw.notes || "", why: raw.why || "" }, dir);
      msg = `Check-in logged. Next one due ${state.checkin.next}.`;
      break;
    }

    default:
      die(
        `Unknown type "${type}". Use one of: bootstrap, adopt, revise, experiment_start, ` +
          `experiment_verdict, run, checkin.`
      );
  }

  saveState(state, dir);
  rerender(state, dir);
  const p = paths(dir);
  console.log(msg);
  console.log(`Framework: ${p.frameworkMd}`);
  console.log(`History:   ${p.historyMd}`);
}

main();
