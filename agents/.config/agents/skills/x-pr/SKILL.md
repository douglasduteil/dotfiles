---
name: x-pr
description: Open a pull request or write its title and body. Use when the user says "create a PR", "open a PR", asks for a PR with screenshots, or a PR body needs rewriting.
argument-hint: <branch or change>
---

# x-pr

A PR here is one signed commit whose message already is the description. The PR adds what a commit cannot carry: links, and pictures of a visible change. The voice and the content rules (why over what, no test logs, no planning docs) live in `git_workflow.md` § "PR messages" (global wiki); this skill runs them.

## 1. Branch

1. Name and base the branch per `x-conventions` (`<github-user>/<kebab-slug>` off `origin/main`, no upstream on `main`). A stacked base follows `git_workflow.md` § "Stacked PRs".
2. Release note: open the project memory router (`.agents/memory/index.md` or `.agents/x-memory/index.md`) and the README's release section, and look for a release-note folder at the repo root (`.changeset/`, `.release-it-changeset/`). When the repo keeps one and the change is user-facing, the commit adds the file in the shape the repo's rule gives (hyyypertool #2134 merged without one, 2026-12-04).
3. Get the branch to one commit: squash fix-ups into it (`git reset --soft <merge-base>`, then recommit with `x-commit`).
4. Read `git diff origin/main...HEAD` against the commit body. A hunk the body does not explain is dead code to drop or a sentence to add.
5. Check the signature: `git log --format='%h %G?' origin/main..HEAD` shows `G` or `U`. Anything else: amend with `git commit --amend --no-edit`.

Done when the branch holds one `G` commit, every hunk is explained by its body, and a user-facing change carries the repo's release note where the repo keeps one.

## 2. Body

1. Title: the commit subject, verbatim. Body: the commit body, verbatim.
2. Below it, the links a maintainer needs to follow the reasoning: the issue, the PR it follows or completes (`Follows #2061.`), a related PR in another repo (`owner/repo#252`), a comment permalink where a decision was made.
3. A change someone sees on screen (a page, a component, an error message, a layout) gets a `## Before / after` table, built in step 3. Everything else ends here.
4. A PR opened to measure or probe, never to merge: draft, `(do not merge)` at the end of the title, and a body saying what it collects and when it closes.

Done when the title and body match the commit, every link resolves, and the before/after need is decided.

## 3. Before / after

GitHub's API cannot upload images, so the images go up as an orphan commit, the body links them by sha, and the branch is deleted right away. No verification step: trust the run (user, 2026-12-04).

1. Take each shot of the same screen and state twice: on `origin/main` (before) and on the branch (after), with the browser tool, or the screenshot harness the project's `AGENTS.md` names. The omp browser's `tab.screenshot()` returns the saved file's path: copy that file to `before-<screen>.png` / `after-<screen>.png` outside the repo.
2. Push a signed orphan commit holding only the images, without touching the working tree: `git hash-object -w` each file, `git mktree`, `sha=$(git commit-tree -S <tree> -m "📸 screenshots for #<n>")` (`commit-tree` ignores `commit.gpgSign`, so `-S` is required), then `git push origin $sha:refs/heads/<github-user>/<slug>-screenshots`.
3. End the body with the table, linking `https://raw.githubusercontent.com/<owner>/<repo>/<sha>/<file>.png`. The table is the whole section: no line naming the screenshots branch or its commit.

```markdown
## Before / after

| Before | After |
|---|---|
| <img src="…/<sha>/before-<screen>.png" width="400" alt="Before: <what it shows>"> | <img src="…/<sha>/after-<screen>.png" width="400" alt="After: <what changed>"> |
```

4. Delete the branch: `git push origin --delete <github-user>/<slug>-screenshots`. The sha-pinned URLs keep serving the commit; GitHub may garbage-collect it someday, an accepted cost.

Done when the body holds the table and the screenshots branch is gone.

## 4. Open

1. Push the branch: `git push -u origin <branch>`, or `git push --force-with-lease` after a squash.
2. `gh pr create --base <base> --title "<subject>" --body-file <file>` (add `--draft` for step 2.4). Updating an open PR: `gh pr edit <n> --title … --body-file …`.

Done when the PR URL is in the reply.
