# DeepSeek aliases on OpenRouter (cheap/fast tier)

Normative (user decision 2026-10-27): `~deepseek/deepseek-flash-latest` is
the standard cheap/fast tier for agent work — omp read-only subagents
(`task.agentModelOverrides`, see the local `omp.md` page) and the opencode
default model. The `~` prefix is OpenRouter's vendor-prefixed floating
alias: it tracks DeepSeek's newest flash/pro revision automatically.

Tradeoffs accepted with that choice:

- **Silent drift.** When DeepSeek ships a revision, behavior changes with
  no config diff. Fine for scouts/exploration; when bisectability matters
  (edit agents, reproducible checks), pin instead — e.g.
  `deepseek/deepseek-v4-flash-0731`.
- **Alias pricing can be blended or stale.** omp's catalog showed
  `~pro-latest` at $8/M output while the pinned `v4-pro-0813` row is
  $1.98/M. Verify real spend on a first dispatch before trusting a
  catalog number.
- Exploration is output-heavy (transcripts, file:line tables), so the
  in/out price ratio matters more than input price when picking the tier.
- Pro tier buys nothing for location/scout work; escalate per-slice, not
  by default.

## Measured price realization (2026-11-23, rechecked 2026-11-30)

A 116-trial bench inside an agent harness (≈13.4k-token fixed overhead)
separated advertised from billed price. `deal×` = realized $/M input ÷ the
advertised endpoint price:

- Unpinned `deepseek/deepseek-v4-flash` advertised $0.01456/M input on a
  provider with 89.6% off; it realized 11–22× that, ≈$0.28–0.32/M, because
  routing landed on a non-discounted endpoint. The factor varied per run.
- `tencent/hy4-flash` (50% off) and `qwen/qwen3.7-flash` (list) realized
  exactly 1.00×. A discount is an endpoint property, never a model property.
- `~deepseek/deepseek-flash-latest` passed the locate and multi-step fix
  cases 4/4 and the commit case 2/4 at $0.00014–$0.0019 per trial; the two
  cheapest-per-token unpinned models failed locate.
- Rule: budget from reported `cost.total` and the routed provider, not the
  catalog headline. `deal× ≈ 1` is the only evidence a discount is real.
- Recheck 2026-11-30: the same unpinned flash realized 0.83× its advertised
  $0.0456/M input — routing landed on the discounted endpoint that day — so
  a realization factor belongs to the run, not the model. Re-measure before
  each tier decision. A 90%-off card ($0.01/$0.04) and a 50%-off one
  realized 1.00×, while a $0.007/M headline model realized ~$14/M output
  (10× its own list). Rank by blended $/M or $/pass, never input price.
  Method and budget: `model_bench.md`.

## Routing an edit to the cheap tier (omp 18.18.9, verified 2026-11-13)

Descriptive.

- The bundled `sonic` agent resolves the `smol` model role, so it is the
  route for mechanical edits on the cheap tier. The generic `task` agent
  stays on the main model unless `task.agentModelOverrides.task` names a
  role or `task.prewalk` hands off to `@smol` at the first edit.
- A per-call `model` on `task` fails preflight while
  `task.perCallModel: off` (the shipped default).
- Proof of what ran is the subagent transcript's `session_init` model,
  never the agent's own answer: asked for its model id, a `sonic` worker
  replied with its agent name.
