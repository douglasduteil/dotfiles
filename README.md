![](https://raw.githubusercontent.com/jglovier/dotfiles-logo/master/dotfiles-logo.png)

# nixos-wsl

User-level Nix profile for NixOS-WSL machines: stow-managed dotfiles plus a locked package flake.

## Contents

- `nix` (stow package) — `~/.config/nix/nix.conf` (enables `nix-command`/`flakes`) and `~/.config/nixpkgs/config.nix` (`allowUnfree`)
- `git` (stow package) — `~/.gitconfig` (identity, plus `[include] path = ~/.config/git/gitconfig` for the untracked per-machine default signing key) and `~/.config/git/allowed_signers` (FIDO2 SSH signing verification, both keys)
- `ssh` (stow package) — `~/.ssh/config` and `~/.ssh/update-signing-key-symlink`. A `Match exec` block runs the script before auth to detect (via `ykman list --serials`, no touch needed) which of the two FIDO2 keys is physically plugged in, and points `~/.ssh/git_signing_key_active` at its handle file; `IdentityFile` then offers the local software key `~/.ssh/github` first (skipped on machines without it), then only that one. Avoids `ssh` blindly trying (and touching) the unplugged key first. No key material lives here -- only paths and serials (see SSH commit signing)
- `nvim` (stow package) — LazyVim config vendored from [LazyVim/starter](https://github.com/LazyVim/starter) into `~/.config/nvim`
- `kitty` (stow package) — `~/.config/kitty/kitty.conf` (`font_family` only; the Nerd Font itself is installed by `nixos/wsl/configuration.nix`'s `fonts.packages`, since WSL machines ship no monospaced font)
- `zsh` (stow package) — `~/.zshenv` (XDG vars), `~/.zshrc` (oh-my-zsh libs/plugins, autosuggestions, syntax highlighting, history search, fzf, starship — all nix-managed, no runtime plugin manager) and `~/.config/starship.toml` (`command_timeout` raised for cold `node`/etc. starts on WSL)
- `agents` (stow package) — config for Claude Code, opencode, omp, and skills shared between them, grouped together since none of them are stowed independently of each other:
  - `~/.config/agents/skills/` — canonical home for skills the user authors (e.g. `commit-message`). This is the one real copy; everything else reaches it through a symlink or a scan, never a duplicate.
  - `~/.config/claude/settings.json` (theme, attribution trailers off, etc.) and `~/.config/claude/skills` — the latter is a **tracked symlink** (`-> ../agents/skills`), not a real directory, so it's easy to mistake for a broken checkout; it's deliberate. `zsh/.zshenv` sets `CLAUDE_CONFIG_DIR` to relocate Claude Code's whole config dir here (settings, credentials, transcripts, caches) instead of `~/.claude` -- only `settings.json` and `skills` are version-controlled. `~/.claude` itself is kept as a plain symlink to `~/.config/claude` (see Install) so anything that still hardcodes the old path lands on the same live state instead of silently writing to a stale duplicate
  - `~/.config/opencode/opencode.jsonc` — opencode's own config (XDG default location, no relocation needed). Declares an explicit `skills.paths` pointing at `~/.config/agents/skills` plus each installed Claude Code plugin's skill directory (worktrunk) — pointed at each plugin's parent dir, one level above its version/hash-pinned subdir, so a `claude plugin update` can't silently break the path (opencode's skill loader scans recursively). `~/.config/opencode` also holds real, untracked, per-machine files (its own plugin `node_modules/`, `package.json`, `package-lock.json`) alongside the stowed config, same reasoning as `~/.config/claude` above. `opencode debug skill` is the way to check what it currently sees -- keep its stdout and stderr separate when scripting against it (e.g. redirect to two files, don't `2>&1 | grep`): it logs warnings (like a duplicate skill name found at two paths) to stderr while streaming JSON to stdout, and merging the two into one pipe can interleave and corrupt the JSON mid-parse
  - `~/.agents -> ~/.config/agents` (see Install) — a neutral, whole-dir symlink mirroring the `~/.claude` one above. omp reads its user-level skills and `AGENTS.md` only from here: since 19.x it ignores `~/.claude` and `CLAUDE_CONFIG_DIR`, and keeps Claude Code-format plugins (worktrunk) in its own registry (`omp plugin marketplace add`, refreshed by `x-update`). Not needed by opencode itself (already covered by `~/.claude/skills` and the explicit `skills.paths` above); Claude Code doesn't read it at all
  - `~/.config/agents/AGENTS.md` — the canonical, tracked bootstrap file for both tools, same sharing pattern as skills above: `~/.config/opencode/AGENTS.md` and `~/.config/claude/CLAUDE.md` are both tracked symlinks to it (`-> ../agents/AGENTS.md`), not copies, so there's one real file to edit. Force-added (`git add -f`) since the global `AGENTS.md`/`CLAUDE.md` gitignore rules would otherwise exclude it — those rules stay in place for every other repo's generated copies
  - `~/.config/omp/agent/` — omp's `config.yml`, `RULES.md`, `lsp.json`, `hooks/pre/` (`x-guard`, session-start breadcrumb) and `extensions/` (`albert.ts`: the Albert API provider; its key is stored by `omp login albert`, never tracked). `config.yml`'s `skills.customDirectories` adds `~/.local/share/agents/skills/`, an untracked per-machine skill folder for skills that name machine-bound values; Claude Code and opencode don't read it. The rest of `~/.config/omp` (auth, sessions, caches, databases) stays real and untracked; `~/.omp` is a plain symlink to `~/.config/omp`, since omp defaults there
- `bin` (stow package) — `~/bin/x-update`, gathering every per-machine update step (nix package set bump + apply, Claude Code and omp marketplace + plugin updates) into one command, `~/bin/x-clean`, reclaiming disk from caches and build output, and `~/bin/x-hdmi`, showing a USB HDMI capture card in a Windows window (see "HDMI capture"); `zsh/.zshenv` puts `$XDG_BIN_DIR` (`~/bin`) on `PATH` so they resolve by name. Sécurix mounts `/home` `noexec`, so there `.zshenv` turns each script it cannot execute into a zsh function that runs it through bash (zsh only: a bash shell still gets `permission denied`). See "Updating" and "Cleaning up" below
- `securix` (stow package, Sécurix machines only) — `~/.config/autostart/copyq.desktop`, starting CopyQ as the clipboard manager in place of KDE's Klipper. `configure.sh` stows it only when `/etc/os-release` says `ID=securix`
- `packages` (flake, not stowed) — a locked `flake.lock` pinning the exact nixpkgs revision for everything above plus the rest of the CLI toolset; see `packages/flake.nix` for the current list rather than duplicating it here. `#default` is the shared list; `#securix` adds the Sécurix-only packages (CopyQ)
- `nixos/securix/net.local.copyq-toggle.desktop` (not stowed) — `copyq toggle` as a KDE launcher. On Sécurix, `configure.sh` copies it into `~/.local/share/applications/` and binds it to `Ctrl+$` through KDE's global-shortcut D-Bus service. It is a copy, not a stow symlink: Sécurix mounts `/home` `noexec`, and KDE runs a shortcut's desktop file only when its real path is in an applications directory, or it is root-owned or executable
- `nixos/wsl/configuration.nix` (source of truth, not stowed) — what `/etc/nixos/configuration.nix` should contain: kitty terminal plus its JetBrains Mono Nerd Font, Python 3, zsh shell, YubiKey USB/IP passthrough, `pcscd`, and the FIDO2/`plugdev` udev fix SSH commit signing depends on. Not stowed because its `<placeholders>` are per-machine (USB busids, `stateVersion`, the username); `nixos/wsl/sync.sh` fills them and installs it, see Install

## Install

```sh
git clone -b main --single-branch git@github.com:douglasduteil/dotfiles.git ~/.dotfiles

# Stows every package and pre-creates the real (not folded) target
# directories that also hold untracked, per-machine files -- rerunning
# this any time (new machine, new package, pulled changes) is safe.
~/.dotfiles/configure.sh   # needs `stow`; falls back to a one-liner nix-shell hint if missing

# packages: pinned via packages/flake.lock (#securix on Sécurix machines)
nix profile install ~/.dotfiles/packages#default
```

`configure.sh` is just the idempotent version of:

```sh
# Create these as real directories *before* stowing -- if a stow target
# directory doesn't exist yet, stow folds the whole package subtree into
# one directory symlink instead of symlinking individual files. For most
# packages that's fine, but ~/.config/claude, ~/.config/git,
# ~/.config/opencode and ~/.config/omp/agent each also need to hold real,
# untracked, per-machine files alongside the symlinked ones (Claude Code's
# credentials/sessions/caches; git's per-machine signingkey include;
# opencode's own plugin node_modules/package.json; omp's auth/sessions/
# caches) -- folding would make stow symlink the whole
# directory into ~/.dotfiles, so anything written there afterward lands
# physically inside the git working tree instead of staying untracked.
# ~/.config/agents holds nothing untracked (yet), so it's left to fold.
mkdir -p ~/.config/claude ~/.config/git ~/.config/opencode ~/.config/omp/agent

# dotfiles: nix.conf/config.nix, git identity, ssh config, neovim config, kitty config, zsh config, agents config (claude+opencode+omp+shared skills)
nix-shell -p stow --run 'stow -d ~/.dotfiles -t ~ -R nix git ssh nvim kitty zsh agents'

# ~/.claude and ~/.agents as plain symlinks to their ~/.config counterparts,
# so anything that still hardcodes the old/neutral path lands on the same
# live state (see below)
ln -sfn ~/.config/claude ~/.claude
ln -sfn ~/.config/agents ~/.agents
```

On a machine that hasn't stowed `nix` yet (so `nix-command`/`flakes` aren't enabled), run the package install with the flags inline instead:

```sh
nix --extra-experimental-features "nix-command flakes" profile install ~/.dotfiles/packages#default
```

`nix-shell -p stow` (rather than `nix profile install nixpkgs#stow`) sidesteps a chicken-and-egg problem: a flake install needs `nix-command`/`flakes` already enabled, which is exactly what the stowed `nix.conf` provides.

A few more things need to be declared separately in `/etc/nixos/configuration.nix` -- system-level, not stowed, and (for the YubiKey block) a hard prerequisite for the SSH commit signing section below to work at all. `nixos/wsl/configuration.nix` in this repo is the source of truth for it (kitty terminal plus its JetBrains Mono Nerd Font, Python 3, zsh shell, YubiKey USB/IP passthrough, pcscd, and the FIDO2/plugdev udev fix). It's not stowed because its `<placeholders>` are per-machine (USB busids, `stateVersion`, the username). `nixos/wsl/sync.sh` reads those values from the live `/etc/nixos/configuration.nix`, renders the template, shows the diff, and on `y` backs up the live file, installs the new one and runs `sudo nixos-rebuild switch`:

```sh
~/.dotfiles/nixos/wsl/sync.sh           # diff, confirm, back up, install, rebuild
~/.dotfiles/nixos/wsl/sync.sh --check   # diff only; exits 1 when the live file drifted
```

Any system-level change goes the same way: edit `nixos/wsl/configuration.nix`, commit it, run `nixos/wsl/sync.sh`. Never hand-edit `/etc/nixos/configuration.nix`, or the next sync shows that edit as drift and reverts it. On a first install, the stock file has no busid list, so pass it in (busids from `usbipd.exe list` on Windows): `NIXOS_BUSIDS='[ "8-3" "3-1" ]' ~/.dotfiles/nixos/wsl/sync.sh`.

If a YubiKey was already plugged in *before* this rebuild, the already-created `/dev/hidraw*` nodes won't pick up the new rule on their own -- either replug the key or re-trigger udev:

```sh
sudo udevadm control --reload
sudo udevadm trigger --subsystem-match=hidraw
```

Group membership (`plugdev`) is cached at login, so open a fresh shell (or fully re-login) afterward before relying on it.

**Don't run `claude` at all until after both `mkdir -p ~/.config/claude` and `stow ... agents` above have run, in a shell that has since been restarted** (so the stowed `.zshenv` has actually set `CLAUDE_CONFIG_DIR`). Starting it any earlier makes Claude Code fall back to the old default `~/.claude` location instead of the intended relocated one, on top of the stow-folding risk `mkdir -p` above already heads off.

`CLAUDE_CONFIG_DIR` doesn't migrate an existing install automatically -- on a machine with prior Claude Code state, move it over once, in a fresh shell that already has `CLAUDE_CONFIG_DIR` set:

```sh
rsync -a ~/.claude/ ~/.config/claude/   # skip settings.json, which stow provides
cp -a ~/.claude.json ~/.config/claude/.claude.json   # this one lives in $HOME, not ~/.claude/
```

Do this before first starting `claude` in the new shell -- otherwise it finds no `.claude.json` at the new path and silently starts a fresh one, and the real state has to be copied over it afterward.

Then retire the old `~/.claude` directory in favor of a symlink, so any tool that still looks there transparently hits the same live state (stow can't express this itself -- it only mirrors package content into place, and the target here is `~/.config/claude`, not repo content):

```sh
mv ~/.claude ~/.claude.bak-$(date +%Y%m%d-%H%M%S)   # keep as a safety net, don't delete
ln -s ~/.config/claude ~/.claude
```

## SSH commit signing

`ssh-keygen -K` below and `ssh -T git@github.com` need a real interactive terminal -- each prompts for the key's PIN and needs a physical touch, so neither can be scripted or run non-interactively. If Claude is walking through this README to set up a machine, it can prepare everything up to one of these commands, but has to hand that specific command back to the human to run themselves, then resume for the file-placement/config steps after.

Signing a commit is the exception: `SSH_ASKPASS` (set in `zsh/.zshenv`) makes `ssh-keygen -Y sign` fall back to a GUI PIN prompt whenever there's no tty attached -- e.g. Claude Code running `git commit` itself. The human still enters the PIN and touches the key, just through a popup instead of the terminal; a plain interactive `git commit` in a real terminal keeps prompting there as before, since OpenSSH's askpass fallback only fires when there's no tty to use.

Commits are signed with a hardware-backed FIDO2 key (`sk-ssh-ed25519`). There are two physical YubiKeys, `alpha` and `beta` -- **not** one per machine; either one works from any machine, each acting as the other's backup. Locally each is a private-key handle file (the FIDO2 credential wrapper OpenSSH stores on disk -- not the underlying secret, which never leaves the hardware), named `~/.ssh/git_signing_key_<model>-<alpha|beta>-<serial>`, e.g. `git_signing_key_Y5C-beta-36628851` for a YubiKey 5C NFC (`ykman info` prints model/serial). These files are never tracked by `~/.dotfiles`.

Both credentials are resident (discoverable) on the hardware, so a machine missing the handle file for a given key doesn't need it copied over by hand -- plug that physical key in and pull it straight from the device instead:

```sh
ssh-keygen -K   # prompts for the key's PIN + a touch; downloads every
                 # resident credential on the plugged-in key into $PWD
mv id_ed25519_sk_rk ~/.ssh/git_signing_key_<model>-<alpha|beta>-<serial>
mv id_ed25519_sk_rk.pub ~/.ssh/git_signing_key_<model>-<alpha|beta>-<serial>.pub
```

`ssh-keygen -K` downloads *every* resident credential on the plugged-in key, not just the git-signing one -- if the same physical YubiKey also holds other resident keys (e.g. a separate SSH-auth key for another service), it saves those too, under names like `id_ed25519_sk_rk_<label>`. Match each recovered `.pub` file's base64 blob against the entry already in `~/.dotfiles/git/.config/git/allowed_signers` to identify which downloaded file is actually the git-signing key before renaming it.

Run it once per physical key (swap in the other YubiKey and re-run to recover that one too). `git`/`ssh` are already stowed and need nothing else once the file's in place.

`ssh/.ssh/config` detects the plugged-in key at connect time (see `ssh` package above) rather than listing both `IdentityFile`s unconditionally, so `ssh` (and therefore `git push`/`fetch`) transparently uses whichever key is physically plugged in, with a single touch/PIN prompt instead of trying the absent key first. Commit *signing* needs one definite default though (`user.signingkey` can't try-and-fall-back like `ssh` does), so that part alone stays a small per-machine, untracked include -- picking which of the two keys this machine reaches for first:

```sh
# machine-local, not tracked -- swap to the other filename any time
# you're signing with the other physical key instead
mkdir -p ~/.config/git
printf '[user]\n\tsigningkey = ~/.ssh/git_signing_key_<model>-<alpha|beta>-<serial>\n' \
  > ~/.config/git/gitconfig
```

(To sign a single commit with the *other* key without changing the default: `git -c user.signingkey=~/.ssh/git_signing_key_<other> commit ...`.)

**A genuinely new key** (replacing a lost/retired YubiKey) needs generating once and registering in two places -- the only steps that can't be done by `stow`, since they're either hardware-bound or live on GitHub's own servers:

```sh
# generate -- -O resident is what makes the ssh-keygen -K recovery above
# work later; prompts for a security-key touch (and possibly a PIN,
# depending on the key's own FIDO2 policy)
ssh-keygen -t ed25519-sk -O resident -f ~/.ssh/git_signing_key_<model>-<alpha|beta>-<serial> \
  -C "git-signing-<model>-<alpha|beta>-<serial>"

# register the public half for local signature verification
# (tracked -- commit and push this from ~/.dotfiles)
echo "$(git config user.email) $(cat ~/.ssh/git_signing_key_<...>.pub)" \
  >> ~/.dotfiles/git/.config/git/allowed_signers
```

Then also add its `IdentityFile` line to `ssh/.ssh/config` (tracked -- commit and push), copy the new handle file to every other machine, and register the same public key on GitHub itself under *Settings → SSH and GPG keys*: once as an **Authentication Key** (needed for `git push`/`fetch` over SSH) and once as a **Signing Key** (needed for the green "Verified" badge -- `allowed_signers` only covers local `git log --show-signature` verification, GitHub keeps its own separate copy).

## Updating

`x-update` (the `bin` package, on `PATH` via `$XDG_BIN_DIR`) runs every per-machine update step in one go: bumps and applies the `packages` flake (below), removes marketplaces whose pinned directory under the nix profile no longer exists, then runs `claude plugin marketplace update` and `claude plugin update` for every installed plugin. Safe to rerun -- each step is itself idempotent.

```sh
x-update
```

What `x-update` does **not** cover -- do these by hand:

- **Fixed-version pins in `packages/flake.nix`**: `typescript-mcp` is `fetchFromGitHub` at a fixed tag with its own `sha256` and `vendorHash`. `nix flake update` only moves flake inputs, so it stays on that tag. To bump: change `version`/`rev`, get the source hash with `nix-prefetch-url --unpack https://github.com/paulvanbrenk/typescript-mcp/archive/refs/tags/<tag>.tar.gz`, set `vendorHash = pkgs.lib.fakeHash;`, build, and paste the `got:` hash from the error.
- **The NixOS system itself**: `/etc/nixos/configuration.nix` and its channel are per-machine and need root -- `sudo nixos-rebuild switch --upgrade`.
- **Neovim plugins**: `nvim/.config/nvim/lazy-lock.json` moves only on `:Lazy sync` (the lazy.nvim checker only checks, with `notify = false`).
- **`x-memory` dependencies**: `x-memory/bun.lock` moves only on `bun update` inside `x-memory/`.
- **claude.ai-synced Claude Code plugins** (`scope == "synced"`): skipped on purpose -- they refuse `claude plugin update`, claude.ai updates them.
- **Built-in Claude Code plugins** (`<name>@builtin`): skipped on purpose -- they ship inside the Claude Code binary, `claude plugin update` reports them "not found", and they update with Claude Code itself.
- **Surviving a broken nixpkgs-unstable**: if the bumped lock fails to build (e.g. a nixpkgs fixed-output hash mismatch), `set -e` stops at `nix profile upgrade` -- the profile stays on its old generation, but the Claude Code steps never run and `packages/flake.lock` keeps the broken bump. `git checkout packages/flake.lock` returns to the last committed lock.
- **Committing the bump**: `x-update` leaves `packages/flake.lock` modified. Commit and push it, or each machine ends up on whatever nixpkgs revision it last ran against.

### Updating the package set only

Edit `packages/flake.nix`, then from anywhere (no `cd` into `packages/` needed):

```sh
nix flake update --flake ~/.dotfiles/packages   # bump the lock to latest nixpkgs-unstable
nix profile upgrade packages                    # apply on this machine
```

(`nix flake lock ~/.dotfiles/packages --update-input nixpkgs` is the equivalent form for updating just the nixpkgs input; `nix flake update --flake <path>` updates every input in that flake. `--flake` names the flake — from any cwd — while the positional arguments to `nix flake update` are the *inputs* to update, not the flake path.)

The name to upgrade is `packages` (derived from the `packages/` dirname at install time), not `default` (the flake *attribute* used only at install) -- check with `nix profile list` if unsure.

`nix profile upgrade` has no `pacman -Syu`-style confirm prompt -- it just applies. The nix-profile way to review before keeping a change is generations + rollback instead of a pre-apply prompt:

```sh
nix profile upgrade packages  # applies immediately, creates a new profile generation
nix profile diff-closures     # review what actually changed, generation by generation
nix profile rollback          # undo -- back to the previous generation, if you don't like it
```

## Cleaning up

`x-clean` deletes everything that rebuilds itself or is already merged, after listing it and asking once (`-y` skips the question):

- your own `/tmp` and `$TMPDIR` entries left alone for a day, unless they hold a git checkout or a socket;
- `node_modules`, `.next`, and `target` dirs beside a `Cargo.toml`, whose top level has not changed in 30 days, under `~/zzz` (or the roots given as arguments);
- in every repo under those roots with linked worktrees, the worktrees and branches already merged into the default branch (`wt step prune`: skips dirty, locked and less-than-a-day-old worktrees; slow, minutes per repo; wt names each removal as it goes, the prompt does not);
- the npm, yarn, bun, cargo, nix and Hugging Face download caches (`hub`, `xet`; the login token stays), and Cypress versions installed over 30 days ago (`npx cypress install` brings one back);
- podman images no container uses (`podman image prune --all`; volumes are kept);
- nix profile generations older than 30 days, then `nix-collect-garbage`.

```sh
x-clean            # list, ask, delete
x-clean -d 7 ~/src # 7-day cutoff, other project root
```

Rolling back to a profile generation older than the cutoff is no longer possible afterwards. System generations need root: `sudo nix-collect-garbage --delete-older-than 30d`. Where the nix daemon refuses the user (Sécurix: `allowed-users = @wheel`), `x-clean` skips the nix step and says so, rather than deleting generations it cannot garbage-collect.

On WSL2, Windows gets none of that space back on its own: the distro's `ext4.vhdx` only grows. `nixos/wsl/configuration.nix` installs `nixos/wsl/etc/compact-wsl.ps1` at `/etc/compact-wsl.ps1`; at the end of a run, `x-clean` copies it to Windows `%TEMP%` and prints the one PowerShell line that runs it elevated (UAC prompt; this stops every WSL session; `-Distro <name>` targets another distro):

```powershell
Start-Process powershell -Verb RunAs -ArgumentList '-ExecutionPolicy Bypass -File "C:\Users\<you>\AppData\Local\Temp\compact-wsl.ps1"'
```

It finds the vhdx through the `Lxss` registry key, retries `wsl --shutdown` until the disk is free (30 s max), compacts it with diskpart and prints the size before and after. Close every WSL terminal and VS Code WSL window first: anything that restarts WSL keeps the disk busy.

Sparse mode (`wsl --manage <distro> --set-sparse true`) would shrink it automatically, but WSL gates it behind `--allow-unsafe` for possible data corruption.

## HDMI capture

WSL2's kernel has no `uvcvideo` driver, so a USB HDMI capture card never shows up as `/dev/video*`. `nixos/wsl/configuration.nix` installs `nixos/wsl/etc/hdmi-view.ps1` at `/etc/hdmi-view.ps1`; it plays the card in a Windows `ffplay` window (MJPEG, 1080p30). It needs ffmpeg on Windows: `winget install --id Gyan.FFmpeg -e`.

```sh
x-hdmi                                  # from WSL
x-hdmi -Size 1280x720 -Device 'USB Video'
```

```powershell
powershell -ExecutionPolicy Bypass -File \\wsl.localhost\NixOS\etc\hdmi-view.ps1   # from Windows
```

Colour bars mean the card works but no HDMI signal arrives: wake the source computer.

## Inspired by

- [`master`](https://github.com/douglasduteil/dotfiles/tree/master) — the flat, stow-shaped dotfiles layout this branch follows
- [`nix`](https://github.com/douglasduteil/dotfiles/tree/nix) — the sibling branch for machines where Nix runs standalone (home-manager, non-NixOS); this branch is the real-NixOS counterpart
