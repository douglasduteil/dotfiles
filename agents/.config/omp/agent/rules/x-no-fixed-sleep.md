---
description: Wait on a condition or the harness, never a guessed sleep
condition: '"command"\s*:\s*"(?:(?:[^"\\]|\\.)*?(?:;|\\n)\s*done\b)?(?:(?!(?:;|\\n)\s*do\b)(?:[^"\\]|\\.))*?(?:\b|(?<=\\[nrt]))sleep(?:\s|\\[nt])+(?:[5-9]|[1-9][0-9]|[0-9.]+[mhd]\b)'
scope: "tool:bash"
interruptMode: tool-only
repeatMode: always
---

This call pauses on a guessed `sleep N` (5 s or more) outside a wait loop. A guess wastes the gap or reads a half-done state. Wait on the thing itself:

- A command you would detach with `&`, `nohup` or `setsid`: run it without them as its own `async: true` bash call, one call per command; its result arrives when it exits.
- A server: `name` + `ready: {port: N}` or `ready: {log: "<regex>"}`.
- A process you started in this same call: `wait $!`. `$!` is a virtual id in this shell; never pass it to `pidwait` or `tail --pid`.
- A process you killed: `timeout 10 pidwait -f '<command pattern>'` (`pidwait` takes a pattern, not a pid), or `timeout 10 tail --pid=<pid from ps> -f /dev/null`.
- A file appearing or changing: `timeout 300 fswatch -1 <dir>`; other state: an `async: true` call running `until <check>; do sleep 2; done` with a finite `timeout`.
- CI: `gh run watch <id> --exit-status` or `gh pr checks <N> --watch`; right after a push, first `until gh run list --commit <sha> --json databaseId -q '.[0].databaseId' | grep -q .; do sleep 3; done`.
- A page: the browser's wait-for-selector, not a pause before a screenshot.

Any other fixed pause (`perl` or `python` sleep, `read -t`, a loop that checks nothing) is the same guess. If nothing observable marks the end, resend the call unchanged: this rule does not fire on the retry it caused.
