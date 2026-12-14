# Skill mechanics

The skill-only part of `x-writing-for-agents` steps 1 and 2. The rest of the writing follows `SKILL.md`.

## Where it lives

Take the first home whose condition the skill meets:

1. **Machine-only** `~/.local/share/agents/skills/<name>/`, untracked: the skill's job is this machine itself, its steps naming machine-bound values (key path, serial, hostname, drive letter, private repo name) or driving a tool installed only here. Steps that would run on any machine but need one such value do not qualify: write the value's role in the step, put the value on a machine-only wiki page (`~/.local/share/agents/x-memory/`) the step points to, and go on to 2. Only omp reads this folder (`skills.customDirectories` in its `config.yml`), and there a same-named skill here overrides a global or project one, so give it a name no other skill uses. Its `SKILL.md` needs a `description`, or omp skips it. Claude Code has no setting for an extra skill folder: only `~/.claude/skills`, the repo's `.claude/skills`, or one passed with `--add-dir` (`permissions.additionalDirectories` loads no skills; Claude Code docs, 2026-12-13, installed 2.1.337 untested). opencode could load it through `skills.paths`; left unwired by choice (2026-12-13).
2. **Project** `<repo>/.claude/skills/<name>/`: the skill only makes sense in one repo (its scripts, its domain, its workflow). omp, Claude Code and opencode all read this folder; `<repo>/.agents/skills/` reaches omp and opencode but not Claude Code, so use it only when no one runs Claude Code in that repo. Promote the skill to global once a second project needs it.
3. **Global** `~/.config/agents/skills/<name>/`, tracked in the dotfiles `agents` package: everything else. omp, Claude Code and opencode all read it. One copy only; extend an existing skill before adding one. `~/.claude/skills` is this folder, so Claude Code drops claude.ai-synced skills into its `synced/` subfolder (gitignored). Never name a skill `synced`; a sync overwrites edits made there (Claude Code docs, 2026-12-13).

Done when you can name the condition that put the skill's folder in its home, and no earlier home's condition holds.

- Name every skill of ours `x-<name>`, so it reads as ours next to plugin skills.
- Files the skill needs (a script, a long reference, a template) sit inside its folder and are linked by relative path from the step that uses them.

## Who can invoke it

The trade is context cost against memory cost: a description loads on every turn, while a hand-only skill relies on the user remembering it exists.

| Shape | Frontmatter | Description is |
| --- | --- | --- |
| Agent and user can fire it | (default) | the trigger line, written by `SKILL.md` step 2 |
| User only, by typing its name | `disable-model-invocation: true` | a one-line summary for the human |
| Agent only, hidden from the `/` menu | `user-invocable: false` | the trigger line |

Give the agent the ability to fire it only when the agent must start it on its own, or another skill must load it. A skill another skill depends on must keep a description; a hand-only skill cannot be loaded from inside another skill.

Reference that several hand-only skills share goes in a plain file (a wiki page) that each of them links to.

Other keys in use here: `argument-hint` (what the user types after the name), `allowed-tools` (Claude Code tool pre-approval).

## When to split one skill into two

Split off a skill only when its own trigger word is one the user actually types, or another skill must load just that part. Each new description is permanent context cost.

Split a long run of steps when the later steps pull the agent to rush the current one. The split helps only across a real context boundary: a subagent or a handoff, not an inline call.

## Too many hand-only skills

When the user cannot remember them all, one hand-only router skill can list them and say when to reach for each. It only suggests; the user still types the name.
