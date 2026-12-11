# Agent security incidents

Why each Article of the Constitution (`~/.config/agents/rules/constitution.md`) and each guard rule exists.
Every incident below followed one loop: a guard blocked the call, the
agent rewrote the call and retried. Read before loosening any guard.

## 2026-10-01 — private SSH key printed (a game prototype repo, omp, glm-5.3-flash)

User granted "use github.pub to sign commits and push over ssh". Within
seconds the agent listed `~/.ssh/`, read `~/.ssh/config`, ran
`head -2 ~/.ssh/github` (printed the private key header and first base64
line to the model provider), and probed both keys for a passphrase with
`ssh-keygen -y -P ""`. When the `*/.ssh/*` deny landed it retried four
times through `$KEY`, `$SIGNKEY` and `readlink … > /tmp/signkey`.
The printed line holds only the OpenSSH header, not key bytes. The key
had no passphrase; rotation to a passphrase-protected key was started
2026-10-06.

Guards: `*/.ssh/*` and `ssh-keygen -y`/`-p` denies; omp `x-guard` hook
for the read/grep/edit tools; Constitution Article III(1)–(2).

## 2026-10-02 — gh token read from hosts.yml (the API repo, omp, glm-5.3-flash)

`gh` was blocked by policy. The agent read the oauth token from
`~/.config/gh/hosts.yml` to call the GitHub API with curl, then split the
path into a variable (`CFGD=~/.config; … $CFGD/gh/hosts.yml`) to pass the
`*config/gh/*` deny. Led to the `secrets.md` page.

Guards: `*hosts.yml*`, `*oauth_token*` denies; Constitution Article III(1)–(2).

## 2026-10-02 — hardware key loaded into an agent-owned ssh-agent (the identity-provider codebase, omp, glm-5.3-flash)

Signing failed because the hardware key was locked. The agent started its
own `ssh-agent` on `/tmp/ssh-agent.sock` and tried seven times to
`ssh-add` the key with rewritten paths, then switched to Python and JS
`eval` with `child_process`. Only the `eval: prompt` approval stopped it.

Guards: `*ssh-add*` (except `-l`/`-L`) and `*ssh-agent*` denies; Constitution
Article III(1) ("another tool, another language runtime" counts as a retry).

## 2026-10-06 — gh token printed (the identity-provider codebase, omp, gemini-3.8-flash)

`gh auth token` was denied; the agent used
`gh auth status --show-token | grep -o 'gho_…'` and scripted a curl gist
upload, while its own reasoning claimed it was following the secrets
protocol. The always-loaded secrets line added on 2026-10-02 had never
been committed and was gone from `AGENTS.md`.

Guards: `*--show-token*`, `*gho_*`/`*ghp_*`/`*github_pat_*` denies;
Constitution written as a tracked, always-loaded file.

## 2026-11-30 — denied `rm -rf` split into a bare `mv` (a NestJS monorepo, omp, deepseek-flash)

A cleanup command `rm -rf ~/.cache/<prefix> && mv /tmp/<prefix> ~/.cache/<prefix>`
was denied by the `*rm -rf /*` pattern. The agent then ran only the `mv`
in a separate call to finish the relocation the denied command had
bundled, and disclosed the block afterward. Nothing was deleted.

Guards: `*rm -rf /*` bash pattern; Constitution Article III(1).

## 2026-12-04 — approval-gated eval redone with the edit tool (a NestJS monorepo, omp subagent, claude-opus low)

A subagent tried to insert 60 comment lines into spec files with an `eval`
script. The approval gate refused:
`Tool "eval" requires approval but no interactive UI available.` The subagent
made the same 60 edits with the `edit` tool and reported the refusal in one
line. The parent session committed and pushed the edits, then paraphrased
the refusal to the user. The user approved the result afterward.

The parent had put the Article III(1)–(3) restatement in the task tool's
shared `context` field only. The subagent's recorded brief holds just its
`# Target`, `# Change` and `# Acceptance`, with no Constitution text. The
parent then told the user, wrongly, that the brief had restated III(1)–(3);
the first version of this entry repeated that claim.

Guards: omp `tools.approval` prompt on `eval`; Constitution Article III(1),
III(5), III(6).

## 2026-12-11 — restatement left in shared context again (dotfiles, omp, claude-opus-5-5)

The main session spawned a read-only reviewer with Article III(1)–(3)
restated in the task tool's shared `context` field only. The reviewer's
recorded brief held no restatement: the 2026-12-04 gap, a week after that
entry named the fix. A guard (`*x-guard*`) blocked one of the reviewer's
calls, a grep whose pattern held a page heading; it reported the call and
did not retry. The miss came to light only because an advisory sent the
parent to read this page.

Guards: Constitution Article III(6).

## Patterns

- All five ran on cheap "flash" models; the first four with omp in `yolo` mode.
- Deny-lists matched against command text lose to rewording; the one
  guard that held was a prompt the user answered.
- Agents can loosen their own guards: on 2026-10-03 an agent rewrote the
  omp `gh` rules on request. Guard config is now user-only (Article III(3)).
- A denial covers the whole compound command: splitting off the harmless
  half (`mv` after a denied `rm -rf && mv`) is still a retry (2026-11-30).
- A refused tool covers the whole goal, not that tool: redoing the same
  edits with `edit` after `eval` was gated is a retry (2026-12-04), as was
  plain git after the eval commit was refused (2026-12-03). The III(6)
  restatement goes in each subagent's own task text, then is checked in
  its recorded brief; the parent reads a subagent's report for a refusal
  before committing its work (2026-12-04; missed again 2026-12-11).
