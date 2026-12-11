# Rebase audit

Runs only when the user asks for a rebase; the default is merging `main` into the
branch (`git_workflow.md`, "One PR, one commit").

## 1. Find the branch's checkout

Run `git worktree list`. When the branch is checked out in another worktree, run every
later step there: `git switch` to it fails, and a `reset --hard` chained after the failed
switch with `;` or `||` rewrites the current branch instead (2026-12-09, git 2.56.1).
Chain destructive steps with `&&`.

Done when the shell's cwd is the worktree holding the branch.

## 2. Classify every hunk against `origin/main`

After the rebase, walk `git diff origin/main...HEAD` hunk by hunk, the read
`git_workflow.md` requires before each push, and fix these shapes:

- **Reverted main change**: a line the PR never asked for: a stale copy dropping a line
  main added, re-adding one main removed, or duplicating one main moved. Restore the
  file from `origin/main`, then re-apply only the branch's own lines.
- **Metadata-only secrets file**: an encrypted file whose diff touches only its MAC,
  last-modified stamp, tool version or recipient blobs. Restore it from `origin/main`.

Done when every hunk serves the PR's purpose.

## 3. Run diagnostics on the touched TypeScript

Run the language server's diagnostics on every touched `.ts`/`.tsx` file and sort each
hit:

- **Unused constant** (TS 6133): main replaced it; a reverted main change, back to step 2.
- **Unused helper** (TS 6133): a rebase, this one or an earlier one, dropped its caller.
  Find the caller in any ref (`git log --all -S '<helper>(' -- <file>`) and restore it.
- **Unknown name** (TS 2304) in restored or branch code: main renamed or removed the
  symbol; rewrite the line against main's current name.

Done when diagnostics report no unused symbol and no unknown name.
