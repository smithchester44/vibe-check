#!/bin/sh
# install.sh: install vibe-check into a project or for the current user.
#
#   ./install.sh project [dir] [--force]   kit into <dir>/.vibe-check, skills into <dir>/.claude/skills,
#                                          AGENTS.md (working agreement) into <dir> if it has none
#   ./install.sh user [--force]            kit into ~/.vibe-check, skills into ~/.claude/skills
#
# Existing skills with the same name are left alone unless --force is given.
# An existing AGENTS.md or CLAUDE.md is never overwritten: the script prints what to merge.

set -eu

KIT=$(cd "$(dirname "$0")" && pwd)

usage() {
  sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'
  exit "${1:-0}"
}

force=0
mode=""
target=""
for a in "$@"; do
  case "$a" in
    --force) force=1 ;;
    -h|--help) usage 0 ;;
    *) if [ -z "$mode" ]; then mode=$a; elif [ -z "$target" ]; then target=$a; else usage 1; fi ;;
  esac
done

case "$mode" in
  project)
    dir=${target:-.}
    [ -d "$dir" ] || { echo "No such directory: $dir" >&2; exit 1; }
    dir=$(cd "$dir" && pwd)
    [ "$dir" = "$KIT" ] && { echo "Refusing to install vibe-check into itself." >&2; exit 1; }
    kit_dest=$dir/.vibe-check
    skills_dest=$dir/.claude/skills
    ;;
  user)
    dir=""
    kit_dest=$HOME/.vibe-check
    skills_dest=$HOME/.claude/skills
    ;;
  *) usage 1 ;;
esac

copy_dir() { # $1 source dir, $2 destination dir (replaced)
  [ -d "$1" ] || return 0
  rm -rf "$2"
  mkdir -p "$2"
  cp -R "$1/." "$2"
}

# Kit: the procedure, the rules, the tools, the templates, the hooks.
mkdir -p "$kit_dest"
cp "$KIT/AGENTS.md" "$kit_dest/AGENTS.md"
for part in docs tools templates hooks; do
  copy_dir "$KIT/$part" "$kit_dest/$part"
done
[ -f "$kit_dest/hooks/guard-bash.sh" ] && chmod +x "$kit_dest/hooks/guard-bash.sh"
echo "Kit installed: $kit_dest (AGENTS.md, docs, tools, templates, hooks)"

# Skills.
mkdir -p "$skills_dest"
installed=0
skipped=""
for src in "$KIT"/skills/*/; do
  name=$(basename "$src")
  dst=$skills_dest/$name
  if [ -e "$dst" ] && [ $force -eq 0 ] && ! diff -rq "$src" "$dst" >/dev/null 2>&1; then
    skipped="$skipped $name"
    continue
  fi
  copy_dir "$src" "$dst"
  installed=$((installed + 1))
done
echo "Skills installed: $installed into $skills_dest"
[ -n "$skipped" ] && echo "Skipped (a different skill with this name exists; rerun with --force to replace):$skipped"

# Working agreement (project installs only).
if [ "$mode" = project ]; then
  if [ ! -e "$dir/AGENTS.md" ]; then
    cp "$KIT/templates/AGENTS.md" "$dir/AGENTS.md"
    echo "Added AGENTS.md (working agreement). Fill in its Project facts section."
  else
    missing=$(grep '^## ' "$KIT/templates/AGENTS.md" | while IFS= read -r h; do
      grep -Fqx "$h" "$dir/AGENTS.md" || printf '  %s\n' "$h"
    done)
    if [ -n "$missing" ]; then
      echo "AGENTS.md exists and was left alone. Sections to merge from $kit_dest/templates/AGENTS.md:"
      printf '%s\n' "$missing"
    else
      echo "AGENTS.md exists and already has every section of the working agreement."
    fi
  fi
  if [ ! -e "$dir/CLAUDE.md" ]; then
    printf '@AGENTS.md\n' > "$dir/CLAUDE.md"
    echo "Added CLAUDE.md (imports AGENTS.md)."
  elif ! grep -q '@AGENTS.md' "$dir/CLAUDE.md"; then
    echo "CLAUDE.md exists and was left alone. Add a line '@AGENTS.md' to it so Claude Code reads the agreement."
  fi
fi

echo
echo "Next: open your agent in the project and say \"run vibe-check on this repo\"."
