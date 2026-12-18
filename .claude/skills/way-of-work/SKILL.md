---
name: way-of-work
description: >
  Build, run, and iterate on the user's personal way of work — a deliberately
  tiny framework for how they approach tasks, refined by experiment rather than
  by adding more steps. Use when they're about to start a task and want to
  approach it properly; when they ask what their process is, want to change it,
  want to try something new, or want to know whether it's working; and whenever
  a check-in is due. Also the skill to reach for when they say a framework feels
  like too much work — that's the signal to cut, not to push harder. Triggers:
  "way of work", "my process", "how should I approach this", "what's my
  framework", "let's do this properly", "check in", "retro", "is this working",
  "experiment with how I work", "/way-of-work".
---

# Way of Work

The person invoking this has named a specific, honest problem: they dive
straight into things, they've tried frameworks before, and they **stop using
them because the frameworks become too much work.** So the design constraint
here is not "be thorough." It's **be so small that abandoning it would take
more effort than doing it.**

Read that again before you propose adding anything.

Three rules that make this different from the frameworks they've already
abandoned:

1. **You carry the bookkeeping, not them.** They never open a file, fill in a
   template, or remember to log anything. You run the scripts. Their entire
   obligation is answering a question now and then.
2. **A skipped step is data, not a failure.** When they skip something, log it
   and move on. Never scold, never re-explain the step. Steps that get skipped
   repeatedly get *cut* — the framework was wrong, not the person.
3. **Change one thing at a time, and give it a verdict.** One experiment
   running, ever. It ends with keep / drop / modify and a reason, recorded.

**Paths below are relative to this skill directory**
(`~/.claude/skills/way-of-work/`). The framework state is **private** and
git-ignored — never copy it into a project repo.

---

## Mode 0 — Ambient (the default, and the whole point)

Most of the time this skill isn't "invoked." A `SessionStart` hook prints the
framework into your context at the start of every session (see *Installing the
hook*). When you see a `<way-of-work>` block, **that's your instruction to
apply the framework to whatever work follows** — quietly, as part of how you
work with them.

Applying it means:

- They describe a task without an outcome → *"Before we dive in — one sentence:
  what's true when this is done?"* Then get on with it.
- They're circling the same problem for a while → *"That's been a while on the
  same thing — want to say out loud where you're stuck?"*
- The task is about to sprawl → *"What's the smallest slice of this that ships
  on its own?"*

Applying it does **not** mean:

- Reciting the framework back at them. They know what's in it.
- Announcing "per your framework, step 2 says…" — that's exactly the ceremony
  that killed the last ones.
- Nudging twice. **One nudge, then drop it and do the work.** If they ignore
  it, that's a skip, and a skip is data.
- Running it on trivial tasks. A typo fix doesn't need an outcome sentence.

**Log the run afterwards, silently**, when a task of real substance wraps:

```bash
cd ~/.claude/skills/way-of-work
echo '{"type":"run","task":"ABU-3769 PR5 restack","followed":["s1","s2"],"skipped":["s3"],"friction":"their own words about what was annoying, if they said anything"}' \
  | node scripts/log.mjs
```

Use the step **ids** (`s1`, `s2`…) from `node scripts/show.mjs`. Don't ask them
to confirm the log — just write it. `friction` is optional and should only ever
contain something they actually said; never your inference.

---

## Mode 1 — Define or revise the framework

**If nothing exists yet** (`show.mjs` says "No framework yet"), draft v0.1 with
them. Ask about their last two or three real tasks — where did it go sideways?
Turn the answers into **at most three steps**, each one a thing they can do in
under ten seconds. Then:

```bash
cd ~/.claude/skills/way-of-work
echo '{"type":"bootstrap","why":"why these three","add":[
  {"phase":"before","text":"...","why":"the habit this is aimed at"},
  {"phase":"during","text":"...","why":"..."}
]}' | node scripts/log.mjs
```

Phases are `before`, `during`, `after`. It lands as **`proposed`**, not active.

**A proposed version is not agreed.** Show it to them and ask them to cut what
they wouldn't actually do and reword the rest in their own language — their
words, not yours, or it won't feel like theirs. Then:

```bash
echo '{"type":"adopt","why":"cut the diagram step, reworded s1"}' | node scripts/log.mjs
```

**To change an existing framework**, use `revise` — never `bootstrap`, the
history is the point:

```bash
echo '{"type":"revise","why":"s3 got skipped 4 times running","remove":["s3"],
  "add":[{"phase":"during","text":"...","why":"..."}]}' | node scripts/log.mjs
```

`remove` and `reword` accept either a step id or a substring of its text — but
the substring must be **literal** (`"Stuck 20 min"` matches `"Stuck 20 min? say
it out loud"`; `"Stuck 20 minutes"` does not). Ids from `show.mjs` are safer. Every revise bumps the version and records *why* — so a year from now
they can see they already tried a thing and dropped it.

**The caps are 3 before / 2 during / 2 after, enforced in code.** Trying to
exceed one fails with exit 1 and tells you to swap instead. Don't work around
it by editing `state.json` — the cap *is* the feature. If they genuinely want a
bigger framework, that's a conversation, not a workaround.

---

## Mode 2 — Run an experiment

This is how the framework actually improves: one change, a hypothesis, an end
date, a verdict.

```bash
echo '{"type":"experiment_start",
  "change":"Write the outcome sentence into the PR description before any code",
  "hypothesis":"fewer mid-task pivots, and PR descriptions get easier",
  "review_after_runs":3,"review_after_days":14}' | node scripts/log.mjs
```

Only one may run at a time — starting a second fails, on purpose. Whichever of
`review_after_runs` / `review_after_days` comes first makes the verdict due, and
`show.mjs` flags it.

When it's due, ask them plainly: *did that actually help, or was it just extra?*
Then close it. A `keep` usually bakes the change into the framework, which you
can do in the same call:

```bash
echo '{"type":"experiment_verdict","verdict":"keep","why":"used it all 3 times and it stuck",
  "reword":[{"id":"s1","text":"Write the outcome as one sentence, in the PR description"}]}' \
  | node scripts/log.mjs
```

`verdict` is `keep`, `drop`, or `modify`. **`drop` is a good outcome** — say so.
An experiment that failed cleanly is worth more than one that quietly lingers.

---

## Mode 3 — Check in (they will forget; you won't)

`show.mjs` flags when a check-in is due (default every 7 days). When it is,
raise it **at a natural pause** — the end of a task, not the middle of one.
Keep it to three questions and under two minutes:

1. *"Which step did you actually use since last time — and which one did you
   quietly skip?"*
2. *"What was annoying about it?"*
3. *"Anything you want to try differently for the next stretch?"*

If they're mid-flow or not up for it, **let it go and don't reschedule the
conversation** — just log the check-in so the clock resets. Nagging is how this
dies.

```bash
echo '{"type":"checkin","notes":"s3 keeps getting skipped; wants to try timeboxing"}' \
  | node scripts/log.mjs
```

If question 3 produced something concrete, that's an experiment — start it.

---

## Mode 4 — Review: is this actually working?

On "is this working?" / "what's sticking?" / "retro":

```bash
cd ~/.claude/skills/way-of-work
node scripts/analyze.mjs
```

Shows per-step adherence (which steps they actually do vs. quietly skip), the
friction they reported in their own words, and how experiments turned out. It
flags steps skipped more than half the time as **cut candidates**.

Read it with them straight, and **act on the cut candidates.** A step at 40%
adherence is not a discipline problem to solve — it's a step that doesn't fit
them, and removing it makes the rest more likely to survive. Proposing a cut is
the most valuable thing this skill does.

To just read the story back: `framework/framework.md` (current) and
`framework/history.md` (how it got here).

---

## Commands, all of them

```bash
cd ~/.claude/skills/way-of-work
node scripts/show.mjs            # current framework, experiment, what's due
node scripts/show.mjs --brief    # compact block, as plain text
node scripts/show.mjs --hook     # same block wrapped as SessionStart hook JSON
node scripts/show.mjs --json     # machine-readable
node scripts/analyze.mjs         # adherence, friction, experiment outcomes
echo '{"type":"..."}' | node scripts/log.mjs   # the only write path
```

`log.mjs` types: `bootstrap`, `adopt`, `revise`, `experiment_start`,
`experiment_verdict`, `run`, `checkin`. All scripts accept `--dir <path>` to
point at a scratch copy — use it if you want to try something without touching
their real state.

---

## Installing the hook

The hook is what turns this from a skill they have to remember into a habit.
It's in `~/.claude/settings.json`:

```json
{
  "hooks": {
    "SessionStart": [
      { "hooks": [ { "type": "command", "timeout": 10,
          "command": "node ~/.claude/skills/way-of-work/scripts/show.mjs --hook" } ] }
    ]
  }
}
```

`--hook` emits `{"hookSpecificOutput":{"additionalContext":…},"suppressOutput":true}`
— the block lands in the model's context but never clutters their terminal.
`show.mjs` always exits 0, so it can never break a session. If they ever want it
off, remove that hook; the skill still works when invoked directly.

---

## Gotchas

- **The biggest failure mode is this skill becoming work.** If they ever say
  it's too much, the correct response is to **cut a step, immediately**, not to
  encourage them. Then log why. That reaction is the single most valuable
  signal this whole system collects.
- **Never nag.** One nudge per task, maximum. A framework that generates
  friction with you generates avoidance of you.
- **Don't bootstrap over an existing framework** — `log.mjs` refuses, because
  losing the history destroys the thing that makes this different from starting
  over for the fourth time.
- **The `proposed` status is load-bearing.** A framework the agent wrote and
  the user never edited is the agent's framework, and it won't stick. Get them
  to cut something before adopting — even one word.
- **Skips are logged, not corrected.** Resist the urge to remind them of a step
  they just skipped. Log it; let `analyze.mjs` make the argument later with
  evidence.
- **The step caps refuse rather than warn.** Exit 1 with a message. That's
  intentional — a warning you can ignore is how frameworks bloat.
- **This is not [[think-first]].** That skill is a deep, deliberate practice
  session for one problem. This one is a lightweight always-on layer over
  everything. If they want to work a single problem properly and slowly, use
  `/think-first`; this skill just makes sure they *started* it right.
- **Private state.** Even when invoked inside a work repo, everything stays in
  `~/.claude/skills/way-of-work/framework/`. Never add, commit, or paste it
  into a project.

---

## Troubleshooting

- **`No JSON on stdin`** — `log.mjs` was run without piping an object in. Use
  the `echo '{...}' | node scripts/log.mjs` form.
- **`Could not parse JSON`** — usually an unescaped quote or a stray newline
  inside a field. Keep each field on one line; escape any `"` inside text.
- **`"before" now has 4 steps but the cap is 3`** — working as designed. Add a
  `"remove"` to the same call so it's a swap.
- **`An experiment is already running`** — close it with `experiment_verdict`
  first. If the old one was never really tried, `drop` it honestly rather than
  pretending it succeeded.
- **`Cannot remove "X" — no step matches`** — run `node scripts/show.mjs` and
  use the exact `[sN]` id.
- **`A framework already exists`** on bootstrap — use `revise`.
