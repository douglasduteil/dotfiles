---
name: x-handoff
description: Write a handoff file so a fresh session can continue this work cold.
argument-hint: <what the next session will do>
disable-model-invocation: true
---

# x-handoff

The next agent has none of this conversation. It gets one file and must be able to act from it. Everything already written elsewhere (a proposal, a PR, a commit, an issue, a wiki page) is linked by path or URL, never copied.

## 1. Write

Write `/tmp/handoff-<repo>-<slug>.md` (outside the repo, so it never lands in a commit) with these sections:

1. **Title**: `# Handoff: <the goal, as an action>`, then the date and the repo.
2. **Goal of the next session**: the user's own words, quoted; the argument passed to this skill when there is one. Then the first command to run and the first file to read.
3. **State at handoff**: branches and worktrees with their paths, PRs and their state, each finished item and each remaining item by name (not "partly done"), and every open question the user has not answered yet. Each item links to where it lives.
4. **How to work here**: what this session learned the hard way about this repo and this task: the commands that verify a change (with the flags that matter), the commands that fail and what to run instead, the user's stated constraints. Only what the repo's `AGENTS.md` and the wiki do not already say.
5. **Suggested skills**: each skill the next session should load, with the moment it applies.

Replace every secret, token and personal datum with `<REDACTED>`.

Done when the file exists and each of the five sections is filled or reads "none".

## 2. Check

Read the file as the next agent would, with nothing else: can it name its first command? Fix whatever it cannot answer from the file and its links.

Done when the reply gives the file path and the first command the next session runs.
