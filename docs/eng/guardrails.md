# Guardrails

Checks that hold whether or not anyone remembers the rules. An instruction is a request; a hook, a lint or a CI step is a fact. Every guardrail here is string-matching or convention unless it says otherwise: pair each with the harness's permission deny rules for anything that must never happen.

## Destructive-command guard

A PreToolUse hook on the shell tool: [hooks/guard-bash.sh](../../hooks/guard-bash.sh), wired by [hooks/settings.example.json](../../hooks/settings.example.json). It reads the hook payload JSON on stdin (with `jq` when installed, a `sed` fallback otherwise), checks each command in a chain separately (after `&&`, `||`, `;`, `|`, backticks, and after stripping `sudo`, `env`, `xargs`, `nohup`, `bash -c`), and answers with a permission decision.

| Tier | Patterns | Decision |
|---|---|---|
| Deny | recursive delete of `/`, `~`, `$HOME`, a home directory, system folders, or credential folders (`.ssh`, `.gnupg`, `.aws`, `.kube`); force-push to `main` or `master`; `mkfs`; `dd` or a redirect onto a disk device | deny |
| Ask | `rm -r` outside scratch; deletes outside the project (`rm`, `find -delete`, `rsync --delete`, `shred`, `truncate`); SQL `DROP`, `TRUNCATE TABLE`, `DELETE FROM` without `WHERE`; any force-push; remote branch delete; `reset --hard`, `checkout -- .`, `restore .`, `clean -f`, `stash drop/clear`, `branch -D`; history rewrites (`filter-branch`, `filter-repo`, `reflog expire`, `update-ref -d`, `gc --prune=now`); database resets (`migrate reset`, `dropdb`, `FLUSHALL`); cloud and infrastructure deletes (`terraform destroy`, `aws|gcloud|az ... delete|rm`, `kubectl delete`, `helm uninstall`, `docker ... prune`); uninspectable execution (`curl ... \| sh`, decoded or encoded commands) | ask, with the reason |
| None | recursive deletes where every target is scratch: `/tmp`, `$TMPDIR`, `$(mktemp)`, `node_modules`, `dist`, `build`, `.venv`, caches; never a path containing `..` | no output; the normal permission rules apply |

Install:
1. Copy `hooks/guard-bash.sh` to `.claude/hooks/` (project) or `~/.claude/hooks/` (user) and `chmod +x` it.
2. Merge `hooks/settings.example.json` into `.claude/settings.json` or `~/.claude/settings.json`, adjusting the command path for user scope.
3. Test it: `printf '%s' '{"tool_input":{"command":"rm -rf /"}}' | .claude/hooks/guard-bash.sh` prints a deny decision.

Add project-specific patterns freely; never subtract from the baseline. It is evaded by variables, aliases, scripts and other languages; the deny rules in settings are the hard stop.

## Edit boundary (freeze)

A PreToolUse hook on Edit, Write and NotebookEdit that denies any path outside a chosen directory. Resolve `~`, `..`, relative paths and symlinks before comparing; compare with a trailing slash so `/src` does not match `/src-old`. **Fail closed:** an unparseable payload or an unresolvable path is denied. It prevents accidents, not determined writes (the shell can still edit files), so pair it with the scope rule in AGENTS.md. Use it while debugging, so a fix cannot wander into unrelated modules.

## Git guardrails

Block or ask on `git push` (all forms), `reset --hard`, `clean -f`, `branch -D`, `checkout .` and `restore .` when the agent should never publish on its own. Choose project scope (`.claude/settings.json`, shared with the team) or user scope. Permission rules do this without a script: `"ask": ["Bash(git push:*)"]`.

## Gate-integrity scan

A script over the staged diff (pre-commit or CI) that **lists** for a human to read; it never auto-judges:

- removed test functions; added `.skip`, `.only`, `xit`, `xdescribe`, `@pytest.mark.skip`, `#[ignore]`, `t.Skip(`, `@Disabled`;
- added suppressions: `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `# type: ignore`, `# noqa`, `//nolint`, `rubocop:disable`, `@SuppressWarnings`;
- numeric gates relaxed: timeout, retries or tolerance up; threshold, coverage or minimum down; an exact count loosened to a bound;
- snapshot or golden files changed without their test file changing;
- product code branching on `CI`, `NODE_ENV === 'test'`, `PYTEST_CURRENT_TEST`;
- added empty catches (`catch {}`, `except: pass`, `rescue nil`, `_ = err`);
- placeholders in product code (`todo!()`, `NotImplementedError`, `throw new Error("not implemented")`);
- `[skip ci]`, `continue-on-error: true`, `allow_failure: true`, `--no-verify`.

Each listed item needs a reason in the PR body or it blocks. The UI counterpart is `node tools/slop-scan.js`, which exits 1 on P0 interface tells; wire both into the project's check command.

## Zero-run and stale evidence

- Pass a test lane on its runner summary ("N passed"), never on its exit code alone. "No tests found", "0 examples" and "no tests ran" are failures.
- Evidence must be read at the head being shipped; anything carried over from an earlier commit is unverified until rerun.

## Verification skills as infrastructure

- A committed project skill for driving the app (`verify-app` set-up mode: Launch, Doctor, Drive, Evidence, Cleanup, plus a feature map) so any agent can prove UI or service behaviour without a setup conversation.
- Keep it honest with a periodic maintenance pass that drives every mapped feature and reports clean, changed or blocked; it never edits product code to make a check pass.
- For properties tests rarely reach (a job never runs twice, a message is never delivered twice), a property-based or formal check, shown failing on a deliberately broken variant before it is trusted.

## Other hooks worth configuring

- **PostToolUse on Edit/Write:** run the formatter and a fast lint or typecheck on the touched file; feed errors back immediately.
- **Stop hook:** run the quick check command; if it fails, the agent hears before it can claim done.
- **Secret scan** (pre-commit, and PreToolUse on Write): block anything shaped like a key or token. Never print secrets; write `<REDACTED>`.
- **Permission deny rules** for commands that must never run (production deploys, credential stores) and files that must never be read (`.env`, key files), since string-matching hooks are best-effort.
- **Self-regulation caps** in long-running loops: stop after two reverted fixes, after an unrelated edit, or at a fixed number of fixes, and report.

## Supply chain

- A new dependency is a decision: check maintainers, release history, install scripts, download counts and typosquat distance from popular names; pin versions and commit the lockfile.
- Prefer the platform or the standard library for one-call needs (anti-pattern 10).
- Review dependency updates as diffs, not version numbers, when the package runs at install or build time.
