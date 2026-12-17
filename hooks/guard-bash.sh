#!/bin/sh
# guard-bash.sh: a PreToolUse hook for the Bash tool that denies catastrophic
# commands and asks before destructive ones.
#
# A STARTING POINT, NOT A SANDBOX. It matches strings, so it can be evaded
# (variables, aliases, scripts, other languages) and can misfire on unusual
# quoting. For a hard stop, also add permission deny rules in settings.json.
# Add project patterns freely; never remove the baseline ones.
#
# Tiers:
#   deny  recursive delete of /, ~, system folders or credential folders;
#         force-push to main/master; disk wipes (mkfs, dd of=/dev/...).
#   ask   other recursive deletes; deletes outside the project; SQL drops,
#         truncates and unbounded deletes; force-push; remote branch delete;
#         history-destroying git; database resets; cloud and cluster deletes;
#         piping downloaded or decoded text into a shell.
#   none  recursive deletes whose every target is scratch (/tmp, $TMPDIR,
#         mktemp, node_modules, dist, build, .venv, caches) and contains no "..":
#         the hook says nothing and the normal permission rules apply.
#
# Input: the hook payload as JSON on stdin. Output: a permission decision as
# JSON on stdout (hookSpecificOutput), or nothing. Uses jq when installed,
# otherwise a sed fallback. POSIX sh.

set -u

payload=$(cat)

field() { # $1: key under tool_input, or at the top level
  if command -v jq >/dev/null 2>&1; then
    printf '%s' "$payload" | jq -r --arg k "$1" '(.tool_input[$k] // .[$k] // empty) | tostring' 2>/dev/null \
      | tr '\n' ';' | sed 's/;$//'
    return
  fi
  printf '%s' "$payload" | tr -d '\n\r' \
    | sed -n -E "s/.*\"$1\"[[:space:]]*:[[:space:]]*\"(([^\"\\\\]|\\\\.)*)\".*/\\1/p" \
    | sed -e 's/\\n/;/g' -e 's/\\t/ /g' -e 's/\\"/"/g' -e 's/\\\\/\\/g'
}

decide() { # $1: deny|ask, $2: reason
  reason=$(printf '%s' "$2" | tr -d '"\\' | tr '\n' ' ' | cut -c1-200)
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"%s","permissionDecisionReason":"guard-bash: %s"}}\n' "$1" "$reason"
  exit 0
}

has() { printf '%s' "$1" | grep -Eq "$2"; }
hasi() { printf '%s' "$1" | grep -Eiq "$2"; }

cmd=$(field command)
[ -n "$cmd" ] || exit 0
cwd=$(field cwd)
root=${CLAUDE_PROJECT_DIR:-${cwd:-$PWD}}

ask_reason=""
ask() { [ -n "$ask_reason" ] || ask_reason=$1; }

# ---- Whole-command checks (need the pipes and chains intact) ----

if has "$cmd" 'rm[[:space:]]+(-[a-zA-Z]*[rR][a-zA-Z]*[[:space:]]+)+["'"'"']?(/|~|\$HOME|\$\{HOME\})/?\*?["'"'"']?([[:space:]);`|&]|$)'; then
  decide deny "recursive delete of / or the home directory"
fi
if has "$cmd" '(curl|wget|fetch)[^|]*\|[[:space:]]*(sudo[[:space:]]+)?(env[[:space:]]+)?(ba|z|da|k)?sh([[:space:];]|$)'; then
  ask "piping a download into a shell (inspect it first)"
fi
if hasi "$cmd" 'base64[[:space:]]+(-d|-D|--decode)[^|]*\|[[:space:]]*(ba|z|da)?sh|powershell.*-enc'; then
  ask "running encoded commands that cannot be inspected"
fi
if hasi "$cmd" 'delete[[:space:]]+from[[:space:]]' && ! hasi "$cmd" '[[:space:]]where[[:space:]]'; then
  ask "DELETE FROM without WHERE"
fi

# ---- Per-segment checks ----

segments=$(printf '%s\n' "$cmd" | awk '{ gsub(/&&|\|\||;|\||`/, "\n"); print }')

normalise() {
  s=$1
  i=0
  while [ $i -lt 4 ]; do
    s=$(printf '%s' "$s" | sed -E \
      -e 's/^[[:space:]]+//' \
      -e "s/^[\"'{]+//" \
      -e 's/^(sudo([[:space:]]+-[^[:space:]]+)*|nohup|time|command|exec|then|do|else|!|xargs([[:space:]]+-[^[:space:]]+)*|(ba|z|da)?sh[[:space:]]+-c|env([[:space:]]+-[^[:space:]]+)*)[[:space:]]+//' \
      -e 's/^[A-Za-z_][A-Za-z0-9_]*=[^[:space:]]*[[:space:]]+//')
    i=$((i + 1))
  done
  printf '%s' "$s"
}

strip_quotes() { printf '%s' "$1" | sed -E "s/^[\"']+//; s/[\"']+$//"; }

is_catastrophic() { # $1: a delete target
  t=$(strip_quotes "$1")
  case "$t" in
    /|/\*|/.|~|~/|~/\*|'$HOME'|'$HOME/'|'$HOME/*'|'${HOME}'|'${HOME}/'|'${HOME}/*'|\*) return 0 ;;
    *.ssh*|*.gnupg*|*.aws*|*.kube*|*.config/gcloud*|*Keychains*) return 0 ;;
  esac
  case "${t%/}" in
    /bin|/sbin|/etc|/usr|/usr/*|/var|/lib|/lib64|/boot|/opt|/root|/home|/Users|/System|/System/*|/Library|/Applications|/private|/private/etc|/private/var) return 0 ;;
    /bin/\*|/etc/\*|/usr/\*|/var/\*|/home/\*|/Users/\*) return 0 ;;
  esac
  # A user's home directory itself (/Users/name, /home/name)
  if has "${t%/}" '^/(Users|home)/[^/]+$'; then return 0; fi
  return 1
}

is_scratch() { # $1: a delete target
  t=$(strip_quotes "$1")
  case "$t" in *..*) return 1 ;; esac
  case "$t" in
    /tmp/?*|/private/tmp/?*|/var/folders/?*|/private/var/folders/?*) return 0 ;;
    '$TMPDIR'/?*|'${TMPDIR}'/?*|*mktemp*) return 0 ;;
  esac
  base=$(basename -- "${t%/}" 2>/dev/null)
  case "$base" in
    node_modules|dist|build|.venv|venv|__pycache__|.cache|.pytest_cache|.mypy_cache|.ruff_cache|.next|.nuxt|.turbo|.parcel-cache|coverage|.coverage|target|out|tmp|.tmp) ;;
    *) return 1 ;;
  esac
  case "$t" in
    /*|~*|'$HOME'*|'${HOME}'*)
      case "$t" in "$root"/*) return 0 ;; esac
      return 1 ;;
  esac
  return 0
}

outside_project() { # $1: a path
  t=$(strip_quotes "$1")
  case "$t" in
    /*|~*|'$HOME'*|'${HOME}'*) ;;
    *) case "$t" in *../*|..) return 0 ;; esac; return 1 ;;
  esac
  case "$t" in "$root"|"$root"/*) return 1 ;; esac
  return 0
}

check_rm() { # $1: normalised segment starting with rm
  recursive=0
  has "$1" '[[:space:]](-[a-zA-Z]*[rR][a-zA-Z]*|--recursive)([[:space:]]|$)' && recursive=1
  all_scratch=1
  ntargets=0
  set -f
  # shellcheck disable=SC2086
  set -- $1
  set +f
  shift
  for w in "$@"; do
    case "$w" in -*) continue ;; esac
    ntargets=$((ntargets + 1))
    if [ $recursive -eq 1 ] && is_catastrophic "$w"; then
      decide deny "recursive delete of a system, home or credential path: $w"
    fi
    is_scratch "$w" || all_scratch=0
    if [ $recursive -eq 0 ] && outside_project "$w" && ! is_scratch "$w"; then
      ask "delete outside the project: $w"
    fi
  done
  if [ $recursive -eq 1 ] && { [ $all_scratch -eq 0 ] || [ $ntargets -eq 0 ]; }; then
    ask "recursive delete outside scratch paths"
  fi
}

while IFS= read -r raw; do
  seg=$(normalise "$raw")
  [ -n "$seg" ] || continue

  # Catastrophic
  has "$seg" '^mkfs([.[:space:]]|$)' && decide deny "filesystem format (mkfs)"
  if has "$seg" '^dd[[:space:]].*of=/dev/' && ! has "$seg" 'of=/dev/(null|zero|stdout|stderr)'; then
    decide deny "raw write to a device (dd of=/dev/...)"
  fi
  has "$seg" '>[[:space:]]*/dev/(sd[a-z]|disk[0-9]|nvme|hd[a-z])' && decide deny "redirect onto a disk device"

  case "$seg" in
    rm|rm[[:space:]]*) check_rm "$seg" ;;
  esac

  # File deletes by other means
  has "$seg" '^find[[:space:]].*(-delete|-exec[[:space:]]+rm)' && ask "find with -delete or -exec rm"
  has "$seg" '^rsync[[:space:]].*--delete' && ask "rsync --delete"
  has "$seg" '^(shred|srm|wipe)[[:space:]]' && ask "secure delete"
  has "$seg" '^truncate[[:space:]]' && ask "truncate a file"

  # Git: history and work that cannot be recovered
  if has "$seg" '^git([[:space:]]|$)'; then
    if has "$seg" '[[:space:]]push([[:space:]]|$)' \
      && has "$seg" '[[:space:]](-f|--force|--force-with-lease|--force-if-includes)([=[:space:]]|$)|[[:space:]]\+[^[:space:]]+' \
      && has "$seg" '([[:space:]]|:|\+)(main|master)([[:space:]]|$)'; then
      decide deny "force-push to the default branch"
    fi
    has "$seg" '[[:space:]]push([[:space:]].*)?[[:space:]](-f|--force|--force-with-lease|--force-if-includes|--mirror)([=[:space:]]|$)' && ask "force-push"
    has "$seg" '[[:space:]]push[[:space:]].*[[:space:]]\+[^[:space:]]' && ask "force-push (+refspec)"
    has "$seg" '[[:space:]]push[[:space:]].*(--delete|[[:space:]]-d[[:space:]]|[[:space:]]:[^[:space:]])' && ask "delete a remote branch"
    has "$seg" '[[:space:]]reset[[:space:]].*--hard' && ask "git reset --hard"
    has "$seg" '[[:space:]]checkout[[:space:]]+(--[[:space:]]+)?\.([[:space:]]|$)' && ask "git checkout . (discards changes)"
    has "$seg" '[[:space:]]restore[[:space:]]+(--worktree[[:space:]]+)?\.([[:space:]]|$)' && ask "git restore . (discards changes)"
    has "$seg" '[[:space:]]clean[[:space:]]+(-[a-zA-Z]*f|--force)' && ask "git clean -f"
    has "$seg" '[[:space:]]stash[[:space:]]+(drop|clear)' && ask "git stash drop/clear"
    has "$seg" '[[:space:]]branch[[:space:]].*(-D([[:space:]]|$)|--delete[[:space:]].*--force)' && ask "git branch -D"
    has "$seg" '[[:space:]](filter-branch|filter-repo)' && ask "history rewrite"
    has "$seg" '[[:space:]]reflog[[:space:]]+(expire|delete)' && ask "reflog expiry"
    has "$seg" '[[:space:]]update-ref[[:space:]]+-d' && ask "ref deletion"
    has "$seg" '[[:space:]]gc[[:space:]].*--prune=now' && ask "git gc --prune=now"
  fi

  # Databases
  hasi "$seg" 'drop[[:space:]]+(table|database|schema|index|view)' && ask "SQL DROP"
  hasi "$seg" 'truncate[[:space:]]+table' && ask "SQL TRUNCATE"
  hasi "$seg" '(^|[[:space:]])(dropdb|dropuser)([[:space:]]|$)' && ask "dropdb"
  hasi "$seg" '(migrate|db)[[:space:]:]+(reset|drop|fresh)' && ask "database reset"
  hasi "$seg" '(^|[[:space:]])(flushall|flushdb)([[:space:]]|$)' && ask "Redis flush"

  # Cloud, clusters, containers
  has "$seg" '^terraform[[:space:]]+(destroy|apply[[:space:]].*-destroy)' && ask "terraform destroy"
  has "$seg" '^(pulumi|cdk)[[:space:]]+destroy' && ask "infrastructure destroy"
  has "$seg" '^(aws|gcloud|az|gsutil|doctl|flyctl|fly|heroku|vercel|netlify)[[:space:]](.*[[:space:]])?(rm|delete|destroy|remove|terminate[a-z-]*|delete-[a-z-]+|apps:destroy)([[:space:]]|$)' && ask "cloud resource delete"
  has "$seg" '^kubectl[[:space:]](.*[[:space:]])?(delete|drain)([[:space:]]|$)' && ask "kubectl delete"
  has "$seg" '^helm[[:space:]]+(uninstall|delete)' && ask "helm uninstall"
  has "$seg" '^docker[[:space:]]+(system|volume|image|container|network|builder)[[:space:]]+prune' && ask "docker prune"
  has "$seg" '^docker[[:space:]]+(rm|rmi|volume[[:space:]]+rm)[[:space:]].*(-f|--force)' && ask "docker forced remove"
done <<EOF
$segments
EOF

[ -n "$ask_reason" ] && decide ask "$ask_reason"
exit 0
