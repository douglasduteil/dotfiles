# Memory index (global)

This file is a **router**, not a summary. Read it once, follow the links that
match the current task, skip the rest. Do not read every page on every turn.

Add a page below only when there is something worth preserving. Prefer
extending an existing page over creating a new one.

This file is public: it keeps the essence of a lesson, with machine-bound
values replaced by their role. Machine-only pages — key paths, serials,
hostnames, drive letters, private repo names — live in
`~/.local/share/agents/x-memory/` and are routed by the `index.md` there; none
of them is listed below.

## Pages

- [Glossary](glossary.md) — before reusing a wiki word in a new page or skill, or when two pages seem to mean different things by a tier, a scope or a lead.
- [JS/TS tooling gotchas](js_tooling_gotchas.md) — before using a Bun runtime API (`serve`, `WebView`, `markdown`, dev server), shiki on Bun's markdown output, Vite with `@hono/vite-dev-server`, saving a screenshot or checking a copy button in omp's browser, Sentry, typescript-mcp diagnostics, a tool that imports `typescript` on TS 7, a supertest agent against an app with `Secure` cookies, a default import that is `undefined` only under ts-jest, calling jest's `runCLI` several times in one process, a long-lived process starting mongodb-memory-server instances, a non-ASCII character inside `String.raw` under Bun, a `package.json#imports` alias pointing outside its package, omp's `lsp` in a worktree, or an omp `ast_edit` rewrite. TypeScript preferences live in the `x-ts-constitution` skill, not here.
- [Lean 4 gotchas](lean.md) — before modelling JS or machine arithmetic in Lean, or trusting a `bv_decide` proof.
- [DSFR](dsfr.md) — before using a DSFR `fr-icon-*` class or loading DSFR stylesheets.
- [htmx](htmx.md) — before adding `hx-get` to a container, relying on an ancestor's `hx-*` attribute, writing an `htmx:confirm` or `htmx:after:swap` listener, or debugging a second request, a reset state or a dead button after a click.
- [Code style preferences](code_style.md) — before writing any comment, and for general conventions (alpha ordering, branch/PR shape, CI pinning, config validation, Intl for user-facing formatting) that apply across projects unless opted out.
- [x-memory CLI usage](x-memory-tool.md) — before any memory lookup: the four tiers, lookup order, and what an empty result does not prove; before changing a rule, skill step, hook or advisor check after an observed agent failure, to read and then append its Self-Improvement Memory (`x-memory query`).
- [Subtle rule shapes](state_and_draws.md) — before writing a rule that tracks a milestone, a best-so-far, or a random pick from a table.
- [Testing preferences](testing.md) — proof order (types first, tests last); before writing, planning or reviewing any test, before proving a refactor changed no behaviour, before judging a review lead or a measured rate, and before running any jest-backed test command (worker cap, mongodb-memory-server on NixOS).
- [Integration and e2e assertions](integration_tests.md) — before writing or reviewing an integration/e2e assertion, setting up a fake (IdP, client, mailer) for one, writing a test-harness reader or default, or trusting a green or red e2e run.
- [Retiring a test covered from above](test_retirement.md) — before deleting a test because a higher-level test covers it, proving such a deletion with mutants, making such a pass faster, or trusting a script's "killed" verdict.
- [npm preferences / quirks](npm.md) — allowScripts advisory-only status, before relying on npm's script-approval mechanism.
- [Agent commits](agent_commits.md) — before ANY commit or push (plain `git commit` / `git push`, signed by git config, main session included), before a fork commits, when a commit's author or signature looks off, when using the eval `commit` namespace, or when deciding whether plain git is enough.
- [Git / PR workflow preferences](git_workflow.md) — before naming a branch, committing, pushing, splitting a mixed diff, or writing a commit or PR body; includes the `wt` (worktrunk) worktree routing.
- [GitHub CLI and guards](github_cli.md) — before reading a PR's review comments, reading CI step timings or job logs, waiting on CI runs for a commit, or opening a GitHub issue from an agent (guarded `gh` subcommands).
- [Docker build cache in GitHub Actions](docker_ci_cache.md) — before caching docker/compose image builds in GitHub Actions, or judging what a warm build cache will save.
- [Stacked PRs](stacked_prs.md) — before opening a PR on another PR's branch, pushing to a branch stacked on an amended PR, or replaying sibling PRs after their shared base merged.
- [Rebase audit](rebase_audit.md) — when the user asks to rebase a branch onto `main`, before the rebase and before pushing it.
- [Guard config edits: tmp-script procedure](guard_config_edits.md) — the moment a guard blocks a config edit or any command naming a guarded path; also before proposing to verify such a file.
- [DeepSeek aliases on OpenRouter](deepseek_aliases.md) — before picking a cheap/fast model tier for agents or subagents.
- [Model bench](model_bench.md) — before benchmarking model selectors, quoting a model's price, budgeting a bench run, or attributing a trial to a model.
- [Secrets: ask, never extract](secrets.md) — before reading any credential/token/config store, and the moment a task is blocked on a missing or tool-blocked credential (API token, key, password). Ask, never hunt.
- [Agent security incidents](incidents.md) — before loosening any guard (deny pattern, permission, hook), and when a guard blocks you and the next move feels like a workaround.
- [Delivery / orchestration methodology](delivery_methodology.md) — before orchestrating multi-step work, delegating to subagents, choosing task granularity/sequencing, letting several delegates run tests at once, answering a repeated open-ended "can we do better", putting a count in a report, or starting a batch run longer than a few minutes.
- [Session cost: Pro windows, statusline signals, context levers](session_cost.md) — before designing cost/usage notifications, trimming agent context, or when a session is getting expensive.
- [opencode plugin API version gotchas](opencode_plugins.md) — before writing or wiring any opencode plugin or hook.
- [Browser rendering performance](web_perf.md) — before measuring page CPU, blaming compositing, or debugging Canvas 2D artifacts.
- [Browser screens](browser_screens.md) — before writing, debugging or proving a `requestAnimationFrame` screen: frame-loop death, an entity added mid-state, and the harness that lives outside the repo.
- [Nix packaging](nix_packaging.md) — only when packaging a Go binary via `buildGoModule`, or pinning an external binary into a flake profile.
- [Shell gotchas](shell_gotchas.md) — before writing separators or `=`-prefixed words in a command that may run under zsh, `set -e` / `export` in a shell the harness keeps across calls, waiting on a pid (`$!`, `pidwait`, `tail --pid`) or timing with `date +%s%3N` in omp's bash, giving a long background job a progress widget or `notify` in omp, or cloning with `--shallow-since`.
- [HDMI capture from WSL2](hdmi_capture_wsl.md) — before viewing another computer's screen through a USB HDMI capture card on a WSL2 machine.
- [Postgres data migrations](postgres_migrations.md) — before writing a data-changing migration (node-pg-migrate transaction model, planner traps on unnest/CTE, PGlite smoke testing).
- [Postgres planner traps](postgres_planner.md) — before filtering on `expr = ANY(constant list)`, adding a predicate to a hot list query, or handing the user a query to run on production.
- [ffmpeg expression gotchas](ffmpeg.md) — before writing an `aeval`/`aevalsrc`/`geq` expression whose size grows with the input (one term per event), or when an ffmpeg graph plays slower than real time.
- [yt-dlp gotchas](yt_dlp.md) — before using `--print-to-file`, `--print` with a download, or reading artist/track metadata from a video.
- [Audio analysis gotchas](audio_analysis.md) — before trusting a BPM from a beat tracker, or building effects on its beat grid.
- [Max for Live gotchas](max_for_live.md) — before building or debugging a Max for Live device: undo steps from parameter writes, `live.remote~`, load-time bangs, linking device copies, `[change]` on floats, merging a device saved from Max's editor, setting a `textbutton` label, comparing loudness between device copies.

## Cross-references

- Project-tier memory: `<project>/.agents/x-memory/index.md`
- Machine-only memory: `~/.local/share/agents/x-memory/index.md` (read after this router misses)
- Session-history search: `x-memory` CLI (`x-memory sessions query --project <dir>`)
- Curated-memory convention: see shared user-level `AGENTS.md`
