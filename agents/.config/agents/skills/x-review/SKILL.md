---
name: x-review
description: Review a diff - a branch, a PR, uncommitted work, or "everything since X" - against what it was asked to do and how this codebase writes code. Use when the user asks for a review, an adversarial or outside review, a second look before merge, or a reaction GIF for a review verdict.
argument-hint: <base ref, branch or PR number>
---

# x-review

Two questions, asked by two reviewers who never see each other's answer: **does it do what was asked** (spec) and **is it written the way this codebase writes code** (standards). A change can pass one and fail the other; kept apart, neither hides the other.

## 1. Pin

1. Resolve the base: the ref the user named, else the PR's base (`gh pr view <n> --json baseRefName`), else `origin/main`. `git rev-parse <base>` must succeed.
2. Fix the diff once: `git diff <base>...HEAD` (three dots: against the merge-base) for commits, or `git diff $(git merge-base <base> HEAD)` when uncommitted work is in scope; plus `git log --oneline <base>..HEAD`.

Done when the base resolves and the diff is non-empty.

## 2. Gather

1. **Spec**: the PR body and every issue or PR it links (`gh issue view`, `gh pr view`); the commit bodies; a proposal under `.agents/x-proposal/` whose `tasks.md` names this change; the user's own words on it in the session history (omp `archive`, else `x-memory sessions query`). No spec found: ask the user once; still none, the spec reviewer is skipped and the report says so.
2. **Standards**: those of the following that exist: the repo's `AGENTS.md`, `CONTRIBUTING.md`, lint and format config; the global wiki pages that bind every repo (`code_style.md`, `testing.md`, `git_workflow.md`); `x-ts-constitution` when the diff has TypeScript, `x-tsx-components` when it has TSX; `x-lazy`'s rules. The repo's own config and history win where they disagree with the wiki.

Done when the spec sources (or their absence) and the standards files are listed by path.

## 3. Review

Send both reviewers in one batch, each a read-only subagent with the diff command, the commit list, and its own sources only. A reviewer that cannot run `git` (omp's `scout`) gets the diff text pasted into its brief instead; omp's `reviewer` can run it. The standards brief carries the smell list below word for word; the reviewer has no other copy.

- **Spec reviewer**: report what the spec asked for that is missing or partial, what the diff does that nobody asked for, and what looks implemented but wrong. Quote the spec line for each.
- **Standards reviewer**: report each place the diff breaks a written standard, citing file and rule; then the smells below, each as "possible <smell>" with the hunk quoted. Skip what a linter or formatter already enforces.

Smells to look for, each a judgement call that a written repo standard overrides: a name that hides what the thing holds; the same logic in two hunks; a function more interested in another module's data than its own; fields that always travel together with no type of their own; a string or number standing in for a domain concept; the same switch on the same value in two places; one change scattered across many files; one file changed for unrelated reasons; a parameter, option or layer no caller uses; a call chain the caller should not depend on; a wrapper that only forwards.

Each finding names the observable bug it would cause (global wiki `testing.md`, "A review lead is a bug claim"). A finding with no bug behind it is labelled style.

Done when both reports are back, or the spec reviewer is recorded as skipped.

## 4. Report

Post `## Spec` and `## Standards`, each in its reviewer's order; findings are never merged or ranked across the two. End with one line per axis: the finding count and its worst finding.

When the user asks to fix: a correction to one line is a principle; sweep the whole diff for its siblings before pushing (`delivery_methodology.md`).

Done when the report is posted with both sections and the closing lines.

## 5. Reaction GIF

When the user asks for a GIF for the review, choose a 2-5 word phrase for the verdict (`ship it`, `needs work`, `shipwreck`), run `bun ~/.config/agents/skills/x-review/scripts/propose_gif.ts "<phrase>"`, and paste its HTML block after the report. Pick a phrase whose GIF fits the findings; the GIF never replaces or softens a failing axis.

Done when the HTML block is in the reply.
