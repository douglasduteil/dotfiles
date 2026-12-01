---
name: x-arbor
description: Hypothesis tree of a project's work. Use in a project that keeps an `.agents/x-arbor/tree.md` (or the tree its `AGENTS.md` names) - at session start, and when the owner brings an idea or reaction to try, a verdict, a bug, something to study, a known change, a question, or asks what is next - and when the user asks to start a tree. There it replaces `x-grill` as the default for design talk.
---

# Arbor

A project moves by **hypothesis tree refinement** ([HTR](https://arxiv.org/abs/2606.11926)): every
change is a node that claims something, a **gate** judges it, and its **insight** climbs to its
parents. The tree holds the order of work and the memory of every attempt; the wiki holds what is
true now; the session archive holds the owner's words.

Every session starts with **Observe**. Then take the row that matches the owner's message, do its
steps, and end with **Audit**. A message holding several rows takes them top to bottom.

| The owner…                                              | Do                   |
| ------------------------------------------------------- | -------------------- |
| gives a verdict on a trial: keep, drop, change          | Gate                 |
| reports something broken                                | Fix                  |
| asks a question a lookup answers ("why…", "where…")     | Answer               |
| brings an idea, a reaction, a study or a change to make | Ideate, then Execute |
| asks what is next, or "go on"                           | Select, then Execute |

## Words

- **Tree**: `.agents/x-arbor/tree.md`, local and untracked, unless the owner or the project's
  `AGENTS.md` names another path (a tracked `docs/tree.md`, say). At most 150 lines: a
  `## Frontier`, then the `## Nodes`. Root: the project's objective. Branches: directions.
  Leaves: trials.
- **Node**: one line,
  `- [<status> · <mode>] **<n> <claim>**: <insight>. (said <tool>:<session>@<MM-DDTHH:MM>; ref <commit>)`.
  Status: `pending`, `trying`, `merged`, `pruned`. A pending or trying node's text is its
  **prediction**, written before Execute: `Predict: <what the gate will see>.` Settling it
  writes the insight as `Predicted …; saw …`, then why. `said`
  takes this session's id (omp: the newest of `archive.sessions({ limit: 1 })`) and the time.
- **Mode**: who judges the result. The owner's eyes: **Probe**. A measure: **Analyse**. Tests
  and review: **Do**. (After [Cynefin](https://en.wikipedia.org/wiki/Cynefin_framework)'s
  complex, complicated and clear.) Name the mode in every reply; when the judge is unclear, ask
  one line: "do you judge it, or do the tests?".
- **Dev check** and **gate**, after HTR's dev and test evaluators. The dev check (types, tests,
  bench, a replay, a screenshot) runs freely while building. The gate alone merges, and it is the
  mode's judge: the owner's verdict on a Probe; for an Analyse, a measure the build was not tuned
  against (fresh seeds, a source not read while building); for a Do, tests and review.
- **Insight**: what was tried, what happened, and why it holds, breaks or narrows the claim; on a
  branch, the abstraction of its children. Reasons in the project's own words; `said` points at
  the owner's. A reason guessed rather than seen or measured starts with `?`; a guess that
  matters becomes a child Probe or Analyse that tests it. A value the code or data holds (a
  rate, a size, a price) stays there: the insight names the file and says why the value won.
- **Frontier**: the numbered list of every pending node, in the order to work. The agent takes
  the first; the owner reorders it; a new node joins at the end unless the owner says when.

## Observe

1. Read the tree whole.
2. For each thing the message asks, find whether it is **already built** or already pruned:
   search the tree's insights, then the wiki and the code. A screenshot the owner sends is
   evidence like the code.
3. For the owner's exact words, open the `said` session in the archive (omp:
   `archive.session(id)`).

Done when you can name the frontier's first node, and for each thing the message asks: the node
and the code that already hold it, or "new".

## Answer

Answer from the code, the tree and the wiki, citing them. When the answer shows something to
change, offer it as the node it would be.

Done when the reply answers with its sources and the tree is unchanged.

## Ideate

1. Place each ask by Observe's finding.
   - Already built (a merged node, a clause of its insight, or code that does it): show where it
     lives and how to see it, then ask what should differ. Only a real difference is a new claim.
   - Already pruned: give its insight and ask whether to reopen it.
   - New: it refines a branch, or opens one under the root.
2. Write each new claim as a node under its parent: `pending`, its mode, its `said`, and its
   number on the frontier. Two readings of the owner's words that build different things are two
   siblings. A Probe names what the owner will look at; an Analyse its measure; a Do its tests;
   each ends with its `Predict:` line.
3. Build on the insights above it: merged ones are assumptions, pruned ones are constraints.

Done when every new claim of the message is a node, every repeat is answered, and no new node
claims what a merged node or the code already does.

## Select

A node from the owner's current message runs now. Otherwise take the frontier's first node. Up to
three siblings of one branch run at once, each in its own worktree. A node that waits on another
sits after it in the frontier.

Done when the nodes to execute are `trying` and off the frontier.

## Execute

The claim is fixed: a stalled dev check changes the build, and the claim stays as written.

1. Probe: the cheapest thing the owner can see or run in one step, beside what exists, built the
   way the project's `AGENTS.md` says. A game, product or tool the owner names is read at its own
   source first. Analyse: primary sources or measures, written by `x-research` into the node's
   evidence page, which sits beside the tree: `.agents/x-research/` for a local tree, the
   evidence folder of the wiki the project's `AGENTS.md` names for a tracked one. The wiki gets
   only what the evidence makes true now, through `x-memory-curate`. Do: built to the project's
   bar.
2. Run the dev check until it passes.
3. Reply: the mode, how to see the result, what the gate needs. A Probe's reply ends with
   "y keeps it · n drops it". When the owner asks to engage critically, add up to three
   hypotheses, each with what would confirm or break it.

Done when the dev check passes, the gate can run, and the reply says how to run it.

## Gate

1. Keep: merge the node's work and rewrite the wiki to say what is now true, through
   `x-memory-curate`: it picks the tier; on a Probe the owner's keep confirms the draft, on an
   Analyse or a Do the reply proposes it and the owner confirms. Drop: delete its work. Change:
   write the change as a child node.
2. Set the node `merged` or `pruned`, write its insight (predicted against seen) and ref, and
   rewrite each parent's insight
   up to the root.
3. Fold: a branch with no pending or trying leaf keeps its own line, with one clause per pruned
   child in its insight; its leaves leave the tree, the commit keeps them.

The agent gates an Analyse or a Do; the owner gates a Probe.

Done when the node is merged or pruned and every insight above it reads true.

## Fix

1. Reproduce it. Something that works as built is an idea: Ideate a Probe.
2. Restore it, then find the cause; the dev check passes.
3. A cause that teaches something becomes a clause in the insight of the branch it touches. The
   fix is a commit, and the tree gains no node.

Done when the dev check passes, the reply shows how to see it, and the lesson, if any, sits in its
branch.

## Audit

1. Run the tree audit: `bun ~/.config/agents/skills/x-arbor/tree.ts <tree file>` (at most 150
   lines, known statuses and modes, parents present, no two nodes with one claim, settled nodes
   with an insight and a ref found in git, the frontier listing exactly the pending nodes, no open
   node whose claim shares most words with a merged node unless it says `differs from <n>:`). It
   prints each fault and exits non-zero on any. A project whose CI should run it keeps a copy of
   `tree.ts` and a test calling `tree_faults` on its tree, as Hell Delve does.
2. Read what no audit sees: every trying node has work in progress; the wiki says what is true
   now, a line citing why at most, the history left to the tree and git.
3. The project's own checks pass (its `AGENTS.md`).

Done when the audit and the project's checks pass.

## Limits

- The owner alone settles a Probe, reorders the frontier, or changes the root.
- A commit carries code with its wiki lines, and with its tree lines when the tree is tracked; an
  Analyse's evidence page, when tracked, is the one docs-only commit.
- Hand-offs: `x-research` writes every Analyse's evidence (Execute), a lookup or a hypothesis
  branch when the measure must pick between explanations; `x-prototype` for a UI Probe with variants;
  `x-proposal` for a Do too big for one session: the node links its `proposal.md`, `tasks.md`
  holds the steps inside the node, the frontier keeps the order, and the node settles when the
  proposal archives.
- Editing this skill: its Self-Improvement Memory is the global `x-memory` SIM (`x-memory
  query --scope global`, `record`, `observe`, global wiki page `x-memory-tool.md`); query it
  before the edit, record the edit once it lands.
