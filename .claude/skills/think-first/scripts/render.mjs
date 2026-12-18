// render.mjs — turn journal entries into a readable markdown log.
// Shared by log.mjs (re-render on append) and analyze.mjs.

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function fmtDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = DOW[d.getDay()];
  return `${day} ${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`;
}

const PATTERN_LABELS = {
  overcomplicated: "Overcomplicated it",
  bottom_up: "Started bottom-up instead of top-down",
  wrong_focus: "Focused on the wrong thing first",
  skipped_attempt: "Skipped the own-attempt step",
  stuck_alone: "Got stuck and pushed through alone instead of flagging it",
  unclear_goal: "Couldn't state the goal clearly at the start",
  other: "Other",
};

export function renderMarkdown(entries) {
  const sorted = [...entries].sort((a, b) => (a.ts < b.ts ? -1 : 1));
  const lines = [];
  lines.push("# Think-First Log");
  lines.push("");
  lines.push(
    "_A record of problems you worked through — your own attempt first, then the compare, then the reflection. This is the trail of you building the muscle back up._"
  );
  lines.push("");
  lines.push(`**${sorted.length} round${sorted.length === 1 ? "" : "s"} logged.**`);
  lines.push("");
  lines.push("---");
  lines.push("");

  for (const e of sorted) {
    lines.push(`## ${fmtDate(e.ts)}${e.problem ? ` — ${e.problem}` : ""}`);
    lines.push("");
    if (e.why) {
      lines.push(`**Why this needed solving:** ${e.why}`);
      lines.push("");
    }
    if (e.goal) {
      lines.push(`**What a good solution does:** ${e.goal}`);
      lines.push("");
    }
    lines.push(`**Attempted own solution first:** ${e.attempted ? "yes" : "no"}`);
    lines.push("");
    if (e.user_solution) {
      lines.push(`**Your solution:**`);
      lines.push("");
      lines.push(`> ${e.user_solution.replace(/\n/g, "\n> ")}`);
      lines.push("");
    }
    if (e.agent_solution) {
      lines.push(`**Agent's solution:**`);
      lines.push("");
      lines.push(`> ${e.agent_solution.replace(/\n/g, "\n> ")}`);
      lines.push("");
    }
    if (e.differences) {
      lines.push(`**Key differences:** ${e.differences}`);
      lines.push("");
    }
    if (e.confidence_before != null || e.confidence_after != null) {
      const b = e.confidence_before ?? "?";
      const a = e.confidence_after ?? "?";
      lines.push(`**Confidence:** ${b} → ${a}`);
      lines.push("");
    }
    if (e.patterns && e.patterns.length) {
      lines.push(`**Patterns noticed:** ${e.patterns.map((p) => PATTERN_LABELS[p] || p).join(", ")}`);
      lines.push("");
    }
    if (e.reflection) {
      lines.push(`**Reflection, in your own words:**`);
      lines.push("");
      lines.push(`> ${e.reflection.replace(/\n/g, "\n> ")}`);
      lines.push("");
    }
    if (e.notes) {
      lines.push(`_${e.notes}_`);
      lines.push("");
    }
    lines.push("---");
    lines.push("");
  }
  return lines.join("\n");
}

export { PATTERN_LABELS };
