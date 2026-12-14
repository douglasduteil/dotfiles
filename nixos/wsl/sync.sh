#!/usr/bin/env bash
# Render nixos/wsl/configuration.nix with this machine's values, read from the
# live /etc/nixos/configuration.nix (override with NIXOS_USER, NIXOS_BUSIDS,
# NIXOS_RELEASE), diff it against the live file, then back up, install and
# rebuild. --check: diff only, exit 1 on drift.
set -euo pipefail

template="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/configuration.nix"
live=/etc/nixos/configuration.nix

value() { sed -nE "s/^ *$1 *= *([^;]*);.*$/\1/p" "$live" | head -n1; }

user=${NIXOS_USER:-$(value wsl.defaultUser | tr -d '"')}
busids=${NIXOS_BUSIDS:-$(value wsl.usbip.autoAttach)}
release=${NIXOS_RELEASE:-$(value system.stateVersion)}

for name in user busids release; do
  [ -n "${!name}" ] || { echo "no $name found in $live; set NIXOS_${name^^}" >&2; exit 1; }
done

rendered=$(mktemp)
trap 'rm -f "$rendered"' EXIT
sed -E \
  -e "s/<you>/$user/g" \
  -e "s/\[ (\"<busid[0-9]+>\" ?)+\]/$busids/" \
  -e "s/\"<nixos-release>\"/$release/" \
  "$template" >"$rendered"

if grep -nE '<(you|busid[0-9]+|nixos-release)>' "$rendered"; then
  echo "unfilled placeholders above" >&2
  exit 1
fi

if diff -u --color=auto --label "$live" --label "$template (rendered)" "$live" "$rendered"; then
  echo "in sync"
  exit 0
fi
[ "${1:-}" = --check ] && exit 1

read -rp "install and run nixos-rebuild switch? [y/N] " ok
[ "$ok" = y ] || exit 1

backup="$live.bak-$(date +%Y%m%d-%H%M%S)"
sudo cp -p "$live" "$backup"
echo "backup: $backup"
sudo install -m 644 "$rendered" "$live"
sudo nixos-rebuild switch || { echo "rebuild failed; restore: sudo cp $backup $live" >&2; exit 1; }
