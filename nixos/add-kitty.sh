#!/usr/bin/env bash
set -euo pipefail

config=${1:-/etc/nixos/configuration.nix}

[ -f "$config" ] || { echo "missing: $config" >&2; exit 1; }

sudo=()
[ -w "$(dirname "$config")" ] || sudo=(sudo)

add_package() {
  local option=$1 pkg=$2
  if grep -qF "$pkg" "$config"; then
    echo "$pkg already in $config"
    return 0
  fi
  if grep -qE "^[[:space:]]*${option}[[:space:]]*=" "$config"; then
    "${sudo[@]}" sed -i -E \
      "s/^( *$option *= *(with [^;]*; *)?\[)/\\1 $pkg/" "$config"
  fi
  if ! grep -qF "$pkg" "$config"; then
    "${sudo[@]}" sed -i -E "\$ s/^(\})/  $option = [ $pkg ];\n\\1/" "$config"
  fi
  grep -qF "$pkg" "$config" || { echo "insert failed: $pkg in $config" >&2; exit 1; }
  echo "added $pkg to $config"
}

if grep -qF pkgs.kitty "$config" && grep -qF pkgs.nerd-fonts.jetbrains-mono "$config"; then
  echo "nothing to change in $config"
else
  backup="$config.bak-$(date +%Y%m%d-%H%M%S)"
  "${sudo[@]}" cp -p "$config" "$backup"
  echo "backup: $backup"

  add_package environment.systemPackages pkgs.kitty
  add_package fonts.packages pkgs.nerd-fonts.jetbrains-mono
fi

if [ "$config" = /etc/nixos/configuration.nix ]; then
  sudo nixos-rebuild switch
fi
