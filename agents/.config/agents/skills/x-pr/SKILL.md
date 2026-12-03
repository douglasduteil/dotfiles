---
name: x-pr
description: Open a pull request or write its title and body. Use when the user says "create a PR", "open a PR", asks for a PR with screenshots, or a PR body needs rewriting.
argument-hint: <branch or change>
---

# x-pr

A PR here is one signed commit whose message already is the description. The PR adds what a commit cannot carry: links, and pictures of a visible change. The voice and the content rules (why over what, no test logs, no planning docs) live in `git_workflow.md` § "PR messages" (global wiki); this skill runs them.

## 1. Branch

1. Name and base the branch per `x-conventions` (`<github-user>/<kebab-slug>` off `origin/main`, no upstream on `main`). A stacked base follows `git_workflow.md` § "Stacked PRs".
2. Get the branch to one commit: squash fix-ups into it (`git reset --soft <merge-base>`, then recommit with `x-commit`).
3. Read `git diff origin/main...HEAD` against the commit body. A hunk the body does not explain is dead code to drop or a sentence to add.
4. Check the signature: `git log --format='%h %G?' origin/main..HEAD` shows `G` or `U`. Anything else: amend with `git commit --amend --no-edit`.

Done when the branch holds one `G` commit and every hunk is explained by its body.

## 2. Body

1. Title: the commit subject, verbatim. Body: the commit body, verbatim.
2. Below it, the links a maintainer needs to follow the reasoning: the issue, the PR it follows or completes (`Follows #2061.`), a related PR in another repo (`owner/repo#252`), a comment permalink where a decision was made.
3. A change someone sees on screen (a page, a component, an error message, a layout) gets a `## Before / after` table, built in step 3. Everything else ends here.
4. A PR opened to measure or probe, never to merge: draft, `(do not merge)` at the end of the title, and a body saying what it collects and when it closes.

Done when the title and body match the commit, every link resolves, and the before/after need is decided.

## 3. Before / after

GitHub's API cannot upload images, so screenshots live on a side branch and the body links them by commit.

1. Take each shot of the same screen and state twice: on `origin/main` (before) and on the branch (after), with the browser tool, or the screenshot harness the project's `AGENTS.md` names. Name the files by state and screen: `before-<screen>.png`, `after-<screen>.png`.
2. In its own worktree, so the PR checkout never switches (`wt switch --create <github-user>/<slug>-screenshots --base origin/main --no-cd`), commit only the images and push that branch with `git push -u origin <branch>`.
3. Link each image as `https://raw.githubusercontent.com/<owner>/<repo>/<sha>/<file>.png`, pinned to the screenshots commit's sha, in a two-column table:

```markdown
## Before / after

| Before | After |
|---|---|
| <img src="…/<sha>/before-<screen>.png" width="400" alt="Before: <what it shows>"> | <img src="…/<sha>/after-<screen>.png" width="400" alt="After: <what changed>"> |
```

4. End the section with one line naming the screenshots branch and the commit the images are pinned to: deleting that branch leaves them to GitHub's garbage collection.

Done when every image loads from its raw URL and each row shows the same screen before and after.

## 4. Open

1. Push the branch: `git push -u origin <branch>`, or `git push --force-with-lease` after a squash.
2. `gh pr create --base <base> --title "<subject>" --body-file <file>` (add `--draft` for step 2.4). Updating an open PR: `gh pr edit <n> --title … --body-file …`.
3. Open the PR in a browser or `gh pr view <n>` and confirm it shows the body and the images.

Done when the PR URL is in the reply, its base is right, and its body is what step 2 built.
