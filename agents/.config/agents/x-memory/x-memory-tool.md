# x-memory CLI usage

## Lookup order

Before re-deriving a fact, walk the tiers in order and stop at the first hit:

1. **Project wiki** — `<project>/.agents/x-memory/index.md`, then the page it
   routes to.
2. **Global wiki** — `~/.config/agents/x-memory/index.md`, then the page it
   routes to.
3. **Machine-only wiki** — `~/.local/share/agents/x-memory/index.md`, then the
   page it routes to. Key paths, serials, hostnames, drive letters and private
   repo names live here. The folder is machine-local: another machine has its
   own pages there, or none.
4. **Session history** — `x-memory sessions query [<search>] [--project <dir>]
   [--scope project|global]`. Returns ranked session leads, each with its
   source tool, id and date.

An entry may point at a subfolder's `index.md` instead of a page: follow it the
same way, one level deeper, and stop at the first page that answers.

Done when a page answers the topic, or the question is reduced to session
leads you have opened and read. A lead is not a fact: read the session before
acting on it.

## Coverage (verified 2026-11-03)

Claude Code, opencode and omp are all indexed in one store — `sourceTools` in
`x-memory/src/reducer.ts`. omp publishes no session-list command, so
`x-memory/src/omp_source.ts` reads
`~/.omp/agent/sessions/-<project-path>/<timestamp>_<uuid>.jsonl` directly.
The slug encodes canonical cwd: `-` + home-relative path, `-tmp` +
temp-relative path, or `--<absolute-path>--` (omp 19.2.1).

Index files: project scope is `<project>/.agents/x-memory/index.db`, global
scope is `$XDG_CACHE_HOME/x-memory/index.db` (empty until a global index run
populates it). `pin` and `reject <entry-id>` curate results, both
`--scope`-aware.

## Reindex before trusting an empty session result

An empty `sessions query` is not proof of no history: the index may be stale,
or never built for that project. Run `x-memory index --project <dir>`, then retry.
`--tool` defaults to `claude-code`, so pass `--tool opencode` and
`--tool omp` as well to refresh every source; `--rebuild` discards and
rescans that tool's store.

An empty omp result for a nested project can be a slug bug, not "no
history": before 2026-12-01 the indexer used only `-<basename>` while omp
19.x writes `-<path-under-home>`. Reindex after fixing the slug before
concluding there are no sessions.

## Self-Improvement Memory (SIM)

The harness is everything that steers an agent: skills, rules (`AGENTS.md`
included), hooks, advisor checks. SIM records why each harness edit was
made and what it did, grouped by the recurring problem it targets, so the next
editor, on a new model or harness, does not repeat a failed attempt or strip a
fix whose purpose it cannot see. Method from Yu et al., *Self-Improvement
Memory Enables Continual Recursive Self-Improvement*
([arXiv:2611.18856](https://arxiv.org/abs/2611.18856)).

A SIM event is an edit meant to change agent behaviour after an observed
failure: a rule, a skill step, a hook, an advisor check. A fact update to a
wiki page is not one, and neither is a preference the user dictates with no
failure behind it: neither has an outcome to observe.

Before such an edit, run `x-memory query [<search>]`. It reads both
scopes and prints whole problems with every attempt and observation, never a
truncated list: the paper found the full record beats root causes alone. Then:

1. Treat an entry as prior experience, not a rule: a different edit stays open.
2. Check the date, model and harness behind each attempt; weigh its evidence
   less when both model and harness differ from yours.
3. Start from an existing problem when it explains the current failure; open a
   new one only when none does.
4. Revise, replace or remove an earlier edit when new evidence warrants it;
   revisit a direction already tested only with new evidence.

After the edit lands, record it, prediction and how it will be seen included,
before any outcome is known:

```
x-memory record <P#|G#> --what <edit> --why <rationale> \
  --predict <what it should fix> --check <how a later session will see it> \
  --model <your model> [--harness <tool>] [--file <path>]...
x-memory record --new <problem> [--scope project|global] ...same flags
```

An id appends an attempt to that problem; `--new` opens one, and only after
`query` showed none that explains the failure: reworded names are never
matched. When a later session sees the outcome, `x-memory observe <P#.#|G#.#>
fixed|missed|regressed <evidence> [--model <model>]` appends it, a miss or
regression included; the evidence names the run that produced it. Record only
edits that landed, never rejected drafts.

Ids carry their scope: `P` is the project file, `G` the global one, so
`observe` and `record <id>` need no `--scope`. Files are SQLite, writes run in
an immediate transaction, so parallel agents lose nothing: project scope
`<main checkout>/.agents/x-memory/sim.db` (a worktree writes to its main
checkout's file, which outlives `wt remove`), global scope
`~/.local/share/agents/x-memory/sim.db`. Both stay on this machine: by decision
(2026-11-29) the record does not travel with the harness yet.

To browse every x-memory database by hand, run `x-memory serve [--port 8001]`.
It serves this project's and the global SIM and session databases, read-only,
on 127.0.0.1: each table with a filter over all columns, plus a read-only SQL
page per database.

Two nudges keep this from depending on the agent reading the router: every
session-start hook (omp, Claude Code) injects one line with the SIM problem
count, up to three attempts still awaiting an outcome with their check plans
(so a session that sees one can `observe` it), and the query/record/observe
commands; in omp, the advisor Argus raises a Process concern when a run makes
such an edit with no `x-memory record` after the last one or no
`x-memory query` anywhere in the run, so a late query clears it. Verified
2026-11-29, omp 19.1.0
print-mode runs adding a rule to `AGENTS.md`: the router line alone triggered
nothing; with the hook line the agent queried and recorded unprompted; with
hooks off (`--no-extensions`) Argus raised the concern and the forced
continuation queried and recorded.

Design notes for the tool itself live in `x-memory/spec/` (start at
`README.md`).
