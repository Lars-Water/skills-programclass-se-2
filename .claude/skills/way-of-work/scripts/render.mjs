// render.mjs — turn state + history into two readable markdown files:
//   framework.md — my way of work, right now, on one screen
//   history.md   — how it got this way, and what each change was trying to fix
//
// Shared by log.mjs (re-render on every write) and show.mjs.

import { PHASES, CAPS, allSteps } from "./state.mjs";

const PHASE_LABELS = {
  before: "Before I start",
  during: "While I'm in it",
  after: "When I'm done",
};

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function fmtDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${DOW[d.getDay()]} ${d.toISOString().slice(0, 10)}`;
}

export function renderFramework(state) {
  const L = [];
  const proposed = state.status === "proposed";
  L.push(`# My way of work — v${state.version}`);
  L.push("");
  if (proposed) {
    L.push(
      "> **This version is a proposal, not yet agreed.** Cut what you wouldn't actually do, reword the rest in your own language, then it becomes active."
    );
    L.push("");
  }
  if (allSteps(state).length === 0) {
    L.push("_Nothing defined yet._");
    L.push("");
    return L.join("\n");
  }

  for (const ph of PHASES) {
    const steps = state.steps[ph] || [];
    if (!steps.length) continue;
    L.push(`## ${PHASE_LABELS[ph]}`);
    L.push("");
    for (const s of steps) {
      L.push(`- **${s.text}**`);
      if (s.why) L.push(`  <br>_why: ${s.why}_`);
    }
    L.push("");
  }

  L.push(
    `_${allSteps(state).length} steps. Cap is ${CAPS.before}/${CAPS.during}/${CAPS.after} — to add one, something goes._`
  );
  L.push("");

  if (state.experiment) {
    const x = state.experiment;
    L.push("## Currently experimenting");
    L.push("");
    L.push(`**${x.change}**`);
    L.push("");
    if (x.hypothesis) L.push(`- Expecting: ${x.hypothesis}`);
    L.push(`- Started: ${x.started}`);
    const until = [];
    if (x.review_on) until.push(`on ${x.review_on}`);
    if (x.review_after_runs) until.push(`after ${x.review_after_runs} tasks (${x.runs_since || 0} so far)`);
    if (until.length) L.push(`- Verdict due: ${until.join(", or ")}`);
    L.push("");
  }

  L.push(`_Last updated ${state.updated}. Check-in due ${state.checkin?.next || "—"}._`);
  L.push("");
  return L.join("\n");
}

function evLine(e) {
  switch (e.type) {
    case "bootstrap":
      return `**v${e.to} — first draft.** ${(e.added || []).length} steps.`;
    case "revise": {
      const bits = [];
      if (e.added?.length) bits.push(`added ${e.added.map((s) => `“${s}”`).join(", ")}`);
      if (e.removed?.length) bits.push(`dropped ${e.removed.map((s) => `“${s}”`).join(", ")}`);
      if (e.reworded?.length) bits.push(`reworded ${e.reworded.length}`);
      return `**v${e.from} → v${e.to}** — ${bits.join("; ") || e.change || "changed"}`;
    }
    case "experiment_start":
      return `**Experiment started:** ${e.change}`;
    case "experiment_verdict":
      return `**Experiment ${e.verdict}:** ${e.change || e.id}`;
    case "checkin":
      return `**Check-in.**`;
    case "run":
      return `Ran it on: ${e.task || "a task"}`;
    default:
      return e.type;
  }
}

export function renderHistory(events, state = null) {
  // Step ids are stable but unreadable; resolve them to text where we still can.
  // Steps cut long ago won't resolve — that's fine, the id is still a marker.
  const names = new Map();
  for (const s of state ? allSteps(state) : []) names.set(s.id, s.text);
  const label = (ref) => names.get(ref) || ref;

  const L = [];
  L.push("# How my way of work got here");
  L.push("");
  L.push(
    "_Every change, and what it was trying to fix. Read this when you're tempted to add a step you already tried and dropped._"
  );
  L.push("");

  const notRuns = events.filter((e) => e.type !== "run");
  L.push(
    `**${notRuns.length} change${notRuns.length === 1 ? "" : "s"}, ${events.filter((e) => e.type === "run").length} logged runs.**`
  );
  L.push("");
  L.push("---");
  L.push("");

  // Runs are noise in the narrative — summarise them per day instead of listing.
  const byDay = new Map();
  for (const e of events) {
    const day = (e.ts || "").slice(0, 10);
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(e);
  }

  for (const [day, evs] of [...byDay.entries()].sort()) {
    const runs = evs.filter((e) => e.type === "run");
    const rest = evs.filter((e) => e.type !== "run");
    L.push(`## ${fmtDate(day)}`);
    L.push("");
    for (const e of rest) {
      L.push(`- ${evLine(e)}`);
      if (e.why) L.push(`  <br>_why: ${e.why}_`);
      if (e.notes) L.push(`  <br>_${e.notes}_`);
    }
    if (runs.length) {
      const skipped = runs.flatMap((r) => r.skipped || []);
      const friction = runs.map((r) => r.friction).filter(Boolean);
      L.push(
        `- ${runs.length} task${runs.length === 1 ? "" : "s"} run through the framework${
          skipped.length ? ` · skipped: ${[...new Set(skipped)].map(label).join("; ")}` : ""
        }`
      );
      for (const f of friction) L.push(`  <br>_friction: ${f}_`);
    }
    L.push("");
  }
  return L.join("\n");
}
