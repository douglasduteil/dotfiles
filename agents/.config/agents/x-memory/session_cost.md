# Session cost (Claude Code, Claude Pro)

## Normative

- Cost scales with **context × turns**: every turn re-sends the whole
  conversation, CLAUDE.md and every file the agent read. A one-line question in
  an old session still pays for the whole conversation. `/clear` between
  unrelated tasks.
- Fix model and effort at session start. Switching either mid-session discards
  the prompt cache and reprocesses everything; same for plugin toggles, denied
  tools (with tool search off) and Claude Code upgrades.
- Fixed per-session context is charged on **every** request: skill listings
  (each enabled plugin's descriptions), instructions files, memory injections.
  Trim it before adding more.
- Explore in subagents; their context never enters the main conversation.
- Compact at task boundaries, not mid-task. Abandoning a path → `/rewind`
  (truncates to an already-cached prefix), not `/compact`.
- A router read at session start never accumulates. Append-only entries (dated state
  lines, a summary per resolved ticket, a list of every file) go to a history page that
  the router marks "never read at session start". A check caps the router's line count
  so the habit cannot regrow it. Seen 2026-11-20: a project wiki's index plus its map
  came to 120 KB (~30k tokens) before any work; after the move they came to ~9 KB.

## Signals

- Claude Pro meters **windows, not dollars**: a 5-hour session window and a
  weekly window with a fixed per-account reset. `cost.total_cost_usd` is
  list-price arithmetic, explicitly not billing for subscribers.
- Only the status line payload carries the plan percentages:
  `rate_limits.five_hour.used_percentage`, `rate_limits.seven_day.used_percentage`,
  alongside `context_window.used_percentage` and `prompt_cache.warm`. Hooks and
  OpenTelemetry carry no plan metric.
- `~/.claude/statusline.sh` warns once per session per threshold: context 60%,
  5h window 50% / 80%, weekly 70%, cache cold.
- omp: `session.warnCost` / `session.maxCost` (or `--warn-cost` / `--max-cost`);
  `omp stats --summary` and `omp usage` for the retrospective view.
- omp `session.maxCost` stops a subagent mid-run: a reviewer spawned near the cap failed after 3 min with "Cost cap reached" and an empty output. Check spend (`omp stats --summary`) before spawning the last delegate of a long session (2026-12-11).
- Sources: https://code.claude.com/docs/en/costs,
  https://code.claude.com/docs/en/statusline,
  https://code.claude.com/docs/en/prompt-caching (consulted 2026-10-29).

## Measured 2026-10-29 (this machine; Claude Code 2.1.309, omp 18.13.1)

- Fixed overhead: **30,212 tokens** in the first request — tools 5.6k, system
  1.3k, skill listing 7.0k (5.6k third-party plugins, 1.2k own), instructions
  4.6k, memory injection 2.4k.
- 378 omp sessions: 3.79B tokens, $1,026 API-equivalent, mean $2.72, max $40.9.
  Cost split: cache read 53%, cache write 29%, output 16%, fresh input 1.4%.
- Tool cost share: bash 49%, read 24%, edit 15%, grep 9%. Longest sessions ran
  174–210 requests over 148k–181k context.

## Gotchas

- `jq '.x // empty'` returns empty when `.x` is `false` (`//` treats `false` as
  absent). Test booleans with `== false`, or a cold-cache check never fires.
- `notify-send` is absent on this WSL host; the status line falls back to a
  Windows toast through `powershell.exe` (~0.3 s per toast).
- omp 19.0.0 (2026-11-20): `edit` refuses to CUT lines it has not displayed, so moving
  a long block verbatim costs a full read of it. Hand large moves to a subagent so that
  read stays out of the main context.
- omp 19.4.4 (2026-12-12): when the session cost cap (`session.maxCost`) is reached,
  each running subagent parks with "Cost cap reached" and no report. After raising the
  cap, a broadcast to `agent://all` reaches only agents still live; revive a parked one
  with a direct `write agent://<name>`. Shell jobs it started keep running meanwhile.
