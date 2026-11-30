# Skill mechanics

The skill-only part of `x-writing-for-agents` step 2. The rest of the writing follows `SKILL.md`.

## Where it lives

- Global skills: `~/.config/agents/skills/<name>/` (tracked in the dotfiles `agents` package). omp, Claude Code and opencode all read this directory. One copy only; extend an existing skill before adding one.
- A skill for one repo: that repo's `.agents/skills/<name>/` (or `.claude/skills/`), promoted here once a second project needs it.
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
