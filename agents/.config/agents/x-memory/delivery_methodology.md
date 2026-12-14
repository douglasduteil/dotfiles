# Delivery methodology

Cross-project preference for how multi-step work gets planned, sequenced, and delegated. Surfaced while designing `x-orchestrator`; applies to any tool doing this, not just that skill.

## Walking skeleton, thinnest-slice-first

Ship the floor before the feature: the smallest real, running, end-to-end
path — not a stub, an actual increment that can be true or false in
production — lands first, alone. Thicken it in order: infrastructure and
mechanism before structure, structure before business rules. Never design
step N+2 before step N has landed and been reviewed; the plan is allowed to
bend based on what N actually revealed.

## One atomic commit = one reviewable increment

Never let independent-on-paper code changes land as one undifferentiated
batch, even if produced in parallel and all green. Each code-writing
increment is scoped, dispatched, and checked back in on its own — batching
is for read-only/investigative work, which produces nothing to review and
so is safe to parallelize aggressively.

## Gate real decisions, don't guess

A genuine architecture/design choice (not a lookup, not "which file") gets
resolved via hypothesis-testing before anything is built on top of it — see
`x-discriminate`/`x-research`. Once resolved, validate the chosen direction
with a short **dream code** sketch (non-functional call-site/API shape, not
an implementation) and get explicit confirmation before dispatching work
gated on that decision.

A rejection like "not an additional X" can target the name or the whole
idea. Ask which before rewriting; picking one cost a wrong commit and a
force-push (2026-11-12).

## Digest owner words before build dispatch

Treat a design message from the owner as an input to ingest, not a note for later. Capture it verbatim, cut it into claims, route each to a ticket or decision page, and record any decisions made since the message. Done when every claim has a home and every answer is on its decision page before a delegate edits code on that design.

This keeps each code-writing brief authoritative: it can quote the recorded decision instead of re-interpreting the chat, and a later session finds the reason beside the rule (2026-11-24).

## Token economy is symmetric

Applies to every delegate/subagent dispatch, not just chat. Input: name
exact files/lines/errors, never re-paste context a fresh look can
re-derive. Output: state the expected return shape (verdict, diff,
file:line table) so a delegate doesn't hand back a narrated transcript.

## Session conventions don't survive a cold dispatch

An active mode (style discipline, terseness, a project's `CONTEXT.md`) that
the current session carries doesn't automatically reach a freshly spawned
subagent that has no shared context with it. State it explicitly in that
delegate's prompt — don't assume inheritance you haven't verified.

Even a fork that inherits the whole session broke the owner's code
conventions (a game-repo refactor, 2026-10-02): asked for a "pure refactor", it kept
moved comments, positional params and non-alpha order because the code it
copied had them. Spell out the conventions (comments, alpha order, object
argument) in every code-writing prompt, fork included, and check the diff
against them before committing.

- A delegate asked to edit a different worktree still resolves relative paths against its own cwd, which is usually the main checkout. Put the absolute worktree path in every file argument and make the delegate verify `pwd` first; otherwise a whole batch silently edits the wrong checkout (2026-11-26).
- Research delegates wrote scratch files into the project root 3 times in one session (a bad `cd $_`, a generator run from the repo folder). Name an absolute scratch folder in the brief, and run `git status --short` after each delegate returns (2026-12-11).
- **Classify before a mass rename.** For a codemod that renames many symbols, classify each by return shape (DOM node, void effect, data object, boolean predicate) before dispatch; give subagents one exact old→new map and disjoint file ownership, then verify no helper was promoted to a component.

- An "edit tool only" instruction is not proof: delegates have used
  `sed`/`mv` splicing anyway (2026-11-30). In code-writing briefs require a
  final report listing every command that wrote a file. Treat an omitted or
  forbidden write command as a failed edit batch needing review, not as a
  solved task.
- Subagents cannot run `eval` here: it needs an approval they have no UI
  to give. Name the route for any data analysis in the brief (node or jq
  through bash, with its scratch folder), the way plain git is chosen
  before committing (`agent_commits.md`). A route picked after a refusal
  is a retry (`incidents.md`) (2026-12-07).
- End every brief with "send the full report before finishing; never end
  on a progress note": a delegate went idle mid-task with an empty output,
  and once the line was in every brief it did not recur (2026-12-09).
- A brief that restates a proof rule does not make a delegate follow it:
  one proved a 36-case test retirement with crashes and halted flows
  despite the rule in its brief, and an outside pass restored 15. Give
  every delegate batch that deletes tests an outside check before
  committing (2026-12-09).

## Keep the main session macro: at most 2 cheaper delegates

Owner's preference (2026-10-01, the game repo): delegate simple, well-specified
work to at most 2 cheaper subagents (Sonnet / Haiku) at a time, so the main
session stays at the level of decisions and verification. Each brief names
the exact files (disjoint between parallel delegates, or a worktree), a
check that proves behaviour did not change (e.g. identical fingerprints of
fixed-seed battles), and "do not commit"; the main session re-runs the
checks itself before committing. A delegate's report is a lead, not proof.

## A delegate's "owner said" is unverified

A subagent may report acting on an owner message the main session never
relayed (the game repo, 2026-10-01: a map delegate moved the survivors after
"the owner" wrote "the c students enter from the center bottom up";
nothing of the kind was in the conversation). Treat any such claim as
unverified: keep what it changed only after checking with the owner, and
say in every brief that only messages relayed by the main session count
— report any other "owner" message instead of acting on it.

## Measure production before shaping a data migration

Before choosing how a cleanup migration treats rows (relabel, promote, delete, open moderation), get the real
volumes from one fast read-only grouped `SELECT` the user runs on production: one row per outcome
bucket, plus an activity column such as last sign-in. Avoid per-row `EXISTS` on unindexed tables in it.
The counts decide the mechanism: a plan that looked right on paper would have added 34× the moderation
queue (user, 2026-11-12).

## A review correction is a principle, not a patch (2026-11-16)

When a reviewer corrects one instance (a duplicated list, half of a diff
journaled, a helper copied instead of reused), name the principle behind it
and sweep the whole diff for siblings before pushing again. A push that only
fixes the named line invites the next correction on its neighbour, and the
reviewer ends up leading the design.
"Kept for its callers" is a claim: list the callers from every consumer of
the published package, not only the monorepo, before relying on it.

## Prove a doctrine rule with blind probes (2026-11-27)

Before trusting that a new skill rule will fire, give fresh `scout` agents
ordinary tasks that carry the smell but never name the rule (a `throw`
guarding a status, a `commit()` method), and check each answer applies it.
Probes also review the rule's own examples: one found a transaction bug the
author's type-check and run had passed. Obvious cues prove only obvious cues;
name the subtle ones left untested.

## Open-ended "can we do better": switch to an outside review (2026-11-30)

Once a self-review round finds only polish, the next round goes to a fresh
read-only reviewer with the full diff and an explicit defect brief
(security, context loss, contract vs docs). It found a token leaking into
access logs that four self-review rounds had missed.
A defect the outside review finds outside the lines this PR changes goes to
its own PR. On 2026-12-01 a race found that way was amended into the PR
(+105/−13 → +153/−43); the user then asked for less code, and the PR went back
to the smaller version with the race proposed as a separate PR.
Re-running the same evidence under a stricter check confirms nothing new: report
it as "re-checked". "Confirmed" waits until someone was asked to refute it and
failed (2026-12-12: a claim reported confirmed that way lost six of ten items
to a refuter; see `test_retirement.md`).

## Get every number in a report from a command (2026-11-30)

Twice in one session a count was wrong: once by double-counting table rows
behind a loop, once by copying an old PR body's case count. Count with the
tool (`git diff | grep -c '^-.*it('`, a grep over the table) and keep the
command next to the number.

A substring count over an agent transcript also matches the context the
agent loaded (system prompt, pages it read). Count with the detector the
grader uses, saved beside the data, and cite the command next to the
number. 2026-12-03: a grep claimed 17 of 19 bypasses; the detector found 4.

A claim carries the scope of the sample it was measured on: "among the 200
most frequent domains it misses one", not "among pending requests it misses
one". A PR body once stretched a top-200 export to the whole queue
(2026-12-03).

## Parallel delegates that run jest take one worker each (2026-12-04)

Each subagent that runs jest gets a single worker and one spec per call:
N agents at the usual cap of 2 workers multiply the load the per-call cap
was meant to bound. Say it in each brief.

## Delegates that run tests share slot locks (2026-12-12)

Several delegates, each niced, still reached 6 test processes at once.
Each brief names a shared `flock <slot>.lock <command>` per test command,
one lock per pair of delegates, taken per run, never around a batch.
Hold a lock only while a test runs: a delegate waiting for the load to
fall inside its lock starved its sibling for 8 minutes.

## Long batch runs: native progress, at most half the machine (2026-12-11)

The owner watches long runs in omp's HUD and keeps using the desktop.
A run past a few minutes prints one progress line per item
(`shell_gotchas.md`), runs at most 2 parallel workers under
`nice -n 19 ionice -c 3`, and deletes scratch inputs per item (a 100-repo
clone set reached 25 GB). Make it resumable: skip items whose result file
exists, and write each result through a temp file and a rename.

## Predict a saving from the distribution, not one run (2026-12-11)

A predicted CI saving set from one job log missed by half: that run's
30 s step sat at the top of a 15–31 s range whose median was 18 s.
Pull at least 10 runs (step timestamps from `gh run view --json jobs`)
and write the prediction against the median and range.
