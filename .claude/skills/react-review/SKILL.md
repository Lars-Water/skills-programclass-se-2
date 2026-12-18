---
name: react-review
description: Pre-PR React code review that catches recurring low-level issues. Reviews code on the current branch, presents findings as learning-oriented feedback (not auto-fixes), and logs reviews locally for personal improvement tracking. Trigger when the user asks to review React code, run the react review, or check frontend code before a PR.
allowed-tools: []
---
# React Review

Review React / TypeScript / CSS-module code on the current branch for recurring low-level issues
so human reviewers can focus on architecture and design.

> **Philosophy:** This skill is a *learning tool*. It presents findings the way a code reviewer would —
> pointing out the issue, explaining *why* it matters, and suggesting what to do — rather than
> silently auto-fixing. The author decides how to act on each finding.

## Workflow

### 1. Determine the review scope

Identify the files to review. Use one of these strategies (pick the first that applies):

1. **Branch diff** (default): Compare the current branch against `main` to find changed files.
   ```bash
   git diff --name-only main...HEAD -- 'frontend/' '*.tsx' '*.ts' '*.jsx' '*.js' '*.css' '*.module.css'
   ```
2. **Explicit files**: If the user specifies files or directories, use those.
3. **Full scan**: If the user asks for a full review, scan all frontend source files.

Filter to only relevant extensions: `.tsx`, `.ts`, `.jsx`, `.js`, `.css`, `.module.css`.

If no files match, tell the user and stop.

### 2. Run the checklist

For each file in scope, check every criterion in
[`references/REVIEW-CRITERIA.md`](references/REVIEW-CRITERIA.md).

Work through the criteria **one category at a time**. For each criterion:

1. Search the file(s) for the pattern described in the criterion's **Detection** field.
2. If found, record it as a finding.

### 3. Present findings

Present the results as a **review report** in an artifact. Format:

```markdown
# React Review — <branch name>

**Date:** YYYY-MM-DD
**Files reviewed:** N
**Findings:** N

## Findings

### <Category name>

**File:** `path/to/file.tsx` (line N)

> <quote the offending code, max 5 lines>

**What:** <one-sentence description of the issue>
**Why:** <why this standard exists>
**Suggestion:** <recommended approach — do not auto-fix>

---
...

## Clean categories

<list categories that had no findings>
```

If there are **no findings**, state that all categories passed and still log the review (clean reviews provide valuable tracking data).

### 4. Log the review locally

Append a structured entry to the local user log at `~/.local/share/react-review/log.jsonl`.
Create the directory and file if they do not exist. This file is stored locally outside the repository.

Each line is a JSON object:

```json
{
  "date": "2026-08-19",
  "branch": "feat/my-feature",
  "files_reviewed": 5,
  "total_findings": 3,
  "by_category": {
    "default-exports": 1,
    "jsx-file-extension": 0,
    "hardcoded-colors": 2,
    "ternary-to-null": 0,
    "inline-jsx-logic": 0,
    "verbose-comments": 0,
    "follow-existing-conventions": 0,
    "dead-references": 0
  }
}
```

The category keys **must** match the `id` field in `references/REVIEW-CRITERIA.md` so that
trends and frequency can be analyzed over time.

## Adding new criteria

When the user wants to add a new review criterion:

1. Ask for: the criterion id, **What**, **Why**, and **Detection** pattern/heuristic.
2. Add a new entry to [`references/REVIEW-CRITERIA.md`](references/REVIEW-CRITERIA.md) following the standard template.
3. Confirm the addition and run a check on the current branch to verify the detection logic.

## Reviewing the log / evaluating skill usage

When the user asks to review usage data or evaluate how the review skill is performing:

1. Read `~/.local/share/react-review/log.jsonl`.
2. Present a summary:
   - Total reviews run and date range
   - Trend analysis (findings count over time)
   - Most frequent categories vs. categories that rarely trigger
   - Evaluation of whether specific criteria remain relevant or need adjustment
3. Propose updates or criteria pruning based on the logged data.

## Scheduled evaluation reminders

To periodically evaluate review data and skill relevance, the user can set up a recurring schedule:

```
/schedule
```

Suggested prompt: *"Evaluate the react-review local log and report trends and criteria relevance"* (e.g. bi-weekly or monthly).
