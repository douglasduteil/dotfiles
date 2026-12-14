---
name: x-writing-for-agents
description: Writing what an agent reads cold - a skill, an AGENTS.md/CLAUDE.md line, a rule, a wiki page, a proposal or handoff. Use before creating or editing one.
---

# x-writing-for-agents

An agent reading your document has no memory of why it exists. It does what the words make likely, not what you meant. Write so that every run takes the same path.

Work the five steps in order. When the document is a skill, also read [SKILL-MECHANICS.md](SKILL-MECHANICS.md) at steps 1 and 2.

## 1. Home

Pick the one place this meaning lives:

- A fact the environment already holds (a script, a config value, `--help`, the directory layout): leave it there and point at it. A copy goes stale.
- A rule that binds across projects: a global wiki page, reached from its router line.
- A rule for one repo: that repo's `AGENTS.md`, or a page under `.agents/x-memory/`.
- A procedure the agent runs: a skill, in the home [SKILL-MECHANICS.md](SKILL-MECHANICS.md#where-it-lives) picks.

When the meaning already lives somewhere, edit it there and point to it from here. Saying it twice makes it louder than it should be, and the two copies drift apart.

Done when you can name the single home and every line that points at it.

## 2. Trigger

The trigger is the line an agent always sees and decides from: a skill's `description`, a router entry, an `AGENTS.md` bullet. It controls *when* the material loads; the body only controls what happens next.

- Lead with the word the user and the codebase already use for the situation.
- One phrase per distinct case. Synonyms for the same case go.
- Only what decides loading. The body already says what the material is.
- It loads on every turn of every session, so each word costs on every turn (skill listings alone are about 7k tokens of a session's fixed overhead: dotfiles `.agents/x-research/4-context-cost-reduction.md`).

Done when each case the document handles has exactly one trigger phrase, and nothing in the line is there to describe. A hand-only skill (`disable-model-invocation: true`) has no trigger: its description is a one-line summary for the human, and this step ends there.

## 3. Body

Write steps, not essays: a rule framed as a step the agent runs gets followed, the same rule as prose gets skimmed (dotfiles `.agents/x-research/1-model-capability-vs-framing.md`).

- **Steps** go in order, each closing on a `Done when` the agent can check. A loose bar ("context gathered") ends the step early; a demanding one ("every caller listed") makes the agent dig.
- **Reference** (rules, definitions, tables) sits below the steps or in a sibling file. Inline what every path needs; move what only one path needs into its own file and link it from the step that needs it.
- Keep a concept's definition, rules and caveats under one heading.
- **Leading words**: name a behaviour with one word the model already knows (*tight* loop, *red* test, *frontier*), then reuse that word. It replaces a sentence each time.
- **Say what to do.** A ban names the very thing it forbids, and the model half-reads it as a suggestion. State the target behaviour; keep a ban only for a hard guardrail, next to the behaviour that replaces it.
- A first-match list (take the first that fits) keeps each exception inside the condition it limits. An exception written below the list arrives after the reader has already matched.

Done when every step has a checkable `Done when`, and no reference sits between two steps.

## 4. Prune

Read each sentence and cut it whole when it:

- tells the model what it already does by default (test: would a run go differently without it?);
- repeats a meaning held elsewhere (step 1);
- copies what the environment can answer in one lookup;
- no longer matches the code or the world it describes;
- explains rather than steers.

A word too weak to beat the default (*careful*, *thorough*) is pruned the same way, or swapped for a stronger one (*relentless*, *exhaustive*).

Done when every surviving sentence would change a run if removed.

## 5. Prove

Run the document on a real task from the session history (`archive` or `x-memory sessions query`), in a fresh session or a subagent that has only the document. Check that it reaches the material at the right moment, follows the steps, and ends where `Done when` says.

When the edit answers an observed agent failure, it is a SIM event: run `x-memory query` before the edit and `x-memory record` after it (global wiki `x-memory-tool.md`).

Done when one replay ran clean, or its miss is recorded with the next attempt named.
