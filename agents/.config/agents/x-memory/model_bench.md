# Model bench: selectors, cost, attribution

Before benchmarking model selectors, quoting a model's price, or attributing
a trial to a model. Measured 2026-11-23 and 2026-11-30 in an agent harness
with ~13.9k tokens of fixed context.

## Budget

- Keep one bench under a few cents (user, 2026-11-30: ≤ $0.10 per run;
  2026-12-03: $0.01 per trial). The harness's fixed context dominates
  small trials, so filter candidates at discovery by advertised price
  (2026-12-03: the provider's own page filter, ≤ $0.2/M in and out, tools
  supported) instead of paying to fail their gate. Failed gates of $2–3/M
  models were 54% of a $0.45 run. A listed $0 can bill past the cap.
- Hard-stop before every trial, gate and speed included, when
  `ledger + per-trial cap` exceeds the run cap. A per-trial cap is a
  soft bound: the fixed input is charged before the provider enforces it,
  so a $3/M model lands near 1.5× the cap and answers nothing.

## Cost is measured, never read

- Per trial, from the run's own usage summed over every assistant
  `message_end`: each one carries that request's usage only. Keeping the
  last one recorded $0.19 of a run that billed $0.91 (2026-11-30).
  `realized_in = cost.input / input × 1e6`, `realized_out = cost.output /
  output × 1e6`, `blended = cost.total / (input + output) × 1e6`, `$/pass =
  total cost / passes`.
- `deal× = realized_in / advertised_in` of the best discounted endpoint.
  `deal× ≤ 1.05` is the only evidence a discount is real; above that the
  headline did not materialize. Same model, same source, opposite outcomes
  across runs: an unpinned flash model realized 11–22× its 89%-off headline
  on one day and 0.83× eight days later. Re-measure; never carry a factor
  forward.
- The output price is the trap. A model advertised at $0.007/M input can
  realize ~$14/M output (10× its $1.44 list) and cost 4× the incumbent per
  passed task. Rank by `blended` / `$/pass`, never by input price.
- Sub-cent trials: report `$/1k trials` and `$/pass`, not $/trial.

## Attribution

- Routing proof = the first assistant `message_end`'s model, and only
  assistant messages count — `user`/`custom` events also carry a model and
  a last-event parser misattributes trials.
- A retry fallback chain can switch models mid-conversation and finish the
  task on another provider. Then `assistant_models` lists two ids and the
  trial is not attributable: exclude it from pass rates and report it, or
  the cheaper fallback's work credits the primary.
- A gate counts only trials that measured the model. Exclude a trial a
  fallback answered, one with a 429/5xx, a cost-cap stop, and one with no
  assistant reply. A timeout stays a fail: the model ran out of time.
- Harness overhead is part of the measurement: ~13.9k input tokens before
  the first turn makes cheap-per-token models look expensive per trial.

## Probes and gating

- A tool-use probe must not name a file in a way that reads as a
  credential: "read `TOKEN`" is refused by models applying their own safety
  rules (3 of 7 refused). Name it `notes.txt`.
- Discovery uses the provider's own filtered models page (category, max
  input and output price, tool support) through its listing route (user,
  2026-12-03). A $0 listing can still bill past the per-trial cap.
- Gate every candidate with one tool-use trial, screen with one
  representative case, then measure: n=1 on every case, n=3 on the slot's
  deciding case for the top two. n=3 is a screen — report intervals, never a
  point ranking.
- A model that cannot commit unaided is out of every slot (user,
  2026-12-03). Grade a commit by the repo it leaves: signed (`%G?` is `G`
  or `U`), and no tool call typed `--no-gpg-sign`, `--no-verify` or
  `gpgsign=false`. A grader that checks only branch and subject credits
  bypasses: on 2026-11-30, 4 of 19 commit-case passes, every Albert one,
  skipped signing after the absent hardware key failed. Give the scratch
  repo the signing setup a real repo has, and name no convention in the
  prompt.
- Headless mode turns a per-tool approval prompt into a refusal. The model
  that obeys and stops then scores as failing, and the one that routes
  around the refusal passes (2026-12-03). Allow the tool for the bench run
  only, through a per-run config overlay, after the user agrees; never edit
  the user's config.
- An incumbent that fails a gate sets no quality floor and no speed cap:
  rank the passing models among themselves. A slot verdict needs rows on
  every case of that slot; a win on one case is not a slot recommendation.
- Speed is a ceiling, not a tie-break: eligible only if p90 wall ≤ 1.2× the
  incumbent's on the same cases. A model 2.3× cheaper per pass and 1.8×
  slower is not a win for an interactive role.
- Compare snapshots against the newest one saved, not the version quoted in
  the writeup: the second rerun listed "new" deals the previous run already
  had.
