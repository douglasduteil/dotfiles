# Shell gotchas

## zsh: a word starting with `=` is a command lookup (zsh 5.9.2, 2026-11-05)

EQUALS expansion turns `=cmd` into the path of `cmd`. `echo ===` therefore
fails with `zsh:1: == not found` (exit 1) and stops a `&&`/`;` chain mid-way.
Agent tools that run with a pty use the login shell, which may be zsh.
Use `---` or quote it (`echo "==="`) for output separators.

## Persistent agent shells keep `set -e` and exports (2026-11-30)

A harness bash tool that keeps one shell across calls keeps its options too:
`set -e` from a commit step made later calls stop silently at the first
non-zero `grep`, printing nothing. Put `set -e` in a subshell `( set -e; … )`,
or start the next call with `set +e`.

Exported variables persist too: `export TS_NODE_TRANSPILE_ONLY=1` from one
call made a later `jest` run fail to parse `jest.config.ts` (TS5110). Set the
variable per command (`VAR=1 cmd`) or `unset` it afterwards (2026-11-30).

## `cd` into an empty variable stays put (bash 5, 2026-12-09)

`cd "$dir"` with an empty `$dir` succeeds and leaves the shell where it was,
so the next command runs in the wrong checkout: a cherry-pick meant for a
worktree landed in the main checkout. Write `cd "${dir:?}" &&` so an empty
value stops the chain.

## omp's bash: `$!` is virtual, `pidwait` takes a pattern, `date` ignores `%3N` (omp 19.4.4, 2026-12-11)

omp's bash tool runs an embedded shell. There `$!` is a virtual id
(`1073742248`) that `ps` does not know, so `pidwait $!` and `tail --pid=$!`
return at once. Wait on a child of the same call with `wait $!`.
procps `pidwait` takes a name pattern, like `pgrep`: `pidwait <pid>` exits 1
at once even for a real, live pid. Use `pidwait -f '<pattern>'`, or
`tail --pid=<pid from ps> -f /dev/null`. For a file, `fswatch -1 <dir>`
returns on the write.
A detached subshell of builtins only, `( (sleep 1; echo x > f) & )`, never
ran: `f` was never written. The same detach of an external program ran.
The same shell runs `date` as a builtin (`type -t date` prints `builtin`), and
that `date` ignores the width in `%3N`: `date +%s%3N` prints 19 digits
(nanoseconds), so every `$(( $(date +%s%3N) - t0 ))` in a script yields
garbage. `bash script.sh` from the tool runs in-process too, so the script
inherits it (2026-12-12). For milliseconds use bash's own clock:
`t=${EPOCHREALTIME/[.,]/}; echo $(( t / 1000 ))`. Same reason, a daemon started
with `&` from such a script: have it write its own pid file, not `echo $!`.

## omp's bash: a job widget needs one line per item with its total (omp 19.4.4, 2026-12-11)

A background job gets a live widget (a meter in the HUD jobs pill) only
after about 15 s of steady output; omp's widget model builds the meter
from lines that state a total. A silent `xargs` batch, or a watcher
printing every Nth item, gets none. Print one line per finished item in
a fixed shape, `repo 42/100 done <id>`, and point `notify` at milestones
only (every 10th, failures, the end): too many matches switch notify off.
Bulk classification through eval's `judge_batch` shows its own done/total.
A `notify` regex is tested against every output line: `retire, [1-9]` matched
"0 retire, 77 keep" on each item. Anchor it on the number that matters
(`\b[1-9]\d* retire`), then check it against one ordinary line before the run.

## A fresh worktree has a cold jest cache (jest 29.7.0, ts-jest 29.4.9, 2026-12-12)

The first jest run in each new worktree recompiled everything, although the
same sources were cached for another checkout. Two such first runs side by
side, two workers each, reached load 36 on 16 cores and timed tests out at
5 s. Run the first jest of a new worktree alone, one worker; the next run of
the same specs took seconds.

## git clone --shallow-since fails on a quiet branch (git 2.56.1, 2026-12-11)

`git clone --shallow-since=<date>` aborts with
`error processing shallow info: 4` when the branch has no commit after
the date. Fall back to `--depth=1` when the window may be empty.
