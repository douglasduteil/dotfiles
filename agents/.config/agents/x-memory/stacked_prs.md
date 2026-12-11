# Stacked PRs


A PR opened with another PR's branch as base gets merged into that branch,
not `main` (a game-repo PR landed in its stack's base branch, 2026-10-02; one before).
Prefer opening against `main` and waiting for the base to merge; when a stack
is unavoidable, say "merge bottom-up, then retarget" in the PR body, and check
`gh pr view <base> --json state` before every push to a stacked branch.

A branch stacked on a PR that was later amended keeps the old copy of that
PR's commit; rebasing on `main` does not refresh it (2026-11-30). Detect with
`git range-diff main <pr-head> <branch>~N`; fix by replaying the last N
commits onto `<pr-head>` by hand, as [agent commits](agent_commits.md#replaying-a-stack-under-the-signing-alias)
describes: `git rebase` re-signs with the default key, not the alias's.

## Fan-out stacks (2026-12-09)

Several single-commit PRs on one base: once the base squash-merges, replay
each onto `origin/main` with `git cherry-pick -n <sha>` then
`git commit -C <sha>`. An uncommitted worktree takes `git stash`,
`git reset --hard origin/main`, then a plain `git stash pop`: `--index`
refuses on conflicts, while a plain pop leaves the markers and keeps the
stash until you drop it. Siblings that delete the same lines conflict; the
one that merges later drops them. Resolve a block meant to vanish with an
edit that cuts it: an empty `conflict://` write in omp 19.4.4 leaves a
blank line in its place, and one reached `main` that way.
