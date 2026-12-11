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

## omp's bash: `$!` is virtual, `pidwait` takes a pattern (omp 19.4.4, 2026-12-11)

omp's bash tool runs an embedded shell. There `$!` is a virtual id
(`1073742248`) that `ps` does not know, so `pidwait $!` and `tail --pid=$!`
return at once. Wait on a child of the same call with `wait $!`.
procps `pidwait` takes a name pattern, like `pgrep`: `pidwait <pid>` exits 1
at once even for a real, live pid. Use `pidwait -f '<pattern>'`, or
`tail --pid=<pid from ps> -f /dev/null`. For a file, `fswatch -1 <dir>`
returns on the write.
A detached subshell of builtins only, `( (sleep 1; echo x > f) & )`, never
ran: `f` was never written. The same detach of an external program ran.
