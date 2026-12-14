# GitHub CLI and guards

## Reading a PR's reviews

Read reviews and inline review comments with `read pr://<N>`: omp 19.2.1
renders both by default. `gh api` is denied by a guard; on 2026-12-01 a draft
went out without the reviewer's comments because the agent tried it there.

## Opening an issue

`gh issue create` is denied by a guard (2026-12-09). Write the title, labels
and body to a file, hand them to the user, and link the issue once they send
its number. Never retry the call another way.

## Reading CI timings and logs

Step timings: `gh run view <run> --json jobs` (start/end per step).
Job log: `gh run view <run> --log --job <job-id>`, run inside the
clone; outside it fails with `failed to determine base repo`.
`gh api …/actions/jobs/<id>/logs` is denied by a guard (2026-12-11).
`gh run list --commit <sha>` matches only the full 40-character sha: a
short sha returns no run, so an `until … | grep -q .` wait never ends.
Pass `$(git rev-parse <sha>)` (gh 2.106.1, 2026-12-12).
